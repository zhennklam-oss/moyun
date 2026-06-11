import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Book as BookIcon, 
  Trash2, 
  Edit3, 
  ChevronRight, 
  Recycle, 
  RotateCcw, 
  XCircle,
  GripVertical
} from 'lucide-react';
import { 
  DndContext, 
  closestCenter, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors,
  DragOverlay,
  useDroppable,
  defaultDropAnimationSideEffects
} from '@dnd-kit/core';
import { 
  arrayMove, 
  SortableContext, 
  sortableKeyboardCoordinates, 
  rectSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useStore } from '../store/useStore';
import { cn } from '../lib/utils';
import { Book } from '../types';

function SortableBookCard({ 
  book, 
  showTrash, 
  editingBookId, 
  editTitle, 
  setEditTitle, 
  handleRename, 
  setEditingBookId,
  restoreBook,
  permanentlyDeleteBook,
  handleDelete,
  setActiveBook
}: any) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: book.id, disabled: showTrash });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 1,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -10 }}
      className={cn(
        "group relative p-10 rounded-[2.5rem] border transition-all aspect-square flex flex-col justify-between",
        showTrash 
          ? "bg-red-50/50 border-red-100 border-dashed" 
          : "bg-white border-border shadow-sm hover:shadow-2xl hover:border-black"
      )}
    >
      <div className="flex justify-between items-start">
        <div className="flex-1 mr-4">
          {editingBookId === book.id ? (
            <input
              autoFocus
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onBlur={() => handleRename(book.id)}
              onKeyDown={(e) => e.key === 'Enter' && handleRename(book.id)}
              className="text-4xl font-serif font-bold border-b-4 border-black w-full focus:outline-none"
            />
          ) : (
            <div className="space-y-2">
               <div className="flex items-center gap-2">
                  {!showTrash && (
                    <div {...attributes} {...listeners} className="p-1 cursor-grab active:cursor-grabbing text-black/10 hover:text-black/30 transition-colors">
                      <GripVertical size={14} />
                    </div>
                  )}
                  <span className={cn(
                    "text-[8px] font-mono px-2 py-0.5 rounded-full uppercase tracking-widest border",
                    book.type === 'reading-notes' ? "bg-blue-50 text-blue-500 border-blue-200" : "bg-stone-50 text-stone-500 border-border"
                  )}>
                    {book.type === 'reading-notes' ? '读后感' : '创作'}
                  </span>
               </div>
               <h3 
                className="text-4xl font-serif font-bold leading-tight line-clamp-2 group-hover:text-ink transition-colors cursor-pointer" 
                onClick={() => !showTrash && setActiveBook(book.id)}
              >
                {book.title}
              </h3>
            </div>
          )}
        </div>
        
        <div className="flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          {showTrash ? (
            <>
              <button 
                onClick={() => restoreBook(book.id)}
                className="p-3 hover:bg-green-50 rounded-xl transition-colors text-black/20 hover:text-green-500"
                title="还原"
              >
                <RotateCcw size={18} />
              </button>
              <button 
                onClick={() => {
                  if (window.confirm('确定要永久删除这本书吗？此操作不可撤销。')) {
                    permanentlyDeleteBook(book.id);
                  }
                }}
                className="p-3 hover:bg-red-100 rounded-xl transition-colors text-black/20 hover:text-red-600"
                title="永久删除"
              >
                <XCircle size={18} />
              </button>
            </>
          ) : (
            <>
              <button 
                onClick={() => { setEditingBookId(book.id); setEditTitle(book.title); }}
                className="p-3 hover:bg-accent rounded-xl transition-colors text-black/20 hover:text-black"
              >
                <Edit3 size={18} />
              </button>
              <button 
                onClick={() => handleDelete(book.id)}
                className="p-3 hover:bg-red-50 rounded-xl transition-colors text-black/20 hover:text-red-500"
              >
                <Trash2 size={18} />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex items-end justify-between">
        <div className="space-y-1">
          <p className="text-[9px] font-mono uppercase tracking-[0.2em] text-black/20 font-black italic">
            {showTrash ? `删除于 ${new Date(book.deletedAt!).toLocaleDateString()}` : 'Content Progress'}
          </p>
          <p className="text-2xl font-mono font-black">{book.chapters.length} <span className="text-[10px] opacity-20">CHAPTERS</span></p>
        </div>
        {!showTrash && (
          <button
            onClick={() => setActiveBook(book.id)}
            className="w-16 h-16 bg-accent rounded-2xl flex items-center justify-center group-hover:bg-ink group-hover:text-white transition-all shadow-sm group-hover:shadow-xl group-hover:-rotate-12 duration-500"
          >
            <ChevronRight size={28} />
          </button>
        )}
      </div>
    </motion.div>
  );
}

function TrashZone({ activeId }: { activeId: string | null }) {
  const { setNodeRef, isOver } = useDroppable({
    id: 'trash-zone',
  });

  return (
    <div 
      ref={setNodeRef}
      className={cn(
        "px-12 py-6 rounded-full border-2 border-dashed flex items-center gap-4 transition-all",
        isOver 
          ? "bg-red-500 border-red-600 text-white scale-125 shadow-2xl shadow-red-200" 
          : "bg-red-50 border-red-200 text-red-500 shadow-xl shadow-red-100 scale-110",
        activeId && !isOver && "animate-pulse"
      )}
    >
      <Trash2 size={24} />
      <span className="font-bold uppercase tracking-widest text-xs">拖拽至此移入回收站</span>
    </div>
  );
}

export default function Dashboard() {
  const { books, trash, addBook, deleteBook, restoreBook, permanentlyDeleteBook, renameBook, setActiveBook, reorderBooks } = useStore();
  const [isCreating, setIsCreating] = useState(false);
  const [showTrash, setShowTrash] = useState(false);
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newBookType, setNewBookType] = useState<Book['type']>('creative');
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Auto delete trash older than 15 days
  useEffect(() => {
    const fifteenDays = 15 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    trash.forEach(book => {
      if (book.deletedAt && now - book.deletedAt > fifteenDays) {
        permanentlyDeleteBook(book.id);
      }
    });
  }, [trash, permanentlyDeleteBook]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newBookTitle.trim() || '未命名书籍';
    addBook(title, newBookType);
    setNewBookTitle('');
    setIsCreating(false);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('确定要将该书籍移入回收站吗？')) {
      deleteBook(id);
    }
  };

  const handleRename = (id: string) => {
    if (editTitle.trim()) {
      renameBook(id, editTitle.trim());
      setEditingBookId(null);
    }
  };

  const handleDragStart = (event: any) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    setActiveId(null);

    if (over && over.id === 'trash-zone') {
      deleteBook(active.id);
      return;
    }

    if (active.id !== over?.id) {
      const oldIndex = books.findIndex((b) => b.id === active.id);
      const newIndex = books.findIndex((b) => b.id === over.id);
      reorderBooks(arrayMove(books, oldIndex, newIndex));
    }
  };

  const activeList = showTrash ? trash : books;
  const activeBook = books.find(b => b.id === activeId);

  return (
    <div className="min-h-screen bg-paper p-8 md:p-24 selection:bg-ink selection:text-white">
      <AnimatePresence>
        {activeId && !showTrash && (
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed bottom-12 left-1/2 -translate-x-1/2 z-[100]"
          >
            <TrashZone activeId={activeId} />
          </motion.div>
        )}
      </AnimatePresence>

      <header className="max-w-6xl mx-auto mb-20 flex flex-col md:flex-row justify-between items-start md:items-end gap-8">
        <div className="space-y-4">
          <div className="h-1 w-20 bg-ink" />
          <h1 className={cn(
            "text-7xl tracking-tighter mb-4",
            showTrash ? "font-serif font-black" : "font-calligraphy"
          )}>
            {showTrash ? '回收站' : '墨韵书库'}
          </h1>
          <p className="text-ink/40 font-mono text-xs uppercase tracking-[0.5em]">
            {showTrash ? 'Items remain for 15 days' : 'Bold Narrative Collective'}
          </p>
        </div>
        <div className="flex gap-4">
          <button
            onClick={() => setShowTrash(!showTrash)}
            className={cn(
              "group flex items-center gap-4 px-8 py-4 rounded-full transition-all active:scale-95 shadow-2xl",
              showTrash ? "bg-red-500 text-white shadow-red-200" : "bg-white text-ink border border-border shadow-black/5"
            )}
          >
            <Recycle size={20} className={cn(showTrash && "rotate-180 transition-transform duration-500")} />
            <span className="font-bold tracking-widest text-xs uppercase">
              {showTrash ? '返回书库' : '回收站'}
            </span>
          </button>
          {!showTrash && (
            <button
              onClick={() => setIsCreating(true)}
              className="group flex items-center gap-4 bg-ink text-white px-8 py-4 rounded-full hover:bg-black transition-all active:scale-95 shadow-2xl shadow-black/20"
            >
              <Plus size={20} className="group-hover:rotate-90 transition-transform duration-500" />
              <span className="font-bold tracking-widest text-xs uppercase">开始新的创作</span>
            </button>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            <AnimatePresence mode="popLayout">
              {isCreating && !showTrash && (
                <motion.form
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  onSubmit={handleCreate}
                  className="bg-white p-10 rounded-[2.5rem] border-2 border-black shadow-2xl flex flex-col justify-between aspect-square"
                >
                  <div className="space-y-8">
                    <div className="space-y-4">
                      <label className="text-[10px] uppercase font-mono tracking-[0.3em] font-black text-black/20">Title of your work</label>
                      <input
                        autoFocus
                        value={newBookTitle}
                        onChange={(e) => setNewBookTitle(e.target.value)}
                        placeholder="书名..."
                        className="w-full text-4xl font-serif font-bold border-b-4 border-black pb-4 focus:outline-none placeholder:text-black/5"
                      />
                    </div>
                    
                    <div className="space-y-4">
                      <label className="text-[10px] uppercase font-mono tracking-[0.3em] font-black text-black/20">Project Type</label>
                      <div className="flex bg-stone-100 p-1 rounded-2xl">
                        <button
                          type="button"
                          onClick={() => setNewBookType('creative')}
                          className={cn(
                            "flex-1 py-3 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all",
                            newBookType === 'creative' ? "bg-white shadow-sm text-ink" : "text-black/30"
                          )}
                        >
                          创意写作
                        </button>
                        <button
                          type="button"
                          onClick={() => setNewBookType('reading-notes')}
                          className={cn(
                            "flex-1 py-3 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all",
                            newBookType === 'reading-notes' ? "bg-white shadow-sm text-ink" : "text-black/30"
                          )}
                        >
                          读后感编写
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-4 mt-8">
                    <button
                      type="button"
                      onClick={() => setIsCreating(false)}
                      className="flex-1 py-4 text-xs font-mono uppercase tracking-widest text-black/30 hover:text-black transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-2 bg-ink text-white font-bold py-4 px-8 rounded-2xl text-xs uppercase tracking-widest transition-all hover:bg-black shadow-lg"
                    >
                      Create Book
                    </button>
                  </div>
                </motion.form>
              )}

              <SortableContext items={activeList.map(b => b.id)} strategy={rectSortingStrategy}>
                {activeList.map((book) => (
                  <SortableBookCard 
                    key={book.id} 
                    book={book} 
                    showTrash={showTrash}
                    editingBookId={editingBookId}
                    editTitle={editTitle}
                    setEditTitle={setEditTitle}
                    handleRename={handleRename}
                    setEditingBookId={setEditingBookId}
                    restoreBook={restoreBook}
                    permanentlyDeleteBook={permanentlyDeleteBook}
                    handleDelete={handleDelete}
                    setActiveBook={setActiveBook}
                  />
                ))}
              </SortableContext>
            </AnimatePresence>

            {activeList.length === 0 && !isCreating && (
              <div className="col-span-full py-48 text-center border-4 border-dashed border-border rounded-[3rem] group hover:border-black/10 transition-all">
                 {showTrash ? (
                   <div className="opacity-20 flex flex-col items-center">
                      <Recycle size={64} className="mb-8" />
                      <p className="text-xl font-serif italic">回收站空空如也</p>
                   </div>
                 ) : (
                   <>
                     <BookIcon size={64} className="mx-auto mb-8 text-black/5 group-hover:text-black/10 transition-colors" />
                     <p className="text-black/30 font-serif text-xl italic">书页尚未开启，等待你的笔触</p>
                   </>
                 )}
              </div>
            )}
          </div>

          <DragOverlay>
            {activeId ? (
              <div className="w-[300px] aspect-square bg-white p-10 rounded-[2.5rem] border-2 border-black shadow-2xl opacity-90 scale-105">
                <h3 className="text-3xl font-serif font-bold line-clamp-2">{activeBook?.title}</h3>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </main>
    </div>
  );
}
