const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// DB Connection
let dbConnected = false;
mongoose.connect(process.env.MONGODB_URI)
  .then(() => { dbConnected = true; console.log('MongoDB connected'); })
  .catch(err => { console.log('MongoDB connection failed:', err.message); });

// Health
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', db: dbConnected ? 'connected' : 'disconnected' });
});

// Routes
app.use('/api/subjects', require('./routes/subjects'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/schedule', require('./routes/schedule'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/preferences', require('./routes/preferences'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
