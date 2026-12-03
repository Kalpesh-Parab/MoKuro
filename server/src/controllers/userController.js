import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';

export const getUsers = async (req, res, next) => {
  try {
    const users = await User.find({})
      .select('-password')
      .sort({ role: -1, createdAt: -1 });
    res.json(users);
  } catch (error) {
    next(error);
  }
};

export const createCaptain = async (req, res, next) => {
  try {
    const { name, email, password, role = 'captain' } = req.body;
    const exists = await User.findOne({ email: email?.toLowerCase() });
    if (exists) {
      res.status(400);
      throw new Error('A user with this email already exists');
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role === 'owner' ? 'owner' : 'captain',
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      lastActive: user.lastActive,
    });
  } catch (error) {
    next(error);
  }
};

export const toggleUserAccess = async (req, res, next) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      res.status(404);
      throw new Error('User not found');
    }
    if (String(targetUser._id) === String(req.user._id)) {
      res.status(400);
      throw new Error('You cannot disable your own admin account');
    }

    targetUser.isActive = !targetUser.isActive;
    await targetUser.save();

    res.json({
      _id: targetUser._id,
      name: targetUser.name,
      email: targetUser.email,
      role: targetUser.role,
      isActive: targetUser.isActive,
      lastActive: targetUser.lastActive,
    });
  } catch (error) {
    next(error);
  }
};

export const getAuditLogs = async (req, res, next) => {
  try {
    const logs = await AuditLog.find({}).sort({ createdAt: -1 }).limit(100);
    res.json(logs);
  } catch (error) {
    next(error);
  }
};
