const express = require('express');
const router = express.Router();
const multer = require('multer');
const fs = require('fs');
const GoogleFormsService = require('../services/googleFormsService');
const RegistrationForm = require('../models/RegistrationForm');
const Auction = require('../models/Auction');
const Player = require('../models/Player');

// Multer setup for file uploads
const upload = multer({ dest: 'uploads/' });

// ----------------------
// Google OAuth routes
// ----------------------

// Get OAuth URL to authorize your app
router.get('/google/auth-url', (req, res) => {
  try {
    const url = GoogleFormsService.getAuthUrl();
    res.json({ url });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate OAuth URL', details: err.message });
  }
});

// Handle Google OAuth callback
router.get('/google/callback', async (req, res) => {
  const { code } = req.query;
  if (!code) return res.status(400).send('Authorization code is missing');

  try {
    const tokens = await GoogleFormsService.getTokens(code);
    // Save refresh token in your .env or database
    res.json({ message: 'OAuth successful', tokens });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'OAuth callback failed', details: err.message });
  }
});

// ----------------------
// Registration Form routes
// ----------------------

// Upload profile image to Google Drive
router.post('/auctions/:auctionId/upload-profile', upload.single('file'), async (req, res) => {
  try {
    const fileUrl = await GoogleFormsService.uploadFileToDrive(req.file.path, req.file.originalname);
    fs.unlinkSync(req.file.path); // remove temp file
    res.json({ url: fileUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Upload failed', details: err.message });
  }
});

// Create a registration form for an auction
router.post('/auctions/:auctionId/registration-form', async (req, res) => {
  try {
    const { auctionName, description, categories } = req.body;
    const auctionId = req.params.auctionId;

    let existingForm = await RegistrationForm.findOne({ auctionId, status: 'active' });
    if (existingForm) {
      return res.status(400).json({ error: 'Active registration form already exists for this auction' });
    }

    const form = await GoogleFormsService.createRegistrationForm({
      auctionId,
      auctionName,
      description,
      categories,
    });

    const newForm = new RegistrationForm({
      auctionId,
      googleFormId: form.formId,
      formUrl: form.formUrl,
      responseUrl: form.responseUrl,
      questionMapping: form.questionMapping,
      status: 'active',
      registeredCount: 0
    });

    await newForm.save();
    await Auction.findByIdAndUpdate(auctionId, { registrationForm: newForm._id });

    res.json(newForm);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Form creation failed', details: err.message });
  }
});

// Get registration form info
router.get('/auctions/:auctionId/registration-form', async (req, res) => {
  try {
    const auctionId = req.params.auctionId;
    const form = await RegistrationForm.findOne({
      auctionId,
      status: { $in: ['active', 'closed'] }
    });

    if (!form) {
      return res.status(404).json({ message: 'No active registration form found for this auction' });
    }

    res.json(form);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to get form info', details: err.message });
  }
});

// Sync form responses (fetch latest)
router.post('/auctions/:auctionId/registration-form/sync', async (req, res) => {
  try {
    const auctionId = req.params.auctionId;
    const form = await RegistrationForm.findOne({ auctionId });
    if (!form) return res.status(404).json({ error: 'Form not found' });

    const responses = await GoogleFormsService.getFormResponses(form.googleFormId);
    let newPlayersCount = 0;

    for (const response of responses) {
      const answers = response.answers;
      if (!answers) continue;

      const responseId = response.responseId;
      const registeredAt = response.createTime;

      const existingPlayer = await Player.findOne({ auctionId, googleFormResponseId: responseId });
      if (existingPlayer) continue;

      let playerData = {
        auctionId,
        googleFormResponseId: responseId,
        registeredAt,
        status: 'pending'
      };

      for (const [questionId, fieldName] of form.questionMapping.entries()) {
        const answer = answers[questionId];
        if (answer) {
          if (answer.textAnswers && answer.textAnswers.answers && answer.textAnswers.answers.length > 0) {
            playerData[fieldName] = answer.textAnswers.answers[0].value;
          } else if (answer.fileUploadAnswers && answer.fileUploadAnswers.answers && answer.fileUploadAnswers.answers.length > 0) {
            const fileId = answer.fileUploadAnswers.answers[0].fileId;
            // Ensure the Google Drive file is publicly viewable
            await GoogleFormsService.makeFilePublic(fileId);

            // Download the file as Base64 to save directly into MongoDB
            const base64Data = await GoogleFormsService.downloadFileAsBase64(fileId);
            if (base64Data) {
              playerData[fieldName] = base64Data;
            } else {
              // Fallback to URL if download fails for some reason
              playerData[fieldName] = `https://drive.google.com/uc?export=view&id=${fileId}`;
            }
          }
        }
      }

      if (playerData.age) playerData.age = parseInt(playerData.age) || 0;
      if (!playerData.category) playerData.category = 'Batsman';
      if (!playerData.firstName) playerData.firstName = 'Unknown';
      if (!playerData.lastName) playerData.lastName = 'Player';
      if (!playerData.picture) playerData.picture = '';

      const player = new Player(playerData);
      await player.save();
      newPlayersCount++;
    }

    form.registeredCount += newPlayersCount;
    form.lastSyncAt = new Date();
    await form.save();

    res.json({ responses, newPlayers: newPlayersCount, totalRegistered: form.registeredCount });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Sync failed', details: err.message });
  }
});

// Close registration form (optional: mark in DB)
router.patch('/auctions/:auctionId/registration-form/close', async (req, res) => {
  try {
    const auctionId = req.params.auctionId;
    const form = await RegistrationForm.findOneAndUpdate(
      { auctionId, status: 'active' },
      { status: 'closed', closedAt: new Date() },
      { new: true }
    );

    if (!form) {
      return res.status(404).json({ error: 'Active form not found' });
    }

    res.json({ message: `Registration for auction ${auctionId} closed`, form });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to close form', details: err.message });
  }
});

// Reopen registration form
router.patch('/auctions/:auctionId/registration-form/open', async (req, res) => {
  try {
    const auctionId = req.params.auctionId;
    const form = await RegistrationForm.findOneAndUpdate(
      { auctionId, status: 'closed' },
      { status: 'active', $unset: { closedAt: 1 } },
      { new: true }
    );

    if (!form) {
      return res.status(404).json({ error: 'Closed form not found' });
    }

    res.json({ message: `Registration for auction ${auctionId} reopened`, form });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to reopen form', details: err.message });
  }
});

// Delete registration form
router.delete('/auctions/:auctionId/registration-form', async (req, res) => {
  try {
    const auctionId = req.params.auctionId;
    const form = await RegistrationForm.findOne({ auctionId });
    if (!form) return res.status(404).json({ error: 'Form not found' });

    try {
      await GoogleFormsService.deleteForm(form.googleFormId);
    } catch (e) {
      console.warn("Could not delete from Google Drive, maybe already deleted", e);
    }

    await RegistrationForm.findByIdAndDelete(form._id);
    await Auction.findByIdAndUpdate(auctionId, { $unset: { registrationForm: 1 } });

    res.json({ message: 'Form deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete form', details: err.message });
  }
});

module.exports = router;