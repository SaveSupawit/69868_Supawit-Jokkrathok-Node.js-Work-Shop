const express = require('express');
const Product = require('../../models/product.model');
const Order = require('../../models/order.model');
const tokenMiddleware = require('../../middleware/token.middleware');
const upload = require('../../middleware/upload.middleware');
const { sendResponse, asyncHandler, isValidObjectId } = require('../../utils/response');

const router = express.Router();

router.use(tokenMiddleware);

function parseNonNegativeNumber(value) {
  if (value === undefined || value === null || value === '') return NaN;
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : NaN;
}


router.get('/products',asyncHandler(async (req, res) => {
    const products = await Product.find({}).sort({ createdAt: -1 });
    return sendResponse(res, 200, 'success', products);
  })
);


router.get('/products/:id',asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return sendResponse(res, 400, 'Invalid product id', null);
    }

    const product = await Product.findById(id);
    if (!product) {
      return sendResponse(res, 400, 'Product not found', null);
    }

    return sendResponse(res, 200, 'success', product);
  })
);


router.post('/products',upload.single('image'),asyncHandler(async (req, res) => {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const description =
      typeof req.body.description === 'string' ? req.body.description.trim() : '';
    const price = parseNonNegativeNumber(req.body.price);
    const stock =
      req.body.stock === undefined ? 0 : parseNonNegativeNumber(req.body.stock);

    if (!name || Number.isNaN(price) || Number.isNaN(stock)) {
      return sendResponse(res,400,'Valid name, non-negative price, and non-negative stock are required',null);
    }

    const image = req.file
      ? `/images/${req.file.filename}`
      : typeof req.body.image === 'string'
        ? req.body.image.trim()
        : '';

    const product = await Product.create({
      name,
      description,
      price,
      stock,
      image,
    });

    return sendResponse(res, 201, 'success', product);
  })
);


router.put('/products/:id',upload.single('image'),asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return sendResponse(res, 400, 'Invalid product id', null);
    }

    const updates = {};
    if (req.body.name !== undefined) {
      const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
      if (!name) return sendResponse(res, 400, 'Name cannot be empty', null);
      updates.name = name;
    }
    if (req.body.description !== undefined) {
      updates.description = String(req.body.description).trim();
    }
    if (req.body.price !== undefined) {
      const price = parseNonNegativeNumber(req.body.price);
      if (Number.isNaN(price)) {
        return sendResponse(res, 400, 'Price must be a non-negative number', null);
      }
      updates.price = price;
    }
    if (req.body.stock !== undefined) {
      const stock = parseNonNegativeNumber(req.body.stock);
      if (Number.isNaN(stock)) {
        return sendResponse(res, 400, 'Stock must be a non-negative number', null);
      }
      updates.stock = stock;
    }
    if (req.file) {
      updates.image = `/images/${req.file.filename}`;
    } else if (req.body.image !== undefined) {
      updates.image = String(req.body.image).trim();
    }

    const product = await Product.findByIdAndUpdate(id, updates, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!product) {
      return sendResponse(res, 400, 'Product not found', null);
    }

    return sendResponse(res, 200, 'success', product);
  })
);


router.delete('/products/:id',asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return sendResponse(res, 400, 'Invalid product id', null);
    }

    const product = await Product.findByIdAndDelete(id);
    if (!product) {
      return sendResponse(res, 400, 'Product not found', null);
    }

    return sendResponse(res, 200, 'success', product);
  })
);


router.get(['/products/:id/orders', '/producs/:id/orders'],asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return sendResponse(res, 400, 'Invalid product id', null);
    }

    const product = await Product.findById(id);
    if (!product) {
      return sendResponse(res, 400, 'Product not found', null);
    }

    const orders = await Order.find({ product: id })
      .populate('product')
      .populate('user', '-password')
      .sort({ createdAt: -1 });

    return sendResponse(res, 200, 'success', orders);
  })
);


router.post('/products/:id/orders',asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return sendResponse(res, 400, 'Invalid product id', null);
    }

    const rawQty = req.body.quantity ?? req.body.qty;
    const quantity = Number(rawQty);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return sendResponse(res, 400, 'Quantity must be a positive integer', null);
    }

    const existingProduct = await Product.findById(id);
    if (!existingProduct) {
      return sendResponse(res, 400, 'Product not found', null);
    }

    const updatedProduct = await Product.findOneAndUpdate(
      { _id: id, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
      { returnDocument: 'after' }
    );

    if (!updatedProduct) {
      return sendResponse(res,400,`Insufficient stock (available: ${existingProduct.stock})`, null
      );
    }

    let order;
    try {
      order = await Order.create({
        product: id,
        user: req.user._id,
        quantity,
        totalPrice: updatedProduct.price * quantity,
        note: typeof req.body.note === 'string' ? req.body.note.trim() : '',
      });
    } catch (err) {

      await Product.findByIdAndUpdate(id, { $inc: { stock: quantity } });
      throw err;
    }

    const populatedOrder = await Order.findById(order._id)
      .populate('product')
      .populate('user', '-password');

    return sendResponse(res, 201, 'success', populatedOrder);
  })
);

module.exports = router;
