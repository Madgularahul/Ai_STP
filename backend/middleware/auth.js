const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    let user = await User.findOne({ email: 'demo@studyai.com' });
    if (!user) {
      user = await User.create({
        email: 'demo@studyai.com',
        password: 'demo',
        name: 'Demo Student'
      });
    }
    req.user = user;
    next();
  } catch (err) {
    // If DB is down, create an in-memory mock user
    req.user = {
      _id: 'demo-offline',
      email: 'demo@studyai.com',
      name: 'Demo Student',
      geminiApiKey: '',
      preferences: {
        generalRoutine: {
          monday: { timeWindows: [{ start: '09:00', end: '12:00' }, { start: '13:00', end: '17:00' }], numberOfBreaks: 2 },
          tuesday: { timeWindows: [{ start: '09:00', end: '12:00' }, { start: '13:00', end: '17:00' }], numberOfBreaks: 2 },
          wednesday: { timeWindows: [{ start: '09:00', end: '12:00' }, { start: '13:00', end: '17:00' }], numberOfBreaks: 2 },
          thursday: { timeWindows: [{ start: '09:00', end: '12:00' }, { start: '13:00', end: '17:00' }], numberOfBreaks: 2 },
          friday: { timeWindows: [{ start: '09:00', end: '12:00' }, { start: '13:00', end: '17:00' }], numberOfBreaks: 2 },
          saturday: { timeWindows: [{ start: '10:00', end: '13:00' }], numberOfBreaks: 1 },
          sunday: { timeWindows: [], numberOfBreaks: 0 }
        },
        currentOverride: { date: null, timeWindows: [], numberOfBreaks: 0 }
      }
    };
    next();
  }
};

module.exports = { protect };
