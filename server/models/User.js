const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES } = require('../utils/constants');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, minlength: 2, maxlength: 60 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true, // database-level uniqueness
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ROLES, default: 'candidate' },
    phone: { type: String, trim: true, default: '' },
    isActive: { type: Boolean, default: true },
    profile: {
      headline: { type: String, trim: true, maxlength: 120, default: '' },
      bio: { type: String, trim: true, maxlength: 1000, default: '' },
      location: { type: String, trim: true, maxlength: 100, default: '' },
      skills: { type: [String], default: [] },
      experienceYears: { type: Number, min: 0, max: 60, default: 0 },
      education: { type: String, trim: true, maxlength: 200, default: '' },
      company: { type: String, trim: true, maxlength: 100, default: '' },
      website: { type: String, trim: true, maxlength: 200, default: '' },
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password; // never expose password hashes
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
