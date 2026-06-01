const express = require('express');
const router = express.Router();
const Subject = require('../models/Subject');
const { protect } = require('../middleware/auth');

// All routes use protect middleware
router.use(protect);

// GET / — list all subjects for user
router.get('/', async (req, res) => {
  try {
    const subjects = await Subject.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(subjects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST / — create subject
router.post('/', async (req, res) => {
  try {
    const { name, color, difficulty } = req.body;
    const subject = await Subject.create({
      user: req.user._id,
      name,
      color: color || '#3b82f6',
      difficulty: difficulty || 3
    });
    res.status(201).json(subject);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /:id — delete subject
router.delete('/:id', async (req, res) => {
  try {
    const subject = await Subject.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!subject) {
      return res.status(404).json({ error: 'Subject not found' });
    }
    res.json({ message: 'Subject deleted', subject });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
