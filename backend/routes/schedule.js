const express = require('express');
const router = express.Router();
const Schedule = require('../models/Schedule');
const { protect } = require('../middleware/auth');

// All routes use protect middleware
router.use(protect);

// GET /:date — get schedule for a specific date (YYYY-MM-DD)
router.get('/:date', async (req, res) => {
  try {
    const dateStr = req.params.date; // "YYYY-MM-DD"
    const targetDate = new Date(dateStr + 'T00:00:00.000Z');

    const schedule = await Schedule.findOne({
      user: req.user._id,
      date: targetDate
    })
      .populate('blocks.task')
      .populate('blocks.subject');

    if (!schedule) {
      return res.json({ date: dateStr, blocks: [], status: 'draft', warnings: [] });
    }
    res.json(schedule);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /:date/blocks/:blockId — toggle block completion
router.put('/:date/blocks/:blockId', async (req, res) => {
  try {
    const dateStr = req.params.date;
    const targetDate = new Date(dateStr + 'T00:00:00.000Z');
    const { completed } = req.body;

    const schedule = await Schedule.findOne({
      user: req.user._id,
      date: targetDate
    });

    if (!schedule) {
      return res.status(404).json({ error: 'Schedule not found for this date' });
    }

    const block = schedule.blocks.id(req.params.blockId);
    if (!block) {
      return res.status(404).json({ error: 'Block not found' });
    }

    block.completed = completed !== undefined ? completed : !block.completed;
    await schedule.save();

    const populated = await schedule.populate('blocks.task');
    await populated.populate('blocks.subject');

    res.json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
