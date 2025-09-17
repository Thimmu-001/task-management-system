const express = require('express');
const { body, validationResult } = require('express-validator');
const List = require('../models/List');
const Board = require('../models/Board');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/lists
// @desc    Create new list
// @access  Private

router.get('/boards/:id', protect, async (req, res) => {
  try {
    const id=req.params.id;
    const listsss = await Board.id.findById({
      $or: [
        { owner: req.user.id },
        { 'members.user': req.user.id }
      ]
    }).populate('owner', 'name email').sort({ updatedAt: -1 });

    res.json(listsss);
  } catch (error) {
    console.error('Get boards error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});






router.post('/', protect, [
  body('title').notEmpty().withMessage('List title is required'),
  body('title').isLength({ max: 100 }).withMessage('List title cannot exceed 100 characters'),
  body('boardId').notEmpty().withMessage('Board ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, boardId } = req.body;

    // Check if user has access to the board
    const board = await Board.findOne({
      _id: boardId,
      $or: [
        { owner: req.user._id },
        { 'members.user': req.user._id }
      ]
    });

    if (!board) {
      return res.status(404).json({ message: 'Board not found or insufficient permissions' });
    }

    // Get the next position
    const lastList = await List.findOne({ board: boardId }).sort({ position: -1 });
    const position = lastList ? lastList.position + 1 : 1;

    const list = new List({
      title,
      board: boardId,
      position
    });

    await list.save();

    // Add list to board
    board.lists.push(list._id);
    await board.save();

    await list.populate('cards');

    // Emit to socket
    const io = req.app.get('io');
    io.to(boardId).emit('list-created', list);

    res.status(201).json(list);
  } catch (error) {
    console.error('Create list error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/lists/:id
// @desc    Update list
// @access  Private
router.put('/:id', protect, [
  body('title').optional().isLength({ max: 100 }).withMessage('List title cannot exceed 100 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const list = await List.findById(req.params.id);
    if (!list) {
      return res.status(404).json({ message: 'List not found' });
    }

    // Check if user has access to the board
    const board = await Board.findOne({
      _id: list.board,
      $or: [
        { owner: req.user._id },
        { 'members.user': req.user._id }
      ]
    });

    if (!board) {
      return res.status(404).json({ message: 'Board not found or insufficient permissions' });
    }

    const { title, position } = req.body;

    if (title) list.title = title;
    if (position !== undefined) list.position = position;

    await list.save();
    await list.populate('cards');

    // Emit to socket
    const io = req.app.get('io');
    io.to(list.board.toString()).emit('list-updated', list);

    res.json(list);
  } catch (error) {
    console.error('Update list error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/lists/:id
// @desc    Delete list
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const list = await List.findById(req.params.id);
    if (!list) {
      return res.status(404).json({ message: 'List not found' });
    }

    // Check if user has access to the board
    const board = await Board.findOne({
      _id: list.board,
      $or: [
        { owner: req.user._id },
        { 'members.user': req.user._id }
      ]
    });

    if (!board) {
      return res.status(404).json({ message: 'Board not found or insufficient permissions' });
    }

    // Delete associated cards
    const Card = require('../models/Card');
    await Card.deleteMany({ list: list._id });

    // Remove list from board
    board.lists = board.lists.filter(listId => listId.toString() !== list._id.toString());
    await board.save();

    await List.findByIdAndDelete(req.params.id);

    // Emit to socket
    const io = req.app.get('io');
    io.to(list.board.toString()).emit('list-deleted', { listId: list._id, boardId: list.board });

    res.json({ message: 'List deleted successfully' });
  } catch (error) {
    console.error('Delete list error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/lists/:id/reorder
// @desc    Reorder lists
// @access  Private
router.put('/:id/reorder', protect, [
  body('position').isNumeric().withMessage('Position must be a number')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { position } = req.body;

    const list = await List.findById(req.params.id);
    if (!list) {
      return res.status(404).json({ message: 'List not found' });
    }

    // Check if user has access to the board
    const board = await Board.findOne({
      _id: list.board,
      $or: [
        { owner: req.user._id },
        { 'members.user': req.user._id }
      ]
    });

    if (!board) {
      return res.status(404).json({ message: 'Board not found or insufficient permissions' });
    }

    list.position = position;
    await list.save();

    // Emit to socket
    const io = req.app.get('io');
    io.to(list.board.toString()).emit('list-reordered', { listId: list._id, position });

    res.json(list);
  } catch (error) {
    console.error('Reorder list error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
