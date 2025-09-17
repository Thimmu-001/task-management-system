const express = require('express');
const { body, validationResult } = require('express-validator');
const Board = require('../models/Board');
const List = require('../models/List');
const Card = require('../models/Card');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/boards
// @desc    Get all boards for the user
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const boards = await Board.find({
      $or: [
        { owner: req.user._id },
        { 'members.user': req.user._id }
      ]
    }).populate('owner', 'name email').sort({ updatedAt: -1 });

    res.json(boards);
  } catch (error) {
    console.error('Get boards error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/boards/:id
// @desc    Get single board
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const board = await Board.findOne({
      _id: req.params.id,
      $or: [
        { owner: req.user._id },
        { 'members.user': req.user._id },
        { isPublic: true }
      ]
    })
      .populate('owner', 'name email')
      .populate('members.user', 'name email')
      .populate({
        path: 'lists',
        populate: {
          path: 'cards',
          populate: {
            path: 'assignedTo',
            select: 'name email'
          }
        }
      });

    if (!board) {
      return res.status(404).json({ message: 'Board not found' });
    }

    res.json(board);
  } catch (error) {
    console.error('Get board error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/boards
// @desc    Create new board
// @access  Private
router.post('/', protect, [
  body('title').notEmpty().withMessage('Board title is required'),
  body('title').isLength({ max: 100 }).withMessage('Board title cannot exceed 100 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, color, isPublic } = req.body;

    const board = new Board({
      title,
      description,
      color,
      isPublic,
      owner: req.user._id,
      members: [{
        user: req.user._id,
        role: 'admin'
      }]
    });

    await board.save();
    await board.populate('owner', 'name email');

    // Emit to socket
    const io = req.app.get('io');
    io.to(board._id.toString()).emit('board-created', board);

    res.status(201).json(board);
  } catch (error) {
    console.error('Create board error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/boards/:id
// @desc    Update board
// @access  Private
router.put('/:id', protect, [
  body('title').optional().isLength({ max: 100 }).withMessage('Board title cannot exceed 100 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const board = await Board.findOne({
      _id: req.params.id,
      $or: [
        { owner: req.user._id },
        { 'members.user': req.user._id, 'members.role': 'admin' }
      ]
    });

    if (!board) {
      return res.status(404).json({ message: 'Board not found or insufficient permissions' });
    }

    const { title, description, color, isPublic } = req.body;

    if (title) board.title = title;
    if (description !== undefined) board.description = description;
    if (color) board.color = color;
    if (isPublic !== undefined) board.isPublic = isPublic;

    await board.save();
    await board.populate('owner', 'name email');

    // Emit to socket
    const io = req.app.get('io');
    io.to(board._id.toString()).emit('board-updated', board);

    res.json(board);
  } catch (error) {
    console.error('Update board error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/boards/:id
// @desc    Delete board
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const board = await Board.findOne({
      _id: req.params.id,
      owner: req.user._id
    });

    if (!board) {
      return res.status(404).json({ message: 'Board not found or insufficient permissions' });
    }

    // Delete associated lists and cards
    await List.deleteMany({ board: board._id });
    await Card.deleteMany({ board: board._id });

    await Board.findByIdAndDelete(req.params.id);

    // Emit to socket
    const io = req.app.get('io');
    io.to(board._id.toString()).emit('board-deleted', { boardId: board._id });

    res.json({ message: 'Board deleted successfully' });
  } catch (error) {
    console.error('Delete board error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/boards/:id/members
// @desc    Add member to board
// @access  Private
router.post('/:id/members', protect, [
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('role').optional().isIn(['admin', 'member']).withMessage('Role must be admin or member')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const board = await Board.findOne({
      _id: req.params.id,
      $or: [
        { owner: req.user._id },
        { 'members.user': req.user._id, 'members.role': 'admin' }
      ]
    });

    if (!board) {
      return res.status(404).json({ message: 'Board not found or insufficient permissions' });
    }

    const { email, role = 'member' } = req.body;

    // Find user by email
    const User = require('../models/User');
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if user is already a member
    const existingMember = board.members.find(member => 
      member.user.toString() === user._id.toString()
    );

    if (existingMember) {
      return res.status(400).json({ message: 'User is already a member of this board' });
    }

    board.members.push({
      user: user._id,
      role
    });

    await board.save();
    await board.populate('members.user', 'name email');

    // Emit to socket
    const io = req.app.get('io');
    io.to(board._id.toString()).emit('member-added', board);

    res.json(board);
  } catch (error) {
    console.error('Add member error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
