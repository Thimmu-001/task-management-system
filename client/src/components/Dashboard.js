import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import Header from './common/Header';
import Loading from './common/Loading';
import { Plus, MoreHorizontal, Users, Lock, Globe } from 'lucide-react';
import { format } from 'date-fns';

const Dashboard = () => {
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    color: '#0079bf',
    isPublic: false
  });

  const boardColors = [
    '#0079bf', '#d29034', '#519839', '#b04632',
    '#89609e', '#cd5a91', '#4bbf6b', '#00aecc',
    '#838c91', '#ff991f', '#b60205', '#5319e7'
  ];

  useEffect(() => {
    fetchBoards();
  }, []);

  const fetchBoards = async () => {
    try {
      const response = await axios.get('/api/boards');
      setBoards(response.data);
    } catch (error) {
      toast.error('Failed to fetch boards');
      console.error('Error fetching boards:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBoard = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('/api/boards', createForm);
      setBoards([response.data, ...boards]);
      setShowCreateModal(false);
      setCreateForm({
        title: '',
        description: '',
        color: '#0079bf',
        isPublic: false
      });
      toast.success('Board created successfully!');
    } catch (error) {
      toast.error('Failed to create board');
      console.error('Error creating board:', error);
    }
  };

  const handleDeleteBoard = async (boardId) => {
    if (window.confirm('Are you sure you want to delete this board?')) {
      try {
        await axios.delete(`/api/boards/${boardId}`);
        setBoards(boards.filter(board => board._id !== boardId));
        toast.success('Board deleted successfully!');
      } catch (error) {
        toast.error('Failed to delete board');
        console.error('Error deleting board:', error);
      }
    }
  };

  if (loading) {
    return (
      <>
        <Header />
        <Loading message="Loading your boards..." />
      </>
    );
  }

   

  return (
    <>
      <Header />
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900">Your Boards</h2>
            <p className="text-gray-600 mt-1">Organize your tasks and collaborate with your team</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {/* Create Board Card */}
            <div
              onClick={() => setShowCreateModal(true)}
              className="bg-white rounded-lg border-2 border-dashed border-gray-300 hover:border-gray-400 transition-colors cursor-pointer p-6 flex flex-col items-center justify-center min-h-[120px]"
            >
              <Plus className="h-8 w-8 text-gray-400 mb-2" />
              <p className="text-gray-600 font-medium">Create new board</p>
            </div>

            {/* Board Cards */}
            {boards.map((board) => (
              <div key={board._id} className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow">
                <Link to={`/board/${board._id}`}>
                  <div
                    className="h-20 rounded-t-lg"
                    style={{ backgroundColor: board.color }}
                  ></div>
                </Link>
                
                <div className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <Link to={`/board/${board._id}`}>
                        <h3 className="font-semibold text-gray-900 hover:text-blue-600 transition-colors">
                          {board.title} 
                        </h3>
                      </Link>
                      {board.description && (
                        <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                          {board.description}
                        </p>
                      )}
                    </div>
                    
                    <div className="relative">
                      <button className="text-gray-400 hover:text-gray-600 p-1">
                        <MoreHorizontal key={board.id} onClick={(()=>handleDeleteBoard(board._id))}  className="h-4 w-4" />
                      </button>
                      
                      {/* Dropdown menu would go here */}
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between mt-4 text-sm text-gray-500">
                    <div className="flex items-center space-x-3">
                      {board.isPublic ? (
                        <div className="flex items-center">
                          <Globe className="h-4 w-4 mr-1" />
                          <span>Public</span>
                        </div>
                      ) : (
                        <div className="flex items-center">
                          <Lock className="h-4 w-4 mr-1" />
                          <span>Private</span>
                        </div>
                      )}
                      
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-1" />
                        <span>{board.members?.length || 1}</span>
                      </div>
                    </div>
                    
                    <span className="text-xs">
                      {format(new Date(board.updatedAt), 'MMM d')}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {boards.length === 0 && (
            <div className="text-center py-12">
              <div className="mx-auto h-24 w-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <svg className="h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No boards yet</h3>
              <p className="text-gray-600 mb-6">Create your first board to get started with organizing your tasks.</p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="btn btn-primary"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Board
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Create Board Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Create New Board</h3>
            
            <form onSubmit={handleCreateBoard}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Board Title
                  </label>
                  <input
                    type="text"
                    required
                    className="input"
                    placeholder="Enter board title"
                    value={createForm.title}
                    onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description (Optional)
                  </label>
                  <textarea
                    className="input"
                    rows="3"
                    placeholder="Enter board description"
                    value={createForm.description}
                    onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Board Color
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {boardColors.map((color) => (
                      <button
                        key={color}
                        type="button"
                        className={`w-8 h-8 rounded-full border-2 ${
                          createForm.color === color ? 'border-gray-400' : 'border-gray-200'
                        }`}
                        style={{ backgroundColor: color }}
                        onClick={() => setCreateForm({ ...createForm, color })}
                      />
                    ))}
                  </div>
                </div>
                
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="isPublic"
                    className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    checked={createForm.isPublic}
                    onChange={(e) => setCreateForm({ ...createForm, isPublic: e.target.checked })}
                  />
                  <label htmlFor="isPublic" className="ml-2 text-sm text-gray-700">
                    Make this board public
                  </label>
                </div>
              </div>
              
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-outline"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Board
                </button>
              </div>
            </form>
          </div>









        </div>
      )}
    </>
  );
};

export default Dashboard;
