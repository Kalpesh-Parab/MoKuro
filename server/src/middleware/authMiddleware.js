import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const protect = async (req, res, next) => {
  let token;
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        return res.status(401).json({ message: 'User not found' });
      }
      if (!req.user.isActive) {
        return res.status(403).json({ message: 'Account disabled by Admin' });
      }

      // Update lastActive timestamp (throttled to once every 60s to minimize DB writes)
      const now = Date.now();
      if (
        !req.user.lastActive ||
        now - new Date(req.user.lastActive).getTime() > 60000
      ) {
        User.findByIdAndUpdate(req.user._id, { lastActive: new Date() }).catch(
          () => {},
        );
      }

      return next();
    } catch (error) {
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }
  return res.status(401).json({ message: 'Not authorized, no token' });
};

export const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'owner') {
    return next();
  }
  res.status(403);
  return next(new Error('Access denied: Admin privileges required'));
};
