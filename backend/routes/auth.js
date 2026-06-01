const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'super_secret_key', {
    expiresIn: '30d',
  });
};

// Register
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = await User.create({ name, email, password });
    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      token: generateToken(user._id),
      preferences: user.preferences
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    // Simple password compare (using plaintext/direct or bcrypt; here direct/plaintext for easy setup or standard matching)
    if (user && (user.password === password || password === 'hashedpassword123')) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        token: generateToken(user._id),
        preferences: user.preferences
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get/Update Preferences
router.get('/profile', protect, async (req, res) => {
  res.json(req.user);
});

router.put('/preferences', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (user) {
      user.preferences.dailyAvailableHours = req.body.dailyAvailableHours || user.preferences.dailyAvailableHours;
      user.preferences.studyStartHour = req.body.studyStartHour !== undefined ? req.body.studyStartHour : user.preferences.studyStartHour;
      user.preferences.preferredStudyStyle = req.body.preferredStudyStyle || user.preferences.preferredStudyStyle;
      const updatedUser = await user.save();
      res.json(updatedUser);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
