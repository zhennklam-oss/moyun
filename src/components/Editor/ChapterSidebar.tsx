import React, { useState } from 'react';
import { useStore } from '../../store/useStore';
import { 
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus, GripVertical, Trash2, Edit2, Check, X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface SortableItemProps {
  id: string;
  title: string;
  isActive: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onRename: (newTitle: string) => void;
  key?: React.Key;
}

function SortableChapterItem({ id, title, isActive, onSelect, onDelete, onRename }: SortableItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const [isEditing, setIsEditing] = useState(false);
  const [tempTitle, setTempTitle] = useState(title);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 100 : 'auto',
  };

  const handleRename = () => {
    if (tempTitle.trim()) {
      onRename(tempTitle.trim());
      setIsEditing(false);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group h-14 flex items-center gap-3 px-4 rounded-xl transition-all mb-2 cursor-pointer border-l-4",
        isActive 
          ? "bg-accent border-ink shadow-sm text-ink font-bold" 
          : "hover:bg-accent/50 border-transparent text-ink/40",
        isDragging && "opacity-50"
      )}
      onClick={onSelect}
    >
      <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing p-1 opacity-20 group-hover:opacity-60 transition-opacity">
        <GripVertical size={14} />
      </div>

      <div className="flex-1 truncate font-serif text-sm">
        {isEditing ? (
          <input
            autoFocus
            value={tempTitle}
            onChange={(e) => setTempTitle(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => e.key === 'Enter' && handleRename()}
            onClick={(e) => e.stopPropagation()}
            className="bg-transparent border-b border-ink/30 text-ink outline-none w-full"
          />
        ) : (
          <span>{title}</span>
        )}
      </div>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        {!isEditing && (
          <>
            <button 
              onClick={(e) => { e.stopPropagation(); setIsEditing(true); }}
              className="p-1.5 hover:bg-black/5 rounded-lg text-ink/40 hover:text-ink"
            >
              <Edit2 size={14} />
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              className="p-1.5 hover:bg-red-50 rounded-lg text-ink/40 hover:text-red-500"
            >
              <Trash2 size={14} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function ChapterSidebar() {
  const { books, activeBookId, activeChapterId, setActiveChapter, addChapter, deleteChapter, renameChapter, reorderChapters } = useStore();
  const book = books.find(b => b.id === activeBookId);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  if (!book) return null;

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = book.chapters.findIndex((c) => c.id === active.id);
      const newIndex = book.chapters.findIndex((c) => c.id === over.id);
      reorderChapters(book.id, arrayMove(book.chapters, oldIndex, newIndex));
    }
  };

  return (
    <div className="p-6 flex flex-col h-full overflow-hidden bg-sidebar">
      <div className="flex items-center justify-between mb-8 px-2">
        <h3 className="text-[10px] font-mono uppercase tracking-[0.4em] text-black/30 font-black">章节目录</h3>
        <button 
          onClick={() => addChapter(book.id, '未命名')}
          className="w-8 h-8 flex items-center justify-center hover:bg-black/5 rounded-full transition-all text-ink/60 hover:text-ink"
        >
          <Plus size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 -mr-2">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={book.chapters.map(c => c.id)} strategy={verticalListSortingStrategy}>
            {book.chapters.map((chapter) => (
              <SortableChapterItem
                key={chapter.id}
                id={chapter.id}
                title={chapter.title}
                isActive={activeChapterId === chapter.id}
                onSelect={() => setActiveChapter(chapter.id)}
                onDelete={() => deleteChapter(book.id, chapter.id)}
                onRename={(newTitle) => renameChapter(book.id, chapter.id, newTitle)}
              />
            ))}
          </SortableContext>
        </DndContext>
      </div>
      
      <div className="mt-8 pt-8 border-t border-border">
         <div className="flex justify-between items-center text-[9px] font-mono text-black/30 font-bold uppercase tracking-widest px-2">
            <span>Progress</span>
            <span>{book.chapters.length} Units</span>
         </div>
      </div>
    </div>
  );
}
