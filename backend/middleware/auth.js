const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'super_secret_key');
      req.user = await User.findById(decoded.id).select('-password');
      return next();
    } catch (error) {
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  // Fallback: Default Developer/Demo user so frontend can work seamlessly without authentication if needed
  try {
    let defaultUser = await User.findOne({ email: 'student@example.com' });
    if (!defaultUser) {
      defaultUser = await User.create({
        name: 'Demo Student',
        email: 'student@example.com',
        password: 'hashedpassword123',
        preferences: {
          dailyAvailableHours: 4,
          studyStartHour: 9,
          preferredStudyStyle: 'balanced'
        }
      });
    }
    req.user = defaultUser;
    next();
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving fallback user context', error: err.message });
  }
};

module.exports = { protect };
