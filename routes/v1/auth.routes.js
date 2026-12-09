const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../../models/user.model');
const { sendResponse, asyncHandler, isValidObjectId } = require('../../utils/response');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'restaurant_api_secret_key';

function sanitizeUser(userDoc) {
  const obj = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete obj.password;
  return obj;
}

function extractCredentials(body = {}) {
  const rawName = body.name ?? body.username;
  const name =
    typeof rawName === 'string' || typeof rawName === 'number'
      ? String(rawName).trim()
      : '';
  const rawPassword = body.password;
  const password =
    typeof rawPassword === 'string' || typeof rawPassword === 'number'
      ? String(rawPassword)
      : '';
  return { name, password };
}


router.post('/register',asyncHandler(async (req, res) => {
    const body = req.body || {};
    const { name, password } = extractCredentials(body);
    const { age } = body;

    if (!name || !password) {
      return sendResponse(res, 400, 'Name and password are required', null);
    }

    const existingUser = await User.findOne({ name });
    if (existingUser) {
      return sendResponse(res, 400, 'User already exists', null);
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      age: age !== undefined ? Number(age) : undefined,
      password: hashedPassword,
      isApproved: false,
    });

    return sendResponse(res, 201, 'success', sanitizeUser(user));
  })
);


router.post('/login',asyncHandler(async (req, res) => {
    const { name, password } = extractCredentials(req.body || {});

    if (!name || !password) {
      return sendResponse(res, 400, 'Name and password are required', null);
    }

    const user = await User.findOne({ name });
    if (!user) {
      return sendResponse(res,400,'User not found, please register at POST /api/v1/register',null);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return sendResponse(res, 401, 'Invalid credentials', null);
    }

    if (!user.isApproved) {
      return sendResponse(res,401,`Account is pending approval (PUT /api/v1/user/${user._id}/approve)`,null);
    }

    const token = jwt.sign(
      { id: user._id, name: user.name },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    return sendResponse(res, 200, 'success', {
      user: sanitizeUser(user),
      token,
    });
  })
);


router.put('/user/:id/approve',asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return sendResponse(res, 400, 'Invalid user id', null);
    }

    const user = await User.findByIdAndUpdate(
      id,
      { isApproved: true },
      { returnDocument: 'after' }
    ).select('-password');

    if (!user) {
      return sendResponse(res, 400, 'User not found', null);
    }

    return sendResponse(res, 200, 'success', user);
  })
);

module.exports = router;
