const mongoose = require('mongoose');

const BlockSchema = new mongoose.Schema({
  type: { type: String, enum: ['study', 'break'], required: true },
  startTime: { type: String, required: true }, // "09:00"
  endTime: { type: String, required: true },   // "10:30"
  task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  label: { type: String, default: '' }, // for breaks: "Break", for study: task title
  completed: { type: Boolean, default: false }
});

const ScheduleSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  blocks: [BlockSchema],
  status: { type: String, enum: ['draft', 'finalized'], default: 'draft' },
  warnings: [String]
}, { timestamps: true });

// Ensure one schedule per user per date
ScheduleSchema.index({ user: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Schedule', ScheduleSchema);
