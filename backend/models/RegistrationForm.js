const mongoose = require('mongoose');

const registrationFormSchema = new mongoose.Schema({
  auctionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Auction',
    required: true,
    unique: true,
  },
  googleFormId: {
    type: String,
    required: true,
  },
  formUrl: {
    type: String,
    required: true,
  },
  responseUrl: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['active', 'closed', 'deleted'],
    default: 'active',
  },
  registeredCount: {
    type: Number,
    default: 0,
  },
  questionMapping: {
    type: Map,
    of: String,
    default: {},
  },
  lastSyncAt: {
    type: Date,
  },
  closedAt: {
    type: Date,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Index for faster lookups
registrationFormSchema.index({ auctionId: 1, status: 1 });

module.exports = mongoose.model('RegistrationForm', registrationFormSchema);
