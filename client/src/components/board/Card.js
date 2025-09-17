import React, { useState,useEffect } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus, X } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useParams } from 'react-router-dom';

const Card = ({  onCardCreated }) => {
  const [showCreateCard, setShowCreateCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState('');
  const [creating, setCreating] = useState(false);
  const [cards, setCards] = useState([]);
  const {listId,list }= useParams();
  // dnd-kit sortable hook for list-level drag
  const {
    attributes,   // props to spread on the element for DnD
    listeners,    // drag event listeners
    setNodeRef,   // ref to attach to the element
    transform,    // position transform while dragging
    transition ,
      // smooth animation
      isDragging
      
  } = useSortable({
    id: listId,
    data: { type: 'list' }
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  };

  useEffect(() => {
    const fetchCards = async () => {
      try {
        const res = await axios.get(`/api/lists/${listId}/cards`);
        setCards(res.data);
      } catch (err) {
        console.error("Failed to fetch cards", err);
        toast.error("Failed to fetch cards");
      }
    };
    fetchCards();
  }, [listId]);

  // ✅ Create new card in DB
  const handleCreateCard = async (e) => {
    e.preventDefault();
    const title = newCardTitle.trim();
    if (!title) return;

    try {
      setCreating(true);
      const response = await axios.post('/api/cards', {
        title,
        listId: listId // ✅ save card with listId
      });
      setCards([...cards, response.data]); 
      const createdCard = response.data;

      setNewCardTitle('');
      setShowCreateCard(false);
      toast.success('Card created');

      if (typeof onCardCreated === 'function') {
        onCardCreated(createdCard);
      }
    } catch (error) {
      console.error('Card creation failed:', error);
      toast.error('Failed to create card');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div
      ref={setNodeRef}  // this is how we use the use sortable function  in the react app  
      // it should be in  the root ele 

      style={style}
      {...attributes}
      {...listeners}
      className="bg-gray-200 rounded-lg p-3 w-72"
    >

      


      {/* ✅ Show all existing cards */}
      {/* ✅ Show existing cards */}
      <div className="space-y-2 mb-2">
        {cards.length > 0 ? (
          cards.map((card) => (
            <div
              key={card._id}
              className="bg-white rounded-md p-2 shadow-sm"
            >
              {card.title}
            </div>
          ))
        ) : (
          <p className="text-sm text-gray-500 italic">No cards yet</p>
        )}
      </div>

      {/* ✅ Add card form */}
        {showCreateCard ?(

        <form
          onSubmit={handleCreateCard}
          className="bg-white rounded-md p-2 space-y-2 shadow-sm"
        >
          <input
            type="text"
            className="w-full border rounded-md p-2 text-sm"
            placeholder="Enter card title"
            value={newCardTitle}
            onChange={(e) => setNewCardTitle(e.target.value)}
            autoFocus
          />
          <div className="flex items-center space-x-2">
            <button
              type="submit"
              disabled={creating}
              className="bg-blue-600 text-white px-3 py-1 rounded-md text-sm"
            >
              {creating ? 'Adding...' : 'Add card'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCreateCard(false);
                setNewCardTitle('');
              }}
              className="text-gray-600 text-sm flex items-center"
            >
              <X className="h-4 w-4 mr-1"  />
              Cancel
            </button>
          </div>
        </form>

             ) :(

          <button
          onClick={() => setShowCreateCard(true)}
          className="w-full bg-gray-300 hover:bg-gray-400 rounded-md p-2 text-left text-gray-700 transition-colors flex items-center justify-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add a card
        </button>
        )
        }


        
  
      
    </div>
  );
};

export default Card;
