import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { 
  X, 
  Calendar, 
  User, 
  MessageSquare, 
  Paperclip,
  Check,
  Plus,
  Tag
} from 'lucide-react';
import { format } from 'date-fns';

const CardModal = ({ card, boardId, boardMembers, onClose }) => {
  const { user } = useAuth();
  const [cardData, setCardData] = useState(card);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(card.title);
  const [editDescription, setEditDescription] = useState(card.description || '');
  const [newComment, setNewComment] = useState('');
  const [showLabelEditor, setShowLabelEditor] = useState(false);
  const [newLabel, setNewLabel] = useState({ text: '', color: '#3b82f6' });

  const labelColors = [
    '#3b82f6', '#ef4444', '#10b981', '#f59e0b',
    '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'
  ];

  useEffect(() => {
    setCardData(card);
    setEditTitle(card.title);
    setEditDescription(card.description || '');
  }, [card]);

  const updateCard = async (updates) => {
    try {
      const response = await axios.put(`/api/cards/${card._id}`, updates);
      setCardData(response.data);
      toast.success('Card updated successfully!');
    } catch (error) {
      toast.error('Failed to update card');
      console.error('Error updating card:', error);
    }
  };

  const handleSaveTitle = () => {
    if (editTitle.trim() && editTitle !== cardData.title) {
      updateCard({ title: editTitle });
    }
    setIsEditing(false);
  };

  const handleSaveDescription = () => {
    updateCard({ description: editDescription });
  };

  const handleToggleComplete = () => {
    updateCard({ isCompleted: !cardData.isCompleted });
  };

  const handleDueDateChange = (date) => {
    updateCard({ dueDate: date });
  };

  const handleAssignUser = async (userId) => {
    try {
      await axios.post(`/api/cards/${card._id}/assign`, { userId });
      const updatedCard = await axios.get(`/api/cards/${card._id}`);
      setCardData(updatedCard.data);
      toast.success('User assigned successfully!');
    } catch (error) {
      toast.error('Failed to assign user');
      console.error('Error assigning user:', error);
    }
  };

  const handleRemoveUser = async (userId) => {
    try {
      await axios.delete(`/api/cards/${card._id}/assign/${userId}`);
      const updatedCard = await axios.get(`/api/cards/${card._id}`);
      setCardData(updatedCard.data);
      toast.success('User removed successfully!');
    } catch (error) {
      toast.error('Failed to remove user');
      console.error('Error removing user:', error);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      await axios.post(`/api/cards/${card._id}/comments`, { text: newComment });
      const updatedCard = await axios.get(`/api/cards/${card._id}`);
      setCardData(updatedCard.data);
      setNewComment('');
      toast.success('Comment added successfully!');
    } catch (error) {
      toast.error('Failed to add comment');
      console.error('Error adding comment:', error);
    }
  };

  const handleAddLabel = () => {
    if (!newLabel.text.trim()) return;

    const updatedLabels = [...(cardData.labels || []), newLabel];
    updateCard({ labels: updatedLabels });
    setNewLabel({ text: '', color: '#3b82f6' });
    setShowLabelEditor(false);
  };

  const handleRemoveLabel = (index) => {
    const updatedLabels = cardData.labels.filter((_, i) => i !== index);
    updateCard({ labels: updatedLabels });
  };

  const isOverdue = cardData.dueDate && new Date(cardData.dueDate) < new Date() && !cardData.isCompleted;
  const isDueSoon = cardData.dueDate && 
    new Date(cardData.dueDate) <= new Date(Date.now() + 24 * 60 * 60 * 1000) && 
    new Date(cardData.dueDate) >= new Date() && 
    !cardData.isCompleted;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              {isEditing ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    className="w-full text-xl font-semibold border-none focus:outline-none focus:ring-2 focus:ring-blue-500 rounded p-1"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onBlur={handleSaveTitle}
                    onKeyPress={(e) => e.key === 'Enter' && handleSaveTitle()}
                    autoFocus
                  />
                </div>
              ) : (
                <h2 
                  className="text-xl font-semibold text-gray-900 cursor-pointer hover:bg-gray-100 p-1 rounded"
                  onClick={() => setIsEditing(true)}
                >
                  {cardData.title}
                </h2>
              )}
              <p className="text-sm text-gray-600 mt-1">
                in list <span className="font-medium">List Name</span>
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 p-1"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Labels */}
          {cardData.labels && cardData.labels.length > 0 && (
            <div className="mb-4">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Labels</h3>
              <div className="flex flex-wrap gap-2">
                {cardData.labels.map((label, index) => (
                  <span
                    key={index}
                    className="px-2 py-1 text-xs rounded-full text-white flex items-center"
                    style={{ backgroundColor: label.color }}
                  >
                    {label.text}
                    <button
                      onClick={() => handleRemoveLabel(index)}
                      className="ml-1 hover:bg-white hover:bg-opacity-20 rounded-full p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <button
                  onClick={() => setShowLabelEditor(true)}
                  className="px-2 py-1 text-xs border border-gray-300 rounded-full text-gray-600 hover:bg-gray-100"
                >
                  <Plus className="h-3 w-3 inline mr-1" />
                  Add
                </button>
              </div>
            </div>
          )}

          {/* Description */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-gray-700 mb-2">Description</h3>
            <textarea
              className="w-full border border-gray-300 rounded-md p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows="3"
              placeholder="Add a description..."
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              onBlur={handleSaveDescription}
            />
          </div>

          {/* Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {/* Due Date */}
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                <Calendar className="h-4 w-4 mr-1" />
                Due Date
              </h3>
              <div className="space-y-2">
                <input
                  type="date"
                  className="input text-sm"
                  value={cardData.dueDate ? format(new Date(cardData.dueDate), 'yyyy-MM-dd') : ''}
                  onChange={(e) => handleDueDateChange(e.target.value || null)}
                />
                {cardData.dueDate && (
                  <div className={`text-sm ${
                    isOverdue ? 'text-red-600' : 
                    isDueSoon ? 'text-yellow-600' : 'text-gray-600'
                  }`}>
                    {isOverdue && 'Overdue - '}
                    {isDueSoon && 'Due soon - '}
                    {format(new Date(cardData.dueDate), 'MMM d, yyyy')}
                  </div>
                )}
              </div>
            </div>

            {/* Assigned Members */}
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
                <User className="h-4 w-4 mr-1" />
                Members
              </h3>
              <div className="space-y-2">
                {cardData.assignedTo && cardData.assignedTo.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {cardData.assignedTo.map((user) => (
                      <div
                        key={user._id}
                        className="flex items-center bg-gray-100 rounded-full px-3 py-1 text-sm"
                      >
                        <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-medium mr-2">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <span>{user.name}</span>
                        <button
                          onClick={() => handleRemoveUser(user._id)}
                          className="ml-2 text-gray-400 hover:text-gray-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                
                <select
                  className="input text-sm"
                  onChange={(e) => e.target.value && handleAssignUser(e.target.value)}
                  value=""
                >
                  <option value="">Assign to member</option>
                  {boardMembers?.map((member) => (
                    <option key={member.user._id} value={member.user._id}>
                      {member.user.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Comments */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center">
              <MessageSquare className="h-4 w-4 mr-1" />
              Comments
            </h3>
            
            <div className="space-y-3 mb-4">
              {cardData.comments && cardData.comments.map((comment, index) => (
                <div key={index} className="flex space-x-3">
                  <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium flex-shrink-0">
                    {comment.author.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="bg-gray-100 rounded-lg p-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-gray-900">
                          {comment.author.name}
                        </span>
                        <span className="text-xs text-gray-500">
                          {format(new Date(comment.createdAt), 'MMM d, h:mm a')}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700">{comment.text}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddComment}>
              <div className="flex space-x-3">
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium flex-shrink-0">
                  {user?.name?.charAt(0)?.toUpperCase()}
                </div>
                <div className="flex-1">
                  <textarea
                    className="w-full border border-gray-300 rounded-md p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows="2"
                    placeholder="Write a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex justify-end mt-2">
                <button
                  type="submit"
                  disabled={!newComment.trim()}
                  className="btn btn-primary btn-sm"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Label Editor Modal */}
      {showLabelEditor && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60">
          <div className="bg-white rounded-lg p-6 w-full max-w-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Label</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Label Text
                </label>
                <input
                  type="text"
                  className="input"
                  placeholder="Enter label text"
                  value={newLabel.text}
                  onChange={(e) => setNewLabel({ ...newLabel, text: e.target.value })}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Color
                </label>
                <div className="flex flex-wrap gap-2">
                  {labelColors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`w-8 h-8 rounded-full border-2 ${
                        newLabel.color === color ? 'border-gray-400' : 'border-gray-200'
                      }`}
                      style={{ backgroundColor: color }}
                      onClick={() => setNewLabel({ ...newLabel, color })}
                    />
                  ))}
                </div>
              </div>
            </div>
            
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowLabelEditor(false)}
                className="btn btn-outline"
              >
                Cancel
              </button>
              <button
                onClick={handleAddLabel}
                className="btn btn-primary"
              >
                Add Label
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CardModal;
