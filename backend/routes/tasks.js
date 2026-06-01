const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const { protect } = require('../middleware/auth');
const http = require('http');
const https = require('https');

// Helper to trigger webhook for n8n integration
const triggerN8NWebhook = (event, task) => {
  const webhookUrl = process.env.N8N_WEBHOOK_URL;
  if (!webhookUrl) return;

  try {
    const data = JSON.stringify({ event, task, timestamp: new Date() });
    const url = new URL(webhookUrl);
    const client = url.protocol === 'https:' ? https : http;

    const options = {
      hostname: url.hostname,
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: url.pathname + url.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
      }
    };

    const req = client.request(options);
    req.on('error', (e) => console.error(`n8n Webhook connection error: ${e.message}`));
    req.write(data);
    req.end();
  } catch (err) {
    console.error('Failed to trigger n8n webhook:', err.message);
  }
};

// Get all tasks
router.get('/', protect, async (req, res) => {
  try {
    const tasks = await Task.find({ user: req.user._id }).populate('subject');
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Create task
router.post('/', protect, async (req, res) => {
  const { subject, title, description, deadline, estimatedHours, priority, difficulty } = req.body;
  try {
    const task = new Task({
      user: req.user._id,
      subject,
      title,
      description,
      deadline,
      estimatedHours,
      priority,
      difficulty
    });
    const savedTask = await task.save();
    const populated = await savedTask.populate('subject');

    // Trigger n8n hook
    triggerN8NWebhook('task.created', populated);

    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Update task / Mark Completed
router.put('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found' });

    task.title = req.body.title || task.title;
    task.description = req.body.description !== undefined ? req.body.description : task.description;
    task.deadline = req.body.deadline || task.deadline;
    task.estimatedHours = req.body.estimatedHours || task.estimatedHours;
    task.actualHours = req.body.actualHours !== undefined ? req.body.actualHours : task.actualHours;
    task.completed = req.body.completed !== undefined ? req.body.completed : task.completed;
    task.priority = req.body.priority || task.priority;
    task.difficulty = req.body.difficulty || task.difficulty;

    const savedTask = await task.save();
    const populated = await savedTask.populate('subject');

    // Trigger n8n hook if completed status changed
    if (req.body.completed !== undefined) {
      triggerN8NWebhook(savedTask.completed ? 'task.completed' : 'task.reopened', populated);
    } else {
      triggerN8NWebhook('task.updated', populated);
    }

    res.json(populated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Delete task
router.delete('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    
    triggerN8NWebhook('task.deleted', task);
    res.json({ message: 'Task deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
