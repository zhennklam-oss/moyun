import React, { useRef, useEffect, useState } from 'react';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';
import { Plus as PlusIcon, Trash2, Link as LinkIcon } from 'lucide-react';

interface WritingAreaProps {
  onParagraphFocus: (id: string | null) => void;
}

function ParagraphItem({ 
  p, 
  index, 
  onFocus, 
  onBlur, 
  onKeyDown, 
  onPaste,
  autoIndent, 
  lineHeight,
  fontSize,
  fontColor,
  onAdd,
  onDelete,
  onAssociate
}: any) {
  const ref = useRef<HTMLDivElement>(null);

  // Sync from props only if not focused to avoid cursor reset
  useEffect(() => {
    if (ref.current && document.activeElement !== ref.current) {
      const lines = p.content.split('\n');
      if (lines.length <= 1) {
        ref.current.innerText = p.content;
      } else {
        // Multiple lines: render each as a div to preserve text-indent on all
        ref.current.innerHTML = lines.map(line => `<div>${line || '<br>'}</div>`).join('');
      }
    }
  }, [p.content]);

  return (
    <div className="relative group/para">
      <div
        ref={ref}
        id={`para-${p.id}`}
        contentEditable
        suppressContentEditableWarning
        onFocus={() => onFocus(p.id)}
        onBlur={(e) => {
          onBlur(p.id, e.currentTarget.innerText);
        }}
        onKeyDown={(e) => onKeyDown(e, index, p.id)}
        onPaste={(e) => onPaste(e, index)}
        className={cn(
          "dashed-paragraph p-4 rounded-lg outline-none min-h-[1.5em] font-serif leading-relaxed transition-all"
        )}
        style={{ lineHeight, fontSize: `${fontSize}px`, color: fontColor, textIndent: autoIndent ? '2em' : undefined }}
      >
      </div>

      <div className="absolute -top-3 -right-2 opacity-0 group-hover/para:opacity-100 transition-opacity flex gap-1 z-10">
        <button 
          onClick={onAssociate}
          className="p-1.5 bg-white border border-border rounded-lg shadow-sm text-black/40 hover:text-blue-500 hover:border-blue-200 transition-all"
          title="添加关联"
        >
          <LinkIcon size={12} />
        </button>
        <button 
          onClick={onAdd}
          className="p-1.5 bg-white border border-border rounded-lg shadow-sm text-black/40 hover:text-green-500 hover:border-green-200 transition-all"
          title="向下增加一段"
        >
          <PlusIcon size={12} />
        </button>
        <button 
          onClick={onDelete}
          className="p-1.5 bg-white border border-border rounded-lg shadow-sm text-black/40 hover:text-red-500 hover:border-red-200 transition-all"
          title="删除此段"
        >
          <Trash2 size={12} />
        </button>
      </div>
    </div>
  );
}

export default function WritingArea({ onParagraphFocus }: WritingAreaProps) {
  const { books, activeBookId, activeChapterId, updateParagraph, addParagraph, deleteParagraph, setParagraphs, renameChapter, settings, setIsAddingAssociation } = useStore();
  const book = books.find(b => b.id === activeBookId);
  const chapter = book?.chapters.find(c => c.id === activeChapterId);
  const containerRef = useRef<HTMLDivElement>(null);

  if (!chapter) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-black/10 font-serif italic bg-paper">
        <div className="w-16 h-[1px] bg-black/10 mb-6" />
        <p className="tracking-widest uppercase text-[10px] font-mono">请在左侧选择章节</p>
      </div>
    );
  }

  const handlePaste = (e: React.ClipboardEvent, index: number) => {
    const text = e.clipboardData.getData('text');
    if (!text) return;

    // Split by newlines and filter out empty strings
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l !== '');
    
    if (lines.length > 1) {
      e.preventDefault();
      
      const newParagraphs = [...chapter.paragraphs];
      // Create new items for the lines
      const itemsToAdd = lines.map(content => ({
        id: crypto.randomUUID(),
        content
      }));

      // If the current paragraph is empty, replace it, otherwise add after it
      if (chapter.paragraphs[index].content.trim() === '') {
        newParagraphs.splice(index, 1, ...itemsToAdd);
      } else {
        newParagraphs.splice(index + 1, 0, ...itemsToAdd);
      }

      setParagraphs(activeBookId!, activeChapterId!, newParagraphs);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number, pId: string) => {
    // Shift + Enter: 新建方框并跳转
    if (e.key === 'Enter' && e.shiftKey) {
      e.preventDefault();
      addParagraph(activeBookId!, activeChapterId!, index);
      
      // 延迟聚焦到新创建的段落
      setTimeout(() => {
        // 重新获取最新的段落列表
        const allParas = document.querySelectorAll('[contenteditable="true"]');
        // 新段落会在 index + 2 的位置（因为标题也是contenteditable）
        const targetIndex = index + 2; // +1 是因为标题，+1 是新段落
        if (allParas[targetIndex]) {
          (allParas[targetIndex] as HTMLElement).focus();
        }
      }, 100);
    }
    
    // 普通 Enter：由浏览器处理，只换行
    
    if (e.key === 'Backspace' && (e.target as HTMLDivElement).innerText === '' && chapter.paragraphs.length > 1) {
      e.preventDefault();
      deleteParagraph(activeBookId!, activeChapterId!, pId);
    }
  };

  const handleParaBlur = (pId: string, content: string) => {
    updateParagraph(activeBookId!, activeChapterId!, pId, content);
  };

  return (
    <div 
      ref={containerRef}
      className="max-w-3xl mx-auto py-32 px-12 min-h-full bg-white shadow-[0_0_50px_rgba(0,0,0,0.02)]"
    >
      <header className="mb-20 text-center group/title relative">
        <h1 
          contentEditable
          suppressContentEditableWarning
          onBlur={(e) => renameChapter(activeBookId!, activeChapterId!, e.currentTarget.innerText)}
          onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
          className="text-4xl font-serif font-bold mb-6 tracking-tight outline-none focus:border-b-2 border-black/10"
        >
          {chapter.title}
        </h1>
        <div className="h-[3px] w-16 bg-ink mx-auto" />
      </header>

      <div className="space-y-6">
        {chapter.paragraphs.map((p, index) => (
          <ParagraphItem
            key={p.id}
            p={p}
            index={index}
            onFocus={onParagraphFocus}
            onBlur={handleParaBlur}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            autoIndent={settings.autoIndent}
            lineHeight={settings.lineHeight}
            fontSize={settings.fontSize}
            fontColor={settings.fontColor}
            onAdd={() => addParagraph(activeBookId!, activeChapterId!, index)}
            onDelete={(e: React.MouseEvent) => {
              e.stopPropagation();
              if (window.confirm('确定要删除这段内容吗？')) {
                deleteParagraph(activeBookId!, activeChapterId!, p.id);
              }
            }}
            onAssociate={(e: React.MouseEvent) => {
              e.stopPropagation();
              onParagraphFocus(p.id);
              setIsAddingAssociation(true);
            }}
          />
        ))}
      </div>

      <div 
        onClick={() => addParagraph(activeBookId!, activeChapterId!, chapter.paragraphs.length - 1)}
        className="mt-16 h-16 border-2 border-dashed border-border rounded-2xl flex items-center justify-center text-black/20 hover:text-black/40 hover:border-black/20 hover:bg-accent/30 transition-all cursor-pointer group"
      >
        <PlusIcon size={24} className="group-hover:rotate-90 transition-transform duration-300" />
      </div>
      
      <footer className="mt-32 pt-8 border-t border-border flex justify-between items-center text-[10px] font-mono text-black/20 uppercase tracking-widest">
         <span>Word Count: {chapter.paragraphs.reduce((acc, p) => acc + p.content.length, 0)}</span>
         <span className="font-calligraphy text-sm normal-case tracking-normal">墨韵书库</span>
      </footer>
    </div>
  );
}
