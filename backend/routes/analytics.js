const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const Subject = require('../models/Subject');
const Schedule = require('../models/Schedule');
const { protect } = require('../middleware/auth');
const { getProductivityInsights } = require('../services/aiEngine');

router.get('/', protect, async (req, res) => {
  try {
    const tasks = await Task.find({ user: req.user._id });
    const subjects = await Subject.find({ user: req.user._id });
    const completedSchedules = await Schedule.find({ user: req.user._id, completed: true });

    const insights = getProductivityInsights(tasks, subjects, completedSchedules);
    res.json(insights);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
