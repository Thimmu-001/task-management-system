const express = require('express');
const { body, validationResult } = require('express-validator');
const Card = require('../models/Card');
const List = require('../models/List');
const Board = require('../models/Board');
const { protect } = require('../middleware/auth');

const router = express.Router();




// here the labels and all are creted but we are not using those in our application 







// @route   POST /api/cards
// @desc    Create new card
// @access  Private
router.post('/', protect, [
  body('title').notEmpty().withMessage('Card title is required'),
  body('title').isLength({ max: 200 }).withMessage('Card title cannot exceed 200 characters'),
  body('listId').notEmpty().withMessage('List ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, listId } = req.body;

    // Check if user has access to the list/board
    const list = await List.findById(listId);
    if (!list) {
      return res.status(404).json({ message: 'List not found' });
    }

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

    // Get the next position
    const lastCard = await Card.findOne({ list: listId }).sort({ position: -1 });
    const position = lastCard ? lastCard.position + 1 : 1;

    const card = new Card({
      title,
      description,
      list: listId,
      board: list.board,
      position
    });

    await card.save();

    // Add card to list
    list.cards.push(card._id);
    await list.save();

    await card.populate('assignedTo', 'name email');

    // Emit to socket
    const io = req.app.get('io');
    io.to(list.board.toString()).emit('card-created', card);

    res.status(201).json(card);
  } catch (error) {
    console.error('Create card error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/cards/:id
// @desc    Get single card
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const card = await Card.findById(req.params.id)
      .populate('assignedTo', 'name email')
      .populate('comments.author', 'name email')
      .populate('attachments.uploadedBy', 'name email');

    if (!card) {
      return res.status(404).json({ message: 'Card not found' });
    }

    // Check if user has access to the board
    const board = await Board.findOne({
      _id: card.board,
      $or: [
        { owner: req.user._id },
        { 'members.user': req.user._id }
      ]
    });

    if (!board) {
      return res.status(404).json({ message: 'Board not found or insufficient permissions' });
    }

    res.json(card);
  } catch (error) {
    console.error('Get card error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/cards/:id
// @desc    Update card
// @access  Private
router.put('/:id', protect, [
  body('title').optional().isLength({ max: 200 }).withMessage('Card title cannot exceed 200 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const card = await Card.findById(req.params.id);
    if (!card) {
      return res.status(404).json({ message: 'Card not found' });
    }

    // Check if user has access to the board
    const board = await Board.findOne({
      _id: card.board,
      $or: [
        { owner: req.user._id },
        { 'members.user': req.user._id }
      ]
    });

    if (!board) {
      return res.status(404).json({ message: 'Board not found or insufficient permissions' });
    }

    const { title, description, position, dueDate, labels, isCompleted } = req.body;

    if (title) card.title = title;
    if (description !== undefined) card.description = description;
    if (position !== undefined) card.position = position;
    if (dueDate !== undefined) card.dueDate = dueDate;
    if (labels !== undefined) card.labels = labels;
    if (isCompleted !== undefined) card.isCompleted = isCompleted;

    await card.save();
    await card.populate('assignedTo', 'name email');

    // Emit to socket
    const io = req.app.get('io');
    io.to(card.board.toString()).emit('card-updated', card);

    res.json(card);
  } catch (error) {
    console.error('Update card error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/cards/:id
// @desc    Delete card
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const card = await Card.findById(req.params.id);
    if (!card) {
      return res.status(404).json({ message: 'Card not found' });
    }

    // Check if user has access to the board
    const board = await Board.findOne({
      _id: card.board,
      $or: [
        { owner: req.user._id },
        { 'members.user': req.user._id }
      ]
    });

    if (!board) {
      return res.status(404).json({ message: 'Board not found or insufficient permissions' });
    }

    // Remove card from list
    const list = await List.findById(card.list);
    if (list) {
      list.cards = list.cards.filter(cardId => cardId.toString() !== card._id.toString());
      await list.save();
    }

    await Card.findByIdAndDelete(req.params.id);

    // Emit to socket
    const io = req.app.get('io');
    io.to(card.board.toString()).emit('card-deleted', { cardId: card._id, listId: card.list });

    res.json({ message: 'Card deleted successfully' });
  } catch (error) {
    console.error('Delete card error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/cards/:id/assign
// @desc    Assign user to card
// @access  Private
router.post('/:id/assign', protect, [
  body('userId').notEmpty().withMessage('User ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { userId } = req.body;

    const card = await Card.findById(req.params.id);
    if (!card) {
      return res.status(404).json({ message: 'Card not found' });
    }

    // Check if user has access to the board
    const board = await Board.findOne({
      _id: card.board,
      $or: [
        { owner: req.user._id },
        { 'members.user': req.user._id }
      ]
    });

    if (!board) {
      return res.status(404).json({ message: 'Board not found or insufficient permissions' });
    }

    // Check if user is already assigned
    if (card.assignedTo.includes(userId)) {
      return res.status(400).json({ message: 'User is already assigned to this card' });
    }

    card.assignedTo.push(userId);
    await card.save();
    await card.populate('assignedTo', 'name email');

    // Emit to socket
    const io = req.app.get('io');
    io.to(card.board.toString()).emit('card-updated', card);

    res.json(card);
  } catch (error) {
    console.error('Assign card error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/cards/:id/assign/:userId
// @desc    Remove user from card
// @access  Private
router.delete('/:id/assign/:userId', protect, async (req, res) => {
  try {
    const card = await Card.findById(req.params.id);
    if (!card) {
      return res.status(404).json({ message: 'Card not found' });
    }

    // Check if user has access to the board
    const board = await Board.findOne({
      _id: card.board,
      $or: [
        { owner: req.user._id },
        { 'members.user': req.user._id }
      ]
    });

    if (!board) {
      return res.status(404).json({ message: 'Board not found or insufficient permissions' });
    }

    card.assignedTo = card.assignedTo.filter(userId => userId.toString() !== req.params.userId);
    await card.save();
    await card.populate('assignedTo', 'name email');

    // Emit to socket
    const io = req.app.get('io');
    io.to(card.board.toString()).emit('card-updated', card);

    res.json(card);
  } catch (error) {
    console.error('Remove assignment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/cards/:id/comments
// @desc    Add comment to card
// @access  Private
router.post('/:id/comments', protect, [
  body('text').notEmpty().withMessage('Comment text is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { text } = req.body;

    const card = await Card.findById(req.params.id);
    if (!card) {
      return res.status(404).json({ message: 'Card not found' });
    }

    // Check if user has access to the board
    const board = await Board.findOne({
      _id: card.board,
      $or: [
        { owner: req.user._id },
        { 'members.user': req.user._id }
      ]
    });

    if (!board) {
      return res.status(404).json({ message: 'Board not found or insufficient permissions' });
    }

    const comment = {
      text,
      author: req.user._id
    };

    card.comments.push(comment);
    await card.save();
    await card.populate('comments.author', 'name email');

    // Emit to socket
    const io = req.app.get('io');
    io.to(card.board.toString()).emit('card-updated', card);

    res.json(card);
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
