const express = require('express');
const router = express.Router();
const multer = require('multer');
const playerController = require('../controllers/playerController');

const upload = multer({ storage: multer.memoryStorage() });

router.get('/auction/:auctionId', playerController.getPlayersByAuction);
router.get('/auction/:auctionId/pending', playerController.getPendingPlayers);
router.get('/auction/:auctionId/unsold', playerController.getUnsoldPlayers);
router.get('/auction/:auctionId/summary', playerController.getAuctionSummary);
router.get('/auction/:auctionId/export', playerController.exportPlayersToExcel);
router.post('/auction/:auctionId/bulk-import', upload.single('file'), playerController.bulkImportPlayers);
router.post('/auction/:auctionId/reset-unsold', playerController.resetUnsoldPlayers);
router.get('/:id', playerController.getPlayer);
router.post('/', playerController.createPlayer);
router.put('/:id', playerController.updatePlayer);
router.delete('/:id', playerController.deletePlayer);
router.post('/:id/sell', playerController.sellPlayer);
router.post('/:id/unsold', playerController.unsoldPlayer);
// Undo sale
router.post('/:id/undo-sale', playerController.undoSale);

// Reset unsold to pending
router.post('/:id/reset-to-pending', playerController.resetToPending);


module.exports = router;
