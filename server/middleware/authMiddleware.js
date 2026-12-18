const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  try {
    // First, make sure the request includes the Authorization header with the "Bearer" prefix.
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Authentication required. Use the format: Bearer <your-jwt-token>',
      });
    }

    const token = authHeader.split(' ')[1]; // Everything after "Bearer "
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
      if (err || !decoded || !decoded.userId) {
        return res.status(401).json({ message: 'Invalid or expired token' });
      }

      // Attach the authenticated user's ID to req.user using the payload field named "userId"
      req.user = { id: decoded.userId };
      next();
    });
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

module.exports = authMiddleware;
