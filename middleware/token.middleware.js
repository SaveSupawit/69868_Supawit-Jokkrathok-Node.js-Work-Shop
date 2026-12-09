const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const { sendResponse } = require('../utils/response');

const JWT_SECRET = process.env.JWT_SECRET || 'restaurant_api_secret_key';

module.exports = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return sendResponse(res, 401, 'Unauthorized: token is required', null);
    }

    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : authHeader.trim();

    if (!token) {
      return sendResponse(res, 401, 'Unauthorized: invalid token', null);
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return sendResponse(res, 401, 'Unauthorized: user not found', null);
    }

    if (!user.isApproved) {
      return sendResponse(res, 401, 'Unauthorized: account is pending approval', null);
    }

    req.user = user;
    req.auth = decoded;
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return sendResponse(res, 401, 'Unauthorized: invalid or expired token', null);
    }
    return next(error);
  }
};
