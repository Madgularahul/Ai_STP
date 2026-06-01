const express = require('express');
const router = express.Router();
const Subject = require('../models/Subject');
const Task = require('../models/Task');
const Schedule = require('../models/Schedule');
const { protect } = require('../middleware/auth');
const {
  decomposeWithAI,
  generateOptimizedSchedule,
  getEffectiveRoutine
} = require('../services/aiEngine');

// All routes use protect middleware
router.use(protect);

// POST /generate — AI-powered: decompose prompt into subjects+tasks, then solve schedule
router.post('/generate', async (req, res) => {
  try {
    const { prompt, targetDate } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'A study goal prompt is required.' });
    }

    const apiKey = req.user.geminiApiKey;

    // Step 1: Use AI to decompose the prompt into subjects and tasks
    let decomposed;
    try {
      decomposed = await decomposeWithAI(prompt, apiKey);
    } catch (aiErr) {
      return res.status(400).json({ error: aiErr.message });
    }

    // Step 2: Create/find subjects in DB
    const subjectMap = {}; // name -> Subject doc
    for (const subData of decomposed.subjects) {
      let existing = await Subject.findOne({ user: req.user._id, name: subData.name });
      if (!existing) {
        existing = await Subject.create({
          user: req.user._id,
          name: subData.name,
          color: subData.color || '#3b82f6',
          difficulty: subData.difficulty || 3
        });
      }
      subjectMap[subData.name] = existing;
    }

    // Step 3: Create tasks in DB
    const dateStr = targetDate || new Date().toISOString().split('T')[0];
    const createdTasks = [];

    for (const taskData of decomposed.tasks) {
      const subject = subjectMap[taskData.subjectName];
      if (!subject) continue; // skip tasks with unknown subjects

      const task = await Task.create({
        user: req.user._id,
        subject: subject._id,
        title: taskData.title,
        description: taskData.description || '',
        estimatedMinutes: taskData.estimatedMinutes || 60,
        priority: taskData.priority || 3,
        deadline: taskData.deadline || dateStr
      });

      // Attach subject info for the solver
      createdTasks.push({
        _id: task._id,
        title: task.title,
        estimatedMinutes: task.estimatedMinutes,
        priority: task.priority,
        deadline: task.deadline,
        subject: subject._id
      });
    }

    // Step 4: Get effective routine for the target date
    const targetDateObj = new Date(dateStr + 'T00:00:00.000Z');
    const routine = getEffectiveRoutine(req.user, targetDateObj);

    // Step 5: Run constraint solver
    const schedule = generateOptimizedSchedule(
      createdTasks,
      routine.timeWindows,
      routine.numberOfBreaks
    );

    // Return draft schedule (not saved to DB yet)
    res.json({
      date: dateStr,
      blocks: schedule.blocks,
      warnings: schedule.warnings,
      status: 'draft',
      subjects: Object.values(subjectMap),
      tasks: createdTasks
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /generate-from-tasks — generate schedule from existing tasks (no AI)
router.post('/generate-from-tasks', async (req, res) => {
  try {
    const { date } = req.body;
    const dateStr = date || new Date().toISOString().split('T')[0];
    const targetDate = new Date(dateStr + 'T00:00:00.000Z');

    // Fetch incomplete tasks for the user, ordered by priority and deadline
    const tasks = await Task.find({
      user: req.user._id,
      completed: false
    }).populate('subject').sort({ priority: -1, deadline: 1 });

    if (tasks.length === 0) {
      return res.json({
        date: dateStr,
        blocks: [],
        warnings: ['No incomplete tasks found. Create some tasks first.'],
        status: 'draft'
      });
    }

    // Map tasks to solver format
    const solverTasks = tasks.map(t => ({
      _id: t._id,
      title: t.title,
      estimatedMinutes: t.estimatedMinutes,
      priority: t.priority,
      deadline: t.deadline,
      subject: t.subject?._id || t.subject
    }));

    // Get effective routine for the target date
    const routine = getEffectiveRoutine(req.user, targetDate);

    // Run constraint solver
    const schedule = generateOptimizedSchedule(
      solverTasks,
      routine.timeWindows,
      routine.numberOfBreaks
    );

    res.json({
      date: dateStr,
      blocks: schedule.blocks,
      warnings: schedule.warnings,
      status: 'draft'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /finalize — save draft schedule to DB
router.post('/finalize', async (req, res) => {
  try {
    const { date, blocks, warnings } = req.body;

    if (!date) {
      return res.status(400).json({ error: 'Date is required.' });
    }

    const targetDate = new Date(date + 'T00:00:00.000Z');

    // Upsert: if schedule exists for this date, replace it
    const schedule = await Schedule.findOneAndUpdate(
      { user: req.user._id, date: targetDate },
      {
        user: req.user._id,
        date: targetDate,
        blocks: blocks || [],
        warnings: warnings || [],
        status: 'finalized'
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const populated = await schedule.populate('blocks.task');
    await populated.populate('blocks.subject');

    res.json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
