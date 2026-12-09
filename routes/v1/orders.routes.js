const express = require('express');
const Order = require('../../models/order.model');
const tokenMiddleware = require('../../middleware/token.middleware');
const { sendResponse, asyncHandler } = require('../../utils/response');

const router = express.Router();

router.use(tokenMiddleware);


router.get('/orders',asyncHandler(async (req, res) => {
    const orders = await Order.find({})
      .populate('product')
      .populate('user', '-password')
      .sort({ createdAt: -1 });

    return sendResponse(res, 200, 'success', orders);
  })
);

module.exports = router;
