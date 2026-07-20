const mongoose = require('mongoose');

const auctionSchema = new mongoose.Schema({
  name: { type: String, required: true },
  logo: { type: String, default: '' },
  date: { type: Date, required: true },
  sportType: { type: String, default: 'Cricket' },
  pointsPerTeam: { type: Number, required: true },
  minimumBid: { type: Number, required: true },
  bidIncreaseBy: { type: Number, required: true },
  playersPerTeam: { type: Number, required: true },
  status: { type: String, enum: ['upcoming', 'in_progress', 'completed'], default: 'upcoming' },
  startTime: { type: Date },
  endTime: { type: Date },
  bidRules: [{
    afterAmount: { type: Number, required: true },
    increaseBy: { type: Number, required: true }
  }],
  createdAt: { type: Date, default: Date.now },
  registrationForm: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RegistrationForm'
  },
});

module.exports = mongoose.model('Auction', auctionSchema);
