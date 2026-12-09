const mongoose = require('mongoose');
const { Schema } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    age: { type: Number, min: 0 },
    password: { type: String, required: true },
    isApproved: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('users', userSchema);
