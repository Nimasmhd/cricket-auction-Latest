const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
  auctionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Auction', required: true },
  name: { type: String, required: true },
  logo: { type: String, default: '' },
  totalPoints: { type: Number, required: true },
  remainingPoints: { type: Number, required: true },
  players: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Player' }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Team', teamSchema);
