const { google } = require('googleapis');
const fs = require('fs');

class GoogleFormsService {
  constructor() {
    this.auth = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );

    if (process.env.GOOGLE_REFRESH_TOKEN) {
      this.auth.setCredentials({ refresh_token: process.env.GOOGLE_REFRESH_TOKEN });
    }

    this.forms = google.forms({ version: 'v1', auth: this.auth });
    this.drive = google.drive({ version: 'v3', auth: this.auth });
  }

  // Generate OAuth URL
  getAuthUrl() {
    const scopes = [
      'https://www.googleapis.com/auth/forms.body',
      'https://www.googleapis.com/auth/forms.responses.readonly',
      'https://www.googleapis.com/auth/drive.file',
    ];

    return this.auth.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      prompt: 'consent',
    });
  }

  // Exchange code for tokens
  async getTokens(code) {
    const { tokens } = await this.auth.getToken(code);
    this.auth.setCredentials(tokens);
    return tokens;
  }

  // Upload file to Google Drive
  async uploadFileToDrive(filePath, fileName) {
    try {
      const fileMetadata = {
        name: fileName,
        parents: [process.env.GOOGLE_DRIVE_FOLDER_ID],
      };

      const media = {
        mimeType: 'image/jpeg',
        body: fs.createReadStream(filePath),
      };

      const file = await this.drive.files.create({
        requestBody: fileMetadata,
        media,
        fields: 'id,name',
      });

      await this.drive.permissions.create({
        fileId: file.data.id,
        requestBody: { role: 'reader', type: 'anyone' },
      });

      return `https://drive.google.com/uc?export=view&id=${file.data.id}`;
    } catch (err) {
      console.error('Drive upload failed:', err);
      throw err;
    }
  }

  // Make a Google Drive file public (anyone with link can view)
  async makeFilePublic(fileId) {
    try {
      await this.drive.permissions.create({
        fileId: fileId,
        requestBody: { role: 'reader', type: 'anyone' },
      });
    } catch (err) {
      console.error('Failed to make file public:', err);
      // Don't throw to prevent sync from crashing if one file fails
    }
  }

  // Download a Google Drive file as a Base64 Data URL string
  async downloadFileAsBase64(fileId) {
    try {
      const response = await this.drive.files.get(
        { fileId, alt: 'media' },
        { responseType: 'arraybuffer' }
      );

      const fileMetadata = await this.drive.files.get({
        fileId,
        fields: 'mimeType'
      });
      const mimeType = fileMetadata.data.mimeType || 'image/jpeg';

      const base64Str = Buffer.from(response.data).toString('base64');
      return `data:${mimeType};base64,${base64Str}`;
    } catch (err) {
      console.error('Failed to download file as base64:', err);
      return null;
    }
  }

  // Move an existing Drive file to the configured target folder
  async moveFileToFolder(fileId) {
    try {
      const folderId = this.getDriveFolderId();
      if (!folderId) return; // Ignore if no target folder is set

      const file = await this.drive.files.get({
        fileId: fileId,
        fields: 'parents',
      });
      const previousParents = file.data.parents ? file.data.parents.join(',') : '';

      await this.drive.files.update({
        fileId: fileId,
        addParents: folderId,
        removeParents: previousParents,
        fields: 'id, parents',
      });
    } catch (err) {
      console.error('Failed to move file to common folder:', err);
    }
  }

  // Create Google Form
  async createRegistrationForm({ auctionId, auctionName, description, categories }) {
    const createResponse = await this.forms.forms.create({
      requestBody: {
        info: {
          title: `Player Registration - ${auctionName}`,
          documentTitle: `Registration_${auctionId}`,
        },
      },
    });

    const formId = createResponse.data.formId;
    const requests = this.buildFormFields(description, categories);

    await this.forms.forms.batchUpdate({
      formId,
      requestBody: { requests },
    });

    const formInfo = await this.forms.forms.get({ formId });
    const questionMapping = await this.getQuestionMapping(formId);

    return {
      formId,
      formUrl: formInfo.data.responderUri,
      responseUrl: `https://docs.google.com/forms/d/${formId}/edit#responses`,
      questionMapping,
    };
  }

  buildFormFields(description, categories) {
    const requests = [];
    let index = 0;

    if (description) {
      requests.push({
        createItem: {
          item: {
            title: 'Welcome',
            description,
            textItem: {},
          },
          location: { index: index++ },
        },
      });
    }

    const fields = [
      { title: 'First Name', required: true },
      { title: 'Last Name', required: true },
      { title: 'Phone Number', required: true },
      { title: 'Age', required: true },
      { title: 'Club Name', required: false, description: 'Your current club/team (if any)' },
    ];

    fields.forEach(f => {
      requests.push({
        createItem: {
          item: {
            title: f.title,
            description: f.description || undefined,
            questionItem: {
              question: {
                required: f.required,
                textQuestion: { paragraph: false },
              },
            },
          },
          location: { index: index++ },
        },
      });
    });

    const categoryOptions = categories || ['Batsman', 'Bowler', 'All Rounder', 'Wicket Keeper'];
    requests.push({
      createItem: {
        item: {
          title: 'Category',
          questionItem: {
            question: {
              required: true,
              choiceQuestion: {
                type: 'DROP_DOWN',
                options: categoryOptions.map(cat => ({ value: cat })),
              },
            },
          },
        },
        location: { index: index++ },
      },
    });

    // Profile Picture URL instead of file upload
    requests.push({
      createItem: {
        item: {
          title: 'Profile Picture URL',
          description: 'Upload your image to the upload endpoint and paste URL here',
          questionItem: {
            question: {
              required: false,
              textQuestion: { paragraph: false },
            },
          },
        },
        location: { index: index++ },
      },
    });

    // Additional Notes
    requests.push({
      createItem: {
        item: {
          title: 'Additional Notes',
          description: 'Any special skills, achievements, or info',
          questionItem: {
            question: { required: false, textQuestion: { paragraph: true } },
          },
        },
        location: { index: index++ },
      },
    });

    return requests;
  }

  async getQuestionMapping(formId) {
    const formInfo = await this.forms.forms.get({ formId });
    const items = formInfo.data.items || [];
    const mapping = {};

    for (const item of items) {
      if (item.questionItem) {
        const title = item.title ? item.title.toLowerCase() : '';
        if (title.includes('first name')) mapping[item.questionItem.question.questionId] = 'firstName';
        else if (title.includes('last name')) mapping[item.questionItem.question.questionId] = 'lastName';
        else if (title.includes('phone')) mapping[item.questionItem.question.questionId] = 'phoneNumber';
        else if (title.includes('age')) mapping[item.questionItem.question.questionId] = 'age';
        else if (title.includes('club')) mapping[item.questionItem.question.questionId] = 'clubName';
        else if (title.includes('category')) mapping[item.questionItem.question.questionId] = 'category';
        else if (title.includes('picture') || title.includes('photo') || title.includes('image')) mapping[item.questionItem.question.questionId] = 'picture';
        else if (title.includes('note')) mapping[item.questionItem.question.questionId] = 'note';
      }
    }
    return mapping;
  }

  async getFormResponses(formId) {
    const response = await this.forms.forms.responses.list({ formId });
    return response.data.responses || [];
  }

  async deleteForm(formId) {
    await this.drive.files.delete({ fileId: formId });
  }
}

module.exports = new GoogleFormsService();