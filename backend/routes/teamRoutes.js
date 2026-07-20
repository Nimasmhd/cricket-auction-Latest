const express = require('express');
const router = express.Router();
const teamController = require('../controllers/teamController');

router.get('/auction/:auctionId', teamController.getTeamsByAuction);
router.get('/:id', teamController.getTeam);
router.get('/:id/players', teamController.getTeamWithPlayers);
router.get('/:id/export', teamController.exportTeamPlayersToExcel);
router.post('/', teamController.createTeam);
router.put('/:id', teamController.updateTeam);
router.delete('/:id', teamController.deleteTeam);

module.exports = router;
