const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const { protect } = require('../middleware/auth');

// All routes use protect middleware
router.use(protect);

// GET / — list all tasks for user, populate subject
router.get('/', async (req, res) => {
  try {
    const tasks = await Task.find({ user: req.user._id })
      .populate('subject')
      .sort({ deadline: 1, priority: -1 });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST / — create task
router.post('/', async (req, res) => {
  try {
    const { subject, title, description, estimatedMinutes, priority, deadline } = req.body;
    const task = await Task.create({
      user: req.user._id,
      subject,
      title,
      description: description || '',
      estimatedMinutes: estimatedMinutes || 60,
      priority: priority || 3,
      deadline
    });
    const populated = await task.populate('subject');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /:id — update task
router.put('/:id', async (req, res) => {
  try {
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true, runValidators: true }
    ).populate('subject');
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /:id/complete — toggle completion
router.put('/:id/complete', async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    task.completed = !task.completed;
    await task.save();
    const populated = await task.populate('subject');
    res.json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /:id — delete task
router.delete('/:id', async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.json({ message: 'Task deleted', task });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
