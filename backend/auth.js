const jwt = require('jsonwebtoken');
const users = require('./users');

// Returns the user id inside the token, or null if the token is wrong or too old.
function readToken(req) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    return jwt.verify(token, process.env.JWT_SECRET).userId;
  } catch {
    return null;
  }
}

// Middleware: a request goes on to the route only if the user has one of these roles.
// Example: requireRole('Admin')
function requireRole(...roles) {
  return async (req, res, next) => {
    try {
      const userId = readToken(req);
      const user = userId ? await users.findById(userId) : null;
      if (!user || user.account_status !== 'Active') {
        return res.status(401).json({ error: 'Please log in' });
      }
      if (!roles.includes(user.user_type)) {
        return res.status(403).json({ error: 'You are not allowed to do this' });
      }
      req.user = user;
      next();
    } catch (error) {
      next(error);
    }
  };
}

module.exports = { requireRole };
