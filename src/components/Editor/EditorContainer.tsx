import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, Settings, Share2, Download, GripVertical } from 'lucide-react';
import { useStore } from '../../store/useStore';
import ChapterSidebar from './ChapterSidebar';
import WritingArea from './WritingArea';
import AssociationSidebar from './AssociationSidebar';
import Toolbar from './Toolbar';
import { cn } from '../../lib/utils';

export default function EditorContainer() {
  const { books, activeBookId, setActiveBook, settings, updateSettings } = useStore();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(true);
  const [activeParaId, setActiveParaId] = useState<string | null>(null);
  const [isResizing, setIsResizing] = useState(false);

  const book = books.find(b => b.id === activeBookId);

  const [lineCoords, setLineCoords] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);

  useEffect(() => {
    if (activeParaId && isRightSidebarOpen) {
      const paraEl = document.getElementById(`para-${activeParaId}`);
      if (paraEl) {
        const rect = paraEl.getBoundingClientRect();
        setLineCoords({
          x1: rect.right,
          y1: rect.top + rect.height / 2,
          x2: window.innerWidth * (1 - (isRightSidebarOpen ? settings.rightSidebarWidth / 100 : 0)), 
          y2: 240 
        });
      }
    } else {
      setLineCoords(null);
    }
  }, [activeParaId, isRightSidebarOpen, settings.rightSidebarWidth]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;
      const newWidth = ((window.innerWidth - e.clientX) / window.innerWidth) * 100;
      if (newWidth > 15 && newWidth < 45) {
        updateSettings({ rightSidebarWidth: newWidth });
      }
    };
    const handleMouseUp = () => setIsResizing(false);

    if (isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, updateSettings]);

  if (!book) return null;

  return (
    <div className={cn(
      "h-screen flex flex-col bg-paper overflow-hidden select-none text-ink",
      isResizing && "cursor-col-resize"
    )}>
      <header className="h-16 border-b border-border bg-white flex items-center justify-between px-6 z-50 shadow-sm">
        <div className="flex items-center gap-6">
          <button 
            onClick={() => setActiveBook(null)}
            className="p-2.5 hover:bg-black/5 rounded-xl transition-all active:scale-95"
            title="回到书库"
          >
            <ChevronLeft size={20} />
          </button>
          <div className="h-6 w-[1px] bg-border mx-2" />
          <div className="flex flex-col">
            <h2 className="font-serif font-black text-xl tracking-tight leading-none mb-1">《{book.title}》</h2>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-black/20">墨韵书库</span>
              <span className="text-[10px] bg-accent px-1.5 py-0.5 rounded text-black/40 font-mono italic">
                {book.type === 'reading-notes' ? 'READING NOTES' : 'CREATIVE'}
              </span>
            </div>
          </div>
        </div>

        <Toolbar />
      </header>

      {/* Main Container */}
      <main className="flex-1 flex overflow-hidden relative">
        {/* Left Chapter Directory */}
        <motion.aside
          initial={false}
          animate={{ width: isSidebarOpen ? '18%' : '0%' }}
          className="bg-sidebar border-r border-border flex flex-col relative z-30"
        >
          <div className={cn("flex-1 overflow-hidden", !isSidebarOpen && "hidden")}>
            <ChapterSidebar />
          </div>
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-12 bg-white border border-border rounded-full flex items-center justify-center shadow-lg z-40 hover:bg-accent transition-all"
          >
            {isSidebarOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
          </button>
        </motion.aside>

        {/* Center Writing Area */}
        <section className="flex-1 overflow-y-auto bg-paper custom-scrollbar">
          <WritingArea onParagraphFocus={setActiveParaId} />
        </section>

        {/* Right Association Sidebar */}
        <motion.aside 
          initial={false}
          animate={{ width: isRightSidebarOpen ? `${settings.rightSidebarWidth}%` : '0%' }}
          className="bg-sidebar border-l border-border flex flex-col relative z-20 shadow-[-10px_0_30px_rgba(0,0,0,0.01)]"
        >
          {/* Resize Handle */}
          <div 
            onMouseDown={() => setIsResizing(true)}
            className={cn(
              "absolute -left-1 top-0 w-2 h-full cursor-col-resize z-50 flex items-center justify-center group/handle",
              isResizing && "bg-ink/5"
            )}
          >
            <div className={cn(
              "w-[1px] h-32 bg-border group-hover/handle:bg-ink/20 transition-colors relative flex items-center justify-center",
              isResizing && "bg-ink/40"
            )}>
              <div className="absolute bg-white border border-border rounded-full p-0.5 text-black/20 group-hover/handle:text-black/40 transition-colors shadow-sm">
                <GripVertical size={10} />
              </div>
            </div>
          </div>

          <div className={cn("flex-1 overflow-hidden", !isRightSidebarOpen && "hidden")}>
             <AssociationSidebar activeParagraphId={activeParaId} />
          </div>
          <button
            onClick={() => setIsRightSidebarOpen(!isRightSidebarOpen)}
            className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-12 bg-white border border-border rounded-full flex items-center justify-center shadow-lg z-40 hover:bg-accent transition-all"
          >
            {isRightSidebarOpen ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        </motion.aside>
      </main>


      {/* SVG Connection Layer */}
      <svg className="connection-overlay">
        <AnimatePresence>
          {lineCoords && (
            <motion.path
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              exit={{ opacity: 0 }}
              d={`M ${lineCoords.x1} ${lineCoords.y1} C ${(lineCoords.x1 + lineCoords.x2) / 2} ${lineCoords.y1}, ${(lineCoords.x1 + lineCoords.x2) / 2} ${lineCoords.y2}, ${lineCoords.x2} ${lineCoords.y2}`}
              fill="none"
              stroke="rgba(0,0,0,0.08)"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
          )}
        </AnimatePresence>
      </svg>
    </div>
  );
}
