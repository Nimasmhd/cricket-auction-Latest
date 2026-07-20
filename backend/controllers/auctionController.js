const Auction = require('../models/Auction');
const Player = require('../models/Player');
const Team = require('../models/Team');

// Get all auctions
exports.getAllAuctions = async (req, res) => {
  try {
    const auctions = await Auction.find().sort({ createdAt: -1 });
    res.json(auctions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single auction
exports.getAuction = async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.id);
    if (!auction) return res.status(404).json({ message: 'Auction not found' });
    res.json(auction);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create auction
exports.createAuction = async (req, res) => {
  try {
    const auction = new Auction(req.body);
    await auction.save();
    res.status(201).json(auction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Update auction
exports.updateAuction = async (req, res) => {
  try {
    const auction = await Auction.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!auction) return res.status(404).json({ message: 'Auction not found' });
    res.json(auction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Delete auction
exports.deleteAuction = async (req, res) => {
  try {
    const auction = await Auction.findByIdAndDelete(req.params.id);
    if (!auction) return res.status(404).json({ message: 'Auction not found' });
    // Also delete related players and teams
    await Player.deleteMany({ auctionId: req.params.id });
    await Team.deleteMany({ auctionId: req.params.id });
    res.json({ message: 'Auction deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get dashboard stats
exports.getDashboardStats = async (req, res) => {
  try {
    const totalAuctions = await Auction.countDocuments();
    const totalPlayers = await Player.countDocuments();
    const totalTeams = await Team.countDocuments();
    const upcomingAuctions = await Auction.find({ status: 'upcoming' }).sort({ date: 1 });
    const inProgressAuctions = await Auction.find({ status: 'in_progress' });
    const completedAuctions = await Auction.find({ status: 'completed' });

    res.json({
      totalAuctions,
      totalPlayers,
      totalTeams,
      upcomingAuctions,
      inProgressAuctions,
      completedAuctions
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Start auction
exports.startAuction = async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.id);
    if (!auction) return res.status(404).json({ message: 'Auction not found' });

    const playersCount = await Player.countDocuments({ auctionId: req.params.id });
    const teamsCount = await Team.countDocuments({ auctionId: req.params.id });

    if (playersCount === 0) {
      return res.status(400).json({ message: 'Add at least one player before starting auction' });
    }
    if (teamsCount === 0) {
      return res.status(400).json({ message: 'Add at least one team before starting auction' });
    }

    auction.status = 'in_progress';
    auction.startTime = new Date();
    await auction.save();

    res.json(auction);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// End auction
exports.endAuction = async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.id);
    if (!auction) return res.status(404).json({ message: 'Auction not found' });

    auction.status = 'completed';
    auction.endTime = new Date();
    await auction.save();

    res.json(auction);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Add bid rule
exports.addBidRule = async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.id);
    if (!auction) return res.status(404).json({ message: 'Auction not found' });

    auction.bidRules.push(req.body);
    await auction.save();

    res.json(auction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Delete bid rule
exports.deleteBidRule = async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.id);
    if (!auction) return res.status(404).json({ message: 'Auction not found' });

    auction.bidRules = auction.bidRules.filter(rule => rule._id.toString() !== req.params.ruleId);
    await auction.save();

    res.json(auction);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
