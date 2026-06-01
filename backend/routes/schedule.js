const express = require('express');
const router = express.Router();
const Schedule = require('../models/Schedule');
const Task = require('../models/Task');
const Subject = require('../models/Subject');
const { protect } = require('../middleware/auth');
const { rankTasks, generateWeeklySchedule } = require('../services/aiEngine');

// Get active schedule
router.get('/', protect, async (req, res) => {
  try {
    const schedule = await Schedule.find({ user: req.user._id })
      .populate('task')
      .populate('subject')
      .sort({ date: 1, startHour: 1 });
    res.json(schedule);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Generate or adjust schedule with AI
router.post('/generate', protect, async (req, res) => {
  try {
    const tasks = await Task.find({ user: req.user._id, completed: false });
    const subjects = await Subject.find({ user: req.user._id });

    if (tasks.length === 0) {
      return res.status(400).json({ message: 'No active tasks found to schedule.' });
    }

    const ranked = rankTasks(tasks, subjects);
    const newSlots = generateWeeklySchedule(ranked, req.user.preferences, subjects);

    // Delete future schedule slots first to rebuild updated calendar
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);
    await Schedule.deleteMany({ user: req.user._id, date: { $gte: todayMidnight }, completed: false });

    // Insert new schedule slots
    const inserted = await Schedule.insertMany(
      newSlots.map(slot => ({
        ...slot,
        user: req.user._id
      }))
    );

    const fullSchedule = await Schedule.find({ user: req.user._id })
      .populate('task')
      .populate('subject')
      .sort({ date: 1, startHour: 1 });

    res.json(fullSchedule);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Mark a specific scheduled study slot as completed
router.put('/:id', protect, async (req, res) => {
  try {
    const slot = await Schedule.findOne({ _id: req.params.id, user: req.user._id });
    if (!slot) return res.status(404).json({ message: 'Schedule slot not found' });

    slot.completed = req.body.completed !== undefined ? req.body.completed : slot.completed;
    await slot.save();

    // Dynamically increment actual completed hours on the associated task
    if (slot.completed) {
      const task = await Task.findById(slot.task);
      if (task) {
        task.actualHours += slot.duration;
        // Auto-complete task if it reaches or exceeds the target hours (or user preferences)
        if (task.actualHours >= task.estimatedHours) {
          task.completed = true;
        }
        await task.save();
      }
    }

    res.json(slot);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
