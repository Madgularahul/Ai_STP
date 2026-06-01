const mongoose = require('mongoose');

const SubjectSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  color: { type: String, default: '#3b82f6' }, // hex code
  difficulty: { type: Number, min: 1, max: 5, default: 3 }, // 1-5
  targetHoursPerWeek: { type: Number, default: 5 }
}, { timestamps: true });

module.exports = mongoose.model('Subject', SubjectSchema);
