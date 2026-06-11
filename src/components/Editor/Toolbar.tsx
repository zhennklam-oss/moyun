import React from 'react';
import {
  Type,
  Palette,
  AlignCenter,
  AlignLeft,
  Indent,
  Minus,
  Plus,
  CaseUpper,
  Highlighter,
  Undo2,
  Redo2,
  CheckSquare,
  Copy
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';
import { useEffect } from 'react';

export default function Toolbar() {
  const { settings, updateSettings } = useStore();
  const { undo, redo, clear } = useStore.temporal.getState();

  const isInContentEditable = () => {
    const active = document.activeElement;
    return active instanceof HTMLElement && active.isContentEditable;
  };

  const handleUndo = () => {
    if (isInContentEditable()) {
      document.execCommand('undo');
    } else {
      undo();
    }
  };

  const handleRedo = () => {
    if (isInContentEditable()) {
      document.execCommand('redo');
    } else {
      redo();
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        handleRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  const colors = [
    { name: '墨黑', value: '#1a1a1a' },
    { name: '黛绿', value: '#2d3e40' },
    { name: '檀色', value: '#8b4513' },
    { name: '绀青', value: '#002e5a' },
  ];

  return (
    <div className="flex items-center gap-2 bg-stone-100 rounded-full px-4 py-1.5">
      {/* History */}
      <div className="flex items-center gap-1 border-r border-black/5 pr-2 mr-2">
        <button
          onClick={handleUndo}
          className="p-1 hover:bg-black/5 rounded transition-colors text-black/40 hover:text-black"
          title="上一步 (Ctrl+Z)"
        >
          <Undo2 size={16} />
        </button>
        <button
          onClick={handleRedo}
          className="p-1 hover:bg-black/5 rounded transition-colors text-black/40 hover:text-black"
          title="下一步 (Ctrl+Y)"
        >
          <Redo2 size={16} />
        </button>
      </div>

      {/* Font Size */}
      <div className="flex items-center gap-1.5 border-r border-black/5 pr-2 mr-2">
        <button 
          onClick={() => updateSettings({ fontSize: Math.max(12, settings.fontSize - 1) })}
          className="p-1 hover:bg-black/5 rounded transition-colors"
        >
          <Minus size={14} />
        </button>
        <div className="flex items-center gap-1 min-w-[32px] justify-center">
          <Type size={12} className="text-black/30" />
          <span className="text-xs font-mono font-medium">{settings.fontSize}</span>
        </div>
        <button 
          onClick={() => updateSettings({ fontSize: Math.min(32, settings.fontSize + 1) })}
          className="p-1 hover:bg-black/5 rounded transition-colors"
        >
          <Plus size={14} />
        </button>
      </div>

      {/* Font Color */}
      <div className="flex items-center gap-1.5 border-r border-black/5 pr-2 mr-2">
        {colors.map((c) => (
          <button
            key={c.value}
            onClick={() => {
              const selection = window.getSelection();
              if (selection && selection.rangeCount > 0 && !selection.isCollapsed) {
                // 有选中文字，使用execCommand改变选中文字颜色
                document.execCommand('foreColor', false, c.value);
              } else {
                // 没有选中文字，更新默认颜色设置
                updateSettings({ fontColor: c.value });
              }
            }}
            className={cn(
              "w-4 h-4 rounded-full transition-all border border-black/10",
              settings.fontColor === c.value ? "scale-125 border-black/40" : "hover:scale-110"
            )}
            style={{ backgroundColor: c.value }}
            title={c.name}
          />
        ))}
      </div>

      {/* Formatting */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => updateSettings({ autoIndent: !settings.autoIndent })}
          className={cn(
            "p-1.5 rounded transition-colors flex items-center gap-1",
            settings.autoIndent ? "bg-white shadow-sm text-black" : "text-black/30 hover:bg-black/5"
          )}
          title="自动首行缩进"
        >
          <Indent size={14} />
          <span className="text-[10px] font-bold">缩进</span>
        </button>

        <button
          className={cn(
            "p-1.5 rounded transition-colors text-black/30 hover:bg-black/5"
          )}
          title="章节自动格式化"
        >
          <CaseUpper size={14} />
        </button>

        <button
          onClick={() => {
            document.execCommand('backColor', false, '#ffff00');
          }}
          className={cn(
            "p-1.5 rounded transition-colors text-black/30 hover:bg-black/5 hover:text-black"
          )}
          title="高亮对比"
        >
          <Highlighter size={14} />
        </button>
      </div>

      {/* Select All & Copy */}
      <div className="flex items-center gap-1 border-l border-black/5 pl-2 ml-2">
        <button
          onClick={() => {
            const container = document.querySelector('.max-w-3xl');
            if (!container) return;
            const range = document.createRange();
            const selection = window.getSelection();
            if (!selection) return;
            range.selectNodeContents(container);
            selection.removeAllRanges();
            selection.addRange(range);
          }}
          className="p-1.5 rounded transition-colors text-black/30 hover:bg-black/5 hover:text-black"
          title="全选"
        >
          <CheckSquare size={14} />
        </button>
        <button
          onClick={async () => {
            const container = document.querySelector('.max-w-3xl');
            if (!container) return;
            const paragraphs = container.querySelectorAll('[contenteditable="true"]');
            let htmlContent = '';
            let textContent = '';
            paragraphs.forEach((p, index) => {
              const el = p as HTMLElement;
              htmlContent += el.innerHTML;
              textContent += el.innerText;
              if (index < paragraphs.length - 1) {
                htmlContent += '\n';
                textContent += '\n';
              }
            });
            try {
              await navigator.clipboard.write([
                new ClipboardItem({
                  'text/html': new Blob([htmlContent], { type: 'text/html' }),
                  'text/plain': new Blob([textContent], { type: 'text/plain' })
                })
              ]);
              const toast = document.createElement('div');
              toast.textContent = '已复制所有内容';
              toast.style.cssText = 'position:fixed;top:20px;left:50%;transform:translateX(-50%);background:#2D2926;color:white;padding:12px 24px;border-radius:8px;font-size:14px;z-index:9999;animation:fadeIn 0.3s ease';
              document.body.appendChild(toast);
              setTimeout(() => {
                toast.style.animation = 'fadeOut 0.3s ease';
                setTimeout(() => toast.remove(), 300);
              }, 2000);
            } catch (err) {
              console.error('复制失败:', err);
            }
          }}
          className="p-1.5 rounded transition-colors text-black/30 hover:bg-black/5 hover:text-black"
          title="复制"
        >
          <Copy size={14} />
        </button>
      </div>
    </div>
  );
}
