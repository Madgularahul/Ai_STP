const mongoose = require('mongoose');

const TimeWindowSchema = new mongoose.Schema({
  start: { type: String, required: true }, // "09:00"
  end: { type: String, required: true }    // "12:00"
}, { _id: false });

const DayRoutineSchema = new mongoose.Schema({
  timeWindows: [TimeWindowSchema],
  numberOfBreaks: { type: Number, default: 1 }
}, { _id: false });

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: { type: String, default: 'Student' },
  geminiApiKey: { type: String, default: '' },
  preferences: {
    generalRoutine: {
      monday: { type: DayRoutineSchema, default: () => ({ timeWindows: [{ start: '09:00', end: '12:00' }, { start: '13:00', end: '17:00' }], numberOfBreaks: 2 }) },
      tuesday: { type: DayRoutineSchema, default: () => ({ timeWindows: [{ start: '09:00', end: '12:00' }, { start: '13:00', end: '17:00' }], numberOfBreaks: 2 }) },
      wednesday: { type: DayRoutineSchema, default: () => ({ timeWindows: [{ start: '09:00', end: '12:00' }, { start: '13:00', end: '17:00' }], numberOfBreaks: 2 }) },
      thursday: { type: DayRoutineSchema, default: () => ({ timeWindows: [{ start: '09:00', end: '12:00' }, { start: '13:00', end: '17:00' }], numberOfBreaks: 2 }) },
      friday: { type: DayRoutineSchema, default: () => ({ timeWindows: [{ start: '09:00', end: '12:00' }, { start: '13:00', end: '17:00' }], numberOfBreaks: 2 }) },
      saturday: { type: DayRoutineSchema, default: () => ({ timeWindows: [{ start: '10:00', end: '13:00' }], numberOfBreaks: 1 }) },
      sunday: { type: DayRoutineSchema, default: () => ({ timeWindows: [], numberOfBreaks: 0 }) }
    },
    currentOverride: {
      date: { type: Date, default: null },
      timeWindows: [TimeWindowSchema],
      numberOfBreaks: { type: Number, default: 0 }
    }
  }
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
