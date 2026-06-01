const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// All routes use protect middleware
router.use(protect);

// GET / — get user preferences
router.get('/', async (req, res) => {
  try {
    res.json({
      generalRoutine: req.user.preferences.generalRoutine,
      currentOverride: req.user.preferences.currentOverride,
      geminiApiKey: req.user.geminiApiKey ? '****' + req.user.geminiApiKey.slice(-4) : ''
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /routine — update generalRoutine
router.put('/routine', async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { monday, tuesday, wednesday, thursday, friday, saturday, sunday } = req.body;
    if (monday) user.preferences.generalRoutine.monday = monday;
    if (tuesday) user.preferences.generalRoutine.tuesday = tuesday;
    if (wednesday) user.preferences.generalRoutine.wednesday = wednesday;
    if (thursday) user.preferences.generalRoutine.thursday = thursday;
    if (friday) user.preferences.generalRoutine.friday = friday;
    if (saturday) user.preferences.generalRoutine.saturday = saturday;
    if (sunday) user.preferences.generalRoutine.sunday = sunday;

    await user.save();
    res.json({ message: 'Routine updated', generalRoutine: user.preferences.generalRoutine });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /override — update currentOverride for today
router.put('/override', async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { timeWindows, numberOfBreaks } = req.body;
    user.preferences.currentOverride = {
      date: new Date(),
      timeWindows: timeWindows || [],
      numberOfBreaks: numberOfBreaks || 0
    };

    await user.save();
    res.json({ message: 'Override set for today', currentOverride: user.preferences.currentOverride });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /apikey — update geminiApiKey
router.put('/apikey', async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { geminiApiKey } = req.body;
    user.geminiApiKey = geminiApiKey || '';
    await user.save();

    res.json({ message: 'API key updated', geminiApiKey: user.geminiApiKey ? '****' + user.geminiApiKey.slice(-4) : '' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
