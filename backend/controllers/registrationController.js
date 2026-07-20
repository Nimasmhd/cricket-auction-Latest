const googleFormsService = require('../services/googleFormsService');
const Auction = require('../models/Auction'); // Adjust path to your Auction model
const Player = require('../models/Player'); // Adjust path to your Player model
const RegistrationForm = require('../models/RegistrationForm');

// Create a new registration form for an auction
const createRegistrationForm = async (req, res) => {
  try {
    const { auctionId } = req.params;
    const { description, categories } = req.body;

    // Get auction details
    const auction = await Auction.findById(auctionId);
    if (!auction) {
      return res.status(404).json({ message: 'Auction not found' });
    }

    // Check if form already exists for this auction
    const existingForm = await RegistrationForm.findOne({ auctionId, status: 'active' });
    if (existingForm) {
      return res.status(400).json({
        message: 'Registration form already exists for this auction',
        formUrl: existingForm.formUrl,
      });
    }

    // Create Google Form
    const formResult = await googleFormsService.createRegistrationForm({
      auctionId,
      auctionName: auction.name,
      description: description || `Register as a player for ${auction.name}`,
      categories: categories || ['Batsman', 'Bowler', 'All Rounder', 'Wicket Keeper'],
    });

    // Store form details in database
    const registrationForm = await RegistrationForm.create({
      auctionId,
      googleFormId: formResult.formId,
      formUrl: formResult.formUrl,
      responseUrl: formResult.responseUrl,
      questionMapping: formResult.questionMapping,
      status: 'active',
    });

    // Update auction with registration form reference
    auction.registrationForm = registrationForm._id;
    await auction.save();

    res.status(201).json({
      message: 'Registration form created successfully',
      formId: registrationForm._id,
      googleFormId: formResult.formId,
      formUrl: formResult.formUrl,
      shareableLink: formResult.formUrl,
    });
  } catch (error) {
    console.error('Error creating registration form:', error);
    res.status(500).json({ message: 'Failed to create registration form', error: error.message });
  }
};

// Get registration form for an auction
const getRegistrationForm = async (req, res) => {
  try {
    const { auctionId } = req.params;

    const registrationForm = await RegistrationForm.findOne({
      auctionId,
      status: { $in: ['active', 'closed'] },
    });

    if (!registrationForm) {
      return res.status(404).json({ message: 'No registration form found for this auction' });
    }

    res.json({
      formId: registrationForm._id,
      googleFormId: registrationForm.googleFormId,
      formUrl: registrationForm.formUrl,
      responseUrl: registrationForm.responseUrl,
      status: registrationForm.status,
      registeredCount: registrationForm.registeredCount || 0,
      lastSyncAt: registrationForm.lastSyncAt,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to get registration form', error: error.message });
  }
};

// Sync form responses - Fetch new registrations from Google Form
const syncFormResponses = async (req, res) => {
  try {
    const { auctionId } = req.params;

    const registrationForm = await RegistrationForm.findOne({
      auctionId,
      status: 'active',
    });

    if (!registrationForm) {
      return res.status(404).json({ message: 'No active registration form found' });
    }

    // Get responses from Google Form
    const responses = await googleFormsService.getFormResponses(registrationForm.googleFormId);

    // Get already processed response IDs
    const processedIds = await Player.find({
      auctionId,
      googleFormResponseId: { $exists: true, $ne: null },
    }).distinct('googleFormResponseId');

    const processedSet = new Set(processedIds);

    // Process new responses
    const newPlayers = [];
    const questionMapping = Object.fromEntries(registrationForm.questionMapping || new Map());

    for (const response of responses) {
      if (processedSet.has(response.responseId)) {
        continue; // Already processed
      }

      const playerData = await parseFormResponse(response, questionMapping);

      // Create new player
      const player = await Player.create({
        auctionId,
        firstName: playerData.firstName || 'Unknown',
        lastName: playerData.lastName || 'Player',
        phoneNumber: playerData.phoneNumber,
        age: playerData.age ? parseInt(playerData.age) : null,
        clubName: playerData.clubName,
        category: playerData.category || 'Batsman',
        picture: playerData.picture,
        note: playerData.note,
        status: 'pending',
        googleFormResponseId: response.responseId,
        registeredAt: response.lastSubmittedTime,
      });

      newPlayers.push(player);
    }

    // Update registration count
    registrationForm.registeredCount = responses.length;
    registrationForm.lastSyncAt = new Date();
    await registrationForm.save();

    res.json({
      message: `Synced ${newPlayers.length} new players`,
      totalResponses: responses.length,
      newPlayers: newPlayers.length,
      players: newPlayers,
    });
  } catch (error) {
    console.error('Error syncing form responses:', error);
    res.status(500).json({ message: 'Failed to sync form responses', error: error.message });
  }
};

// Helper function to parse form response
async function parseFormResponse(response, questionMapping) {
  const answers = response.answers || {};
  const playerData = {};

  for (const [questionId, answer] of Object.entries(answers)) {
    const fieldName = questionMapping[questionId];
    if (!fieldName) continue;

    const textAnswers = answer.textAnswers?.answers || [];
    const fileAnswers = answer.fileUploadAnswers?.answers || [];

    if (textAnswers.length > 0) {
      playerData[fieldName] = textAnswers[0].value;
    }

    if (fileAnswers.length > 0 && fieldName === 'picture') {
      // Get public URL for the uploaded image
      const fileId = fileAnswers[0].fileId;
      playerData[fieldName] = await googleFormsService.getFileUrl(fileId);
    }
  }

  return playerData;
}

// Close registration form
const closeRegistrationForm = async (req, res) => {
  try {
    const { auctionId } = req.params;

    const registrationForm = await RegistrationForm.findOne({
      auctionId,
      status: 'active',
    });

    if (!registrationForm) {
      return res.status(404).json({ message: 'No active registration form found' });
    }

    // Final sync before closing
    try {
      const responses = await googleFormsService.getFormResponses(registrationForm.googleFormId);
      registrationForm.registeredCount = responses.length;
    } catch (e) {
      console.log('Final sync warning:', e.message);
    }

    // Update status
    registrationForm.status = 'closed';
    registrationForm.closedAt = new Date();
    await registrationForm.save();

    res.json({
      message: 'Registration form closed successfully',
      totalRegistered: registrationForm.registeredCount,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to close registration form', error: error.message });
  }
};

// Delete registration form
const deleteRegistrationForm = async (req, res) => {
  try {
    const { auctionId } = req.params;

    const registrationForm = await RegistrationForm.findOne({ auctionId });

    if (!registrationForm) {
      return res.status(404).json({ message: 'No registration form found' });
    }

    // Delete from Google
    try {
      await googleFormsService.deleteForm(registrationForm.googleFormId);
    } catch (error) {
      console.log('Form may already be deleted from Google:', error.message);
    }

    // Delete from database
    await RegistrationForm.deleteOne({ _id: registrationForm._id });

    // Remove reference from auction
    await Auction.findByIdAndUpdate(auctionId, { $unset: { registrationForm: 1 } });

    res.json({ message: 'Registration form deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete registration form', error: error.message });
  }
};

// Google OAuth callback handler
const handleOAuthCallback = async (req, res) => {
  try {
    const { code } = req.query;

    if (!code) {
      return res.status(400).json({ message: 'Authorization code required' });
    }

    const tokens = await googleFormsService.getTokens(code);

    // Log refresh token - IMPORTANT: Save this!
    console.log('===========================================');
    console.log('REFRESH TOKEN (save this to your .env file):');
    console.log(tokens.refresh_token);
    console.log('===========================================');

    res.json({
      message: 'Google authorization successful!',
      refreshToken: tokens.refresh_token,
      note: 'Save the refresh token to your .env file as GOOGLE_REFRESH_TOKEN',
    });
  } catch (error) {
    res.status(500).json({ message: 'OAuth callback failed', error: error.message });
  }
};

// Get OAuth URL for initial setup
const getOAuthUrl = async (req, res) => {
  try {
    const authUrl = googleFormsService.getAuthUrl();
    res.json({ authUrl });
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate OAuth URL', error: error.message });
  }
};

module.exports = {
  createRegistrationForm,
  getRegistrationForm,
  syncFormResponses,
  closeRegistrationForm,
  deleteRegistrationForm,
  handleOAuthCallback,
  getOAuthUrl,
};
