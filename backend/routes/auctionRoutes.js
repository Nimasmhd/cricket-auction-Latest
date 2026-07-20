const express = require('express');
const router = express.Router();
const auctionController = require('../controllers/auctionController');


router.get('/dashboard', auctionController.getDashboardStats);
router.get('/', auctionController.getAllAuctions);
router.get('/:id', auctionController.getAuction);
router.post('/', auctionController.createAuction);
router.put('/:id', auctionController.updateAuction);
router.delete('/:id', auctionController.deleteAuction);
router.post('/:id/start', auctionController.startAuction);
router.post('/:id/end', auctionController.endAuction);
router.post('/:id/bid-rules', auctionController.addBidRule);
router.delete('/:id/bid-rules/:ruleId', auctionController.deleteBidRule);


module.exports = router;
