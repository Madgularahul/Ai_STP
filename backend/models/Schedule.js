const mongoose = require('mongoose');

const ScheduleSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  date: { type: Date, required: true }, // Date of study slot
  startHour: { type: Number, required: true }, // e.g. 9 for 9:00 AM
  duration: { type: Number, default: 1 }, // hours
  completed: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Schedule', ScheduleSchema);
