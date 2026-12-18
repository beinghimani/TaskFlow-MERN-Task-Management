const mongoose = require('mongoose');
const Task = require('../models/Task');

const PRIORITIES = ['Low', 'Medium', 'High'];
const STATUSES = ['Pending', 'In Progress', 'Completed'];

function parseTaskInput(body, { partial = false } = {}) {
  const input = {};
  const errors = [];

  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: ['Request body must be a JSON object'] };
  }

  if (!partial || body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim()) {
      errors.push('Title is required');
    } else {
      input.title = body.title.trim();
    }
  }

  if (body.description !== undefined) {
    if (body.description !== null && typeof body.description !== 'string') {
      errors.push('Description must be a string');
    } else {
      input.description = body.description === null ? '' : body.description.trim();
    }
  }

  if (body.priority !== undefined) {
    if (!PRIORITIES.includes(body.priority)) {
      errors.push(`Priority must be one of: ${PRIORITIES.join(', ')}`);
    } else {
      input.priority = body.priority;
    }
  }

  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) {
      errors.push(`Status must be one of: ${STATUSES.join(', ')}`);
    } else {
      input.status = body.status;
    }
  }

  if (body.dueDate !== undefined && body.dueDate !== null && body.dueDate !== '') {
    const dueDate = new Date(body.dueDate);
    if (Number.isNaN(dueDate.getTime())) {
      errors.push('Due date must be a valid date');
    } else {
      input.dueDate = dueDate;
    }
  } else if (body.dueDate === null || body.dueDate === '') {
    input.dueDate = null;
  }

  return { input, errors };
}

const getTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ user: req.user.id }).sort({ createdAt: -1 });
    return res.status(200).json(tasks);
  } catch (error) {
    console.error('Get tasks error:', error.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

const createTask = async (req, res) => {
  try {
    const { input, errors } = parseTaskInput(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const task = await Task.create({ ...input, user: req.user.id });
    return res.status(201).json(task);
  } catch (error) {
    console.error('Create task error:', error.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

const getTask = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const task = await Task.findOne({ _id: req.params.id, user: req.user.id });
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    return res.status(200).json(task);
  } catch (error) {
    console.error('Get task error:', error.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

const updateTask = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const { input, errors } = parseTaskInput(req.body, { partial: true });
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: input },
      { returnDocument: 'after', runValidators: true }
    );

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    return res.status(200).json(task);
  } catch (error) {
    console.error('Update task error:', error.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

const deleteTask = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    return res.status(200).json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Delete task error:', error.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getTasks,
  createTask,
  getTask,
  updateTask,
  deleteTask,
  PRIORITIES,
  STATUSES,
};
