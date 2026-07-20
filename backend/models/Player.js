/**
 * UPDATE YOUR EXISTING Player.js MODEL
 *
 * Add these two fields to your playerSchema:
 */

// Add these fields to your existing playerSchema:

/*
  googleFormResponseId: {
    type: String,
    sparse: true,  // Allows null but ensures uniqueness when value exists
  },
  registeredAt: {
    type: Date
  },
*/

// ============================================
// FULL UPDATED MODEL (for reference):
// ============================================

const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
  auctionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Auction',
    required: true
  },
  firstName: {
    type: String,
    required: true
  },
  lastName: {
    type: String,
    required: true
  },
  picture: {
    type: String,
    default: ''
  },
  category: {
    type: String,
    enum: ['Batsman', 'Bowler', 'All Rounder', 'Wicket Keeper'],
    required: true
  },
  phoneNumber: {
    type: String
  },
  clubName: {
    type: String
  },
  age: {
    type: Number
  },
  note: {
    type: String
  },
  status: {
    type: String,
    enum: ['pending', 'sold', 'unsold'],
    default: 'pending'
  },
  soldTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team'
  },
  soldPrice: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  },

  // ======== NEW FIELDS FOR GOOGLE FORMS ========
  googleFormResponseId: {
    type: String,
    sparse: true,  // Index only non-null values
  },
  registeredAt: {
    type: Date
  },
  // =============================================
});

// Add index for faster lookups
playerSchema.index({ googleFormResponseId: 1 }, { sparse: true });

module.exports = mongoose.model('Player', playerSchema);
