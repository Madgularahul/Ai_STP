const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  estimatedMinutes: { type: Number, required: true, default: 60 },
  priority: { type: Number, min: 1, max: 5, default: 3 },
  completed: { type: Boolean, default: false },
  deadline: { type: Date, required: true }
}, { timestamps: true });

module.exports = mongoose.model('Task', TaskSchema);
