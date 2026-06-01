const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  preferences: {
    dailyAvailableHours: { type: Number, default: 4 },
    studyStartHour: { type: Number, default: 9 }, // 9 AM
    preferredStudyStyle: { type: String, enum: ['focus', 'spaced', 'balanced'], default: 'balanced' }
  },
  streak: { type: Number, default: 0 },
  lastActive: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
