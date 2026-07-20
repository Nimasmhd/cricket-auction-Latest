const Player = require('../models/Player');
const Team = require('../models/Team');
const xlsx = require('xlsx');

// Get all players for an auction
exports.getPlayersByAuction = async (req, res) => {
  try {
    const players = await Player.find({ auctionId: req.params.auctionId })
      .populate('soldTo')
      .sort({ createdAt: -1 });
    res.json(players);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single player
exports.getPlayer = async (req, res) => {
  try {
    const player = await Player.findById(req.params.id).populate('soldTo');
    if (!player) return res.status(404).json({ message: 'Player not found' });
    res.json(player);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create player
exports.createPlayer = async (req, res) => {
  try {
    const player = new Player(req.body);
    await player.save();
    res.status(201).json(player);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Bulk import players from Excel
exports.bulkImportPlayers = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload an Excel file' });
    }

    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet);

    const players = data.map(row => ({
      auctionId: req.params.auctionId,
      firstName: row['First Name'] || row['firstName'] || '',
      lastName: row['Last Name'] || row['lastName'] || '',
      category: row['Category'] || row['category'] || 'Batsman',
      phoneNumber: row['Phone'] || row['phoneNumber'] || '',
      clubName: row['Club'] || row['clubName'] || '',
      age: row['Age'] || row['age'] || null,
      note: row['Note'] || row['note'] || ''
    }));

    const createdPlayers = await Player.insertMany(players);
    res.status(201).json({ message: `${createdPlayers.length} players imported successfully`, players: createdPlayers });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Update player
exports.updatePlayer = async (req, res) => {
  try {
    const player = await Player.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!player) return res.status(404).json({ message: 'Player not found' });
    res.json(player);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Delete player
exports.deletePlayer = async (req, res) => {
  try {
    const player = await Player.findByIdAndDelete(req.params.id);
    if (!player) return res.status(404).json({ message: 'Player not found' });
    res.json({ message: 'Player deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Sell player to team
exports.sellPlayer = async (req, res) => {
  try {
    const { teamId, price } = req.body;

    const player = await Player.findById(req.params.id);
    if (!player) return res.status(404).json({ message: 'Player not found' });

    const team = await Team.findById(teamId);
    if (!team) return res.status(404).json({ message: 'Team not found' });

    if (team.remainingPoints < price) {
      return res.status(400).json({ message: 'Team does not have enough points' });
    }

    player.status = 'sold';
    player.soldTo = teamId;
    player.soldPrice = price;
    await player.save();

    team.remainingPoints -= price;
    team.players.push(player._id);
    await team.save();

    const updatedPlayer = await Player.findById(req.params.id).populate('soldTo');
    res.json(updatedPlayer);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Mark player as unsold
exports.unsoldPlayer = async (req, res) => {
  try {
    const player = await Player.findById(req.params.id);
    if (!player) return res.status(404).json({ message: 'Player not found' });

    player.status = 'unsold';
    await player.save();

    res.json(player);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Get pending players for auction
exports.getPendingPlayers = async (req, res) => {
  try {
    const players = await Player.find({
      auctionId: req.params.auctionId,
      status: 'pending'
    });
    res.json(players);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get unsold players for auction
exports.getUnsoldPlayers = async (req, res) => {
  try {
    const players = await Player.find({
      auctionId: req.params.auctionId,
      status: 'unsold'
    });
    res.json(players);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Reset unsold players to pending
exports.resetUnsoldPlayers = async (req, res) => {
  try {
    await Player.updateMany(
      { auctionId: req.params.auctionId, status: 'unsold' },
      { status: 'pending' }
    );
    res.json({ message: 'Unsold players reset to pending' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get auction summary
exports.getAuctionSummary = async (req, res) => {
  try {
    const totalPlayers = await Player.countDocuments({ auctionId: req.params.auctionId });
    const soldPlayers = await Player.find({ auctionId: req.params.auctionId, status: 'sold' }).populate('soldTo');
    const unsoldPlayers = await Player.find({ auctionId: req.params.auctionId, status: 'unsold' });
    const pendingPlayers = await Player.find({ auctionId: req.params.auctionId, status: 'pending' });
    const teams = await Team.find({ auctionId: req.params.auctionId }).populate('players');

    res.json({
      totalPlayers,
      soldCount: soldPlayers.length,
      unsoldCount: unsoldPlayers.length,
      pendingCount: pendingPlayers.length,
      soldPlayers,
      unsoldPlayers,
      pendingPlayers,
      teams
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Export players to Excel
exports.exportPlayersToExcel = async (req, res) => {
  try {
    const players = await Player.find({ auctionId: req.params.auctionId }).populate('soldTo');

    const data = players.map(p => ({
      'Player Name': `${p.firstName} ${p.lastName}`,
      'Category': p.category,
      'Club': p.clubName || 'N/A',
      'Age': p.age || 'N/A',
      'Status': p.status,
      'Sold To': p.soldTo ? p.soldTo.name : 'N/A',
      'Sold Price': p.soldPrice || 0
    }));

    const worksheet = xlsx.utils.json_to_sheet(data);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Players');

    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=players.xlsx');
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// Undo player sale (reverse sell)
exports.undoSale = async (req, res) => {
  try {
    const player = await Player.findById(req.params.id);

    if (!player) {
      return res.status(404).json({ message: 'Player not found' });
    }

    if (player.status !== 'sold') {
      return res.status(400).json({ message: 'Player is not sold' });
    }

    const team = await Team.findById(player.soldTo);

    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    // Remove player from team players array
    team.players = team.players.filter(
      (p) => p.toString() !== player._id.toString()
    );

    // Restore team points
    team.remainingPoints += player.soldPrice;

    await team.save();

    // Reset player
    player.status = 'pending';
    player.soldTo = null;
    player.soldPrice = 0;

    await player.save();

    res.json({ message: 'Sale undone successfully', player });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Reset single unsold player to pending
exports.resetToPending = async (req, res) => {
  try {
    const player = await Player.findById(req.params.id);

    if (!player) {
      return res.status(404).json({ message: 'Player not found' });
    }

    if (player.status !== 'unsold') {
      return res.status(400).json({ message: 'Player is not unsold' });
    }

    player.status = 'pending';
    await player.save();

    res.json({ message: 'Player reset to pending', player });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};