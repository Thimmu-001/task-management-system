import React, { useState } from 'react';
import {
  useSortable,
  SortableContext,
  verticalListSortingStrategy
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Card from './Card';
import { MoreHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

const List = ({ list, boardId, boardMembers, onCardCreated }) => {
  const [creating, setCreating] = useState(false);
  const [showCreateCard, setShowCreateCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState("");

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({
    id: list?._id,   // ✅ safe navigation to avoid runtime error
    data: { type: 'list' }
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  };

  const handleCreateCard = async (e) => {
    e.preventDefault();
    const title = newCardTitle.trim();
    if (!title) return;

    try {
      setCreating(true);
      const response = await axios.post('/api/cards', {
        title,
        listId: list._id
      });

      const createdCard = response.data;
      setNewCardTitle('');
      setShowCreateCard(false);
      toast.success('Card created');

      if (typeof onCardCreated === 'function') {
        onCardCreated(createdCard);
      }
    } catch (error) {
      toast.error('Failed to create card');
      console.error('Create card error:', error);
    } finally {
      setCreating(false);
    }
  };

  if (!list) return null; // ✅ prevent crash if list is undefined

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="flex-shrink-0 w-72 bg-gray-200 rounded-lg p-4"
    >
      {/* List header */}
      <div className="flex items-center justify-between mb-4">
        <Link to={`/board/list/${list._id}`} state={{ list }}>
          <h3 className="font-semibold text-gray-900">{list.title}</h3>
         
        </Link>
        <button className="text-gray-500 hover:text-gray-700 p-1">
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>

      {/* Cards inside list
      <SortableContext
        items={(list.cards || []).map((card) => card._id)}
        strategy={verticalListSortingStrategy}
      >
        {(list.cards || []).map((card) => (
          <Card key={card._id} card={card} boardId={boardId} boardMembers={boardMembers} />
          
        ))}
      </SortableContext> */}
    </div>
  );
};

export default List;
