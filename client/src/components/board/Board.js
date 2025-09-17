import React, { useState, useEffect } from 'react';
import { useParams, useNavigate,Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';// Toast notifications for user feedback.
import Header from '../common/Header';
import Loading from '../common/Loading';
import List from './List';
import { useSocket } from '../../contexts/SocketContext';
import { 
  DndContext, 
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,  
  useSensors
} from '@dnd-kit/core';

/*
DndContext → The main provider/wrapper that enables drag-and-drop inside it.
DragOverlay → A floating element that follows the cursor when dragging an item.
closestCorners → Collision detection strategy: decides where a dragged item should land (e.g., closest corner).
PointerSensor → Detects drag actions with mouse/touch.
KeyboardSensor → Lets you move items with keyboard arrows/keys.
useSensor → Hook to configure a specific sensor (e.g., pointer, keyboard).
useSensors → Hook to combine multiple sensors (pointer + keyboard).
*/ 
/*

arrayMove → Helper function to move items in an array. 
In a React component, after dragging, you’d use arrayMove to update state so the UI reflects the new order.

sortableKeyboardCoordinates → Helper function to get keyboard arrow keys for sorting. 
It allows users to move items with the keyboard (arrows, space, enter) instead of only mouse dragging.



Plus, ArrowLeft, Users, Settings → Lucide React icons.
*/ 




import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Plus, ArrowLeft, Users, Settings } from 'lucide-react';

const Board = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { socket, joinBoard, leaveBoard } = useSocket();
  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreateList, setShowCreateList] = useState(false);
  const [newListTitle, setNewListTitle] = useState('');
  const [activeId, setActiveId] = useState(null);


  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    fetchBoard();
    joinBoard(id);

    return () => {
      leaveBoard(id);
    };
  }, [id]);

  useEffect(() => {
    if (socket) {
      socket.on('list-created', handleListCreated);
      socket.on('list-updated', handleListUpdated);
      socket.on('list-deleted', handleListDeleted);
      socket.on('card-created', handleCardCreated);
      socket.on('card-updated', handleCardUpdated);
      socket.on('card-deleted', handleCardDeleted);

      return () => {
        socket.off('list-created');
        socket.off('list-updated');
        socket.off('list-deleted');
        socket.off('card-created');
        socket.off('card-updated');
        socket.off('card-deleted');
      };
    }
  }, [socket]);

  const fetchBoard = async () => {
    try {
      const response = await axios.get(`/api/boards/${id}`);
      setBoard(response.data);
    } catch (error) {
      toast.error('Failed to fetch board');
      console.error('Error fetching board:', error);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleListCreated = (newList) => {
    setBoard(prevBoard => {
      const exists = prevBoard.lists.some(l => l._id === newList._id);
      if (exists) return prevBoard;
      return { ...prevBoard, lists: [...prevBoard.lists, newList] };
    });  
  };

  const handleListUpdated = (updatedList) => {
    setBoard(prevBoard => ({
      ...prevBoard,
      lists: prevBoard.lists.map(list => 
        list._id === updatedList._id ? updatedList : list
      )
    }));
  };

  const handleListDeleted = ({ listId }) => {
    setBoard(prevBoard => ({
      ...prevBoard,
      lists: prevBoard.lists.filter(list => list._id !== listId)
    }));
  };

  const handleCardCreated = (newCard) => {
    setBoard(prevBoard => ({
      ...prevBoard,
      lists: prevBoard.lists.map(list => {
        if (list._id !== newCard.list) return list;
        const exists = list.cards?.some(card => card._id === newCard._id);
        if (exists) return list;
        return { ...list, cards: [...(list.cards || []), newCard] };
      })
    }));
  };

  const handleCardUpdated = (updatedCard) => {
    setBoard(prevBoard => ({
      ...prevBoard,
      lists: prevBoard.lists.map(list => 
        list._id === updatedCard.list
          ? {
              ...list,
              cards: list.cards.map(card => 
                card._id === updatedCard._id ? updatedCard : card
              )
            }
          : list
      )
    }));
  };

  const handleCardDeleted = ({ cardId, listId }) => {
    setBoard(prevBoard => ({
      ...prevBoard,
      lists: prevBoard.lists.map(list => 
        list._id === listId
          ? { ...list, cards: list.cards.filter(card => card._id !== cardId) }
          : list
      )
    }));
  };

  const createList = async (e) => {
    e.preventDefault();
    if (!newListTitle.trim()) return;

    try {
      const response = await axios.post('/api/lists', {
        title: newListTitle,
        boardId: id
      });
      
      setBoard(prevBoard => ({
        ...prevBoard,
        lists: [...prevBoard.lists, response.data]
      }));
      
      setNewListTitle('');
      setShowCreateList(false);
      toast.success('List created successfully!');
    } catch (error) {
      toast.error('Failed to create list');
      console.error('Error creating list:', error);
    }
  };

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    setActiveId(null);

    // Only list reordering shown here (cards logic unchanged)
  };

  if (loading) {
    return (
      <>
        <Header />
        <Loading message="Loading board..." />
      </>
    );
  }

  if (!board) {
    return (
      <>
        <Header />
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Board not found</h2>
            <p className="text-gray-600 mb-4">The board you're looking for doesn't exist or you don't have access to it.</p>
            <button
              onClick={() => navigate('/dashboard')}
              className="btn btn-primary"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="min-h-screen bg-gray-100">
        {/* Board Header */}
        <div 
          className="h-32 flex items-end px-6 pb-6"
          style={{ backgroundColor: board.color }}
        >
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/dashboard')}
                className="text-white hover:bg-white hover:bg-opacity-20 rounded-lg p-2 transition-colors"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-white">{board.title}</h1>
                {board.description && (
                  <p className="text-white text-opacity-90">{board.description}</p>
                )}
              </div>
            </div>
            
            <div className="flex items-center space-x-4 text-white">
              <div className="flex items-center space-x-2">
                <Users className="h-5 w-5" />
                <span>{board.members?.length || 1} members</span>
              </div>
              <button className="text-white hover:bg-white hover:bg-opacity-20 rounded-lg p-2 transition-colors">
                <Settings className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Board Content */}
        <div className="p-6">
        
          {/* Lists of this board */}
          <div className="flex space-x-6 overflow-x-auto pb-6">
            {board.lists?.map((list) => (
              <div key={list._id} className="flex-shrink-0 w-72 bg-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  {/* <Link to={`/board/list/`}> */}
                    {/* <h3 className="font-semibold text-gray-900">{list.title}</h3> */}
                    <List key={list._id}
                     board={board}
                     list={list}
                     listId={list._id}

                    ></List>
                  {/* </Link> */}
                </div>
                {/* Preview of cards (optional): could be removed to keep only list links */}
                {/* <div className="space-y-2">
                  {(list.cards || []).slice(0, 3).map((card) => (
                    <Link key={card.id} to={`/card/${card._id}`} className="block bg-white rounded p-2 text-sm text-gray-800">
                      {card.title}
                    </Link>
                  ))}
                </div> */}
              </div>
            ))}

            {/* Create New List */}
            <div className="flex-shrink-0 w-72">
              {showCreateList ? (
                <div className="bg-gray-200 rounded-lg p-4">
                  <form onSubmit={createList}>
                    <input
                      type="text"
                      required
                      className="input mb-3"
                      placeholder="Enter list title"
                      value={newListTitle}
                      onChange={(e) => setNewListTitle(e.target.value)}
                      autoFocus
                    />
                    <div className="flex space-x-2">
                      <button type="submit" className="btn btn-primary btn-sm">
                        Add List
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCreateList(false)}
                        className="btn btn-outline btn-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <button
                  onClick={() => setShowCreateList(true)}
                  className="w-full bg-gray-200 hover:bg-gray-300 rounded-lg p-4 text-left text-gray-700 transition-colors flex items-center"
                >
                  <Plus className="h-5 w-5 mr-2" />
                  Add another list
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Board;
