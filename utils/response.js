const mongoose = require('mongoose');

/**
 * Send standardized API JSON response matching { status, message, data }.
 */
function sendResponse(res, status, message, data = null) {
  return res.status(status).json({
    status,
    message,
    data,
  });
}

/**
 * Wrap async route handlers and forward errors to Express error middleware.
 */
function asyncHandler(fn) {
  return function (req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Validate MongoDB ObjectId string.
 */
function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

module.exports = {
  sendResponse,
  asyncHandler,
  isValidObjectId,
};
