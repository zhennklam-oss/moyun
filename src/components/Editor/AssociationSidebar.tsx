import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Target, Hash, User, Link as LinkIcon, Plus, X, MessageSquareQuote, Search, Bookmark, Image as ImageIcon, Bot } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';
import { Association } from '../../types';
import ClaudePanel from './ClaudePanel';

interface AssociationSidebarProps {
  activeParagraphId: string | null;
}

export default function AssociationSidebar({ activeParagraphId }: AssociationSidebarProps) {
  const { associations, addAssociation, deleteAssociation, activeBookId, activeChapterId, setActiveChapter, isAddingAssociation, setIsAddingAssociation } = useStore();
  const [activeTab, setActiveTab] = useState<'info' | 'all' | 'ai'>('info');
  const [newContent, setNewContent] = useState('');
  const [newType, setNewType] = useState<Association['type']>('foreshadowing');
  const [newImageUrl, setNewImageUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredAssociations = associations.filter(a => 
    activeTab === 'info' ? a.paragraphId === activeParagraphId : a.bookId === activeBookId
  );

  const handleAdd = () => {
    if (activeParagraphId) {
      if (newType === 'image' && newImageUrl) {
        // 添加图片关联
        addAssociation(activeParagraphId, newContent.trim() || '图片参考', newType, newImageUrl);
        setNewImageUrl('');
      } else if (newContent.trim()) {
        // 添加文本关联
        addAssociation(activeParagraphId, newContent.trim(), newType);
      }
      setNewContent('');
      setIsAddingAssociation(false);
    }
  };

  // 处理图片上传
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // 检查文件类型
    if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
      alert('只支持 PNG 和 JPG 格式的图片');
      return;
    }
    
    // 检查文件大小（限制为5MB）
    if (file.size > 5 * 1024 * 1024) {
      alert('图片大小不能超过 5MB');
      return;
    }
    
    // 转换为base64
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setNewImageUrl(base64);
    };
    reader.readAsDataURL(file);
  };

  const jumpToPara = (assoc: Association) => {
    if (assoc.chapterId !== activeChapterId) {
      setActiveChapter(assoc.chapterId);
    }
    // Small delay to allow chapter to load if needed
    setTimeout(() => {
      const el = document.getElementById(`para-${assoc.paragraphId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('bg-accent/40');
        setTimeout(() => el.classList.remove('bg-accent/40'), 2000);
      }
    }, 100);
  };

  return (
    <div className="flex flex-col h-full bg-sidebar">
      <header className="p-6 border-b border-border bg-white">
        <div className="flex gap-6">
          <button 
            onClick={() => setActiveTab('info')}
            className={cn(
              "text-[10px] font-mono uppercase tracking-[0.2em] font-bold pb-2 transition-all border-b-2",
              activeTab === 'info' ? "text-black border-black" : "text-black/20 border-transparent hover:text-black/40"
            )}
          >
            当前段落
          </button>
          <button
            onClick={() => setActiveTab('all')}
            className={cn(
              "text-[10px] font-mono uppercase tracking-[0.2em] font-bold pb-2 transition-all border-b-2",
              activeTab === 'all' ? "text-black border-black" : "text-black/20 border-transparent hover:text-black/40"
            )}
          >
            全部线索
          </button>
          <button
            onClick={() => setActiveTab('ai')}
            className={cn(
              "text-[10px] font-mono uppercase tracking-[0.2em] font-bold pb-2 transition-all border-b-2 flex items-center gap-1",
              activeTab === 'ai' ? "text-black border-black" : "text-black/20 border-transparent hover:text-black/40"
            )}
          >
            <Bot size={12} />
            AI
          </button>
        </div>
      </header>

      {activeTab === 'ai' ? (
        <ClaudePanel />
      ) : (
        <>
          <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-4">
        <AnimatePresence mode="popLayout">
          {isAddingAssociation && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-white p-4 rounded-xl border border-black/10 shadow-lg overflow-hidden"
            >
              <select 
                value={newType} 
                onChange={(e) => {
                  setNewType(e.target.value as any);
                  if (e.target.value !== 'image') {
                    setNewImageUrl('');
                  }
                }}
                className="w-full text-[10px] font-mono mb-2 bg-accent/50 p-1 rounded outline-none"
              >
                <option value="foreshadowing">伏笔</option>
                <option value="hidden">隐藏情节</option>
                <option value="chapter-link">关联章节</option>
                <option value="character">角色</option>
                <option value="image">图片参考</option>
                <option value="other">其他</option>
              </select>
              
              {newType === 'image' ? (
                <div className="space-y-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-8 border-2 border-dashed border-black/20 rounded-lg flex flex-col items-center justify-center gap-2 hover:border-black/40 transition-colors"
                  >
                    <ImageIcon size={24} className="text-black/30" />
                    <span className="text-xs text-black/40">点击上传图片 (PNG/JPG)</span>
                  </button>
                  {newImageUrl && (
                    <div className="relative">
                      <img src={newImageUrl} alt="预览" className="w-full rounded-lg" />
                      <button
                        onClick={() => setNewImageUrl('')}
                        className="absolute top-2 right-2 p-1 bg-white rounded-full shadow-sm hover:bg-red-50"
                      >
                        <X size={12} className="text-red-500" />
                      </button>
                    </div>
                  )}
                  <input
                    type="text"
                    placeholder="图片描述（可选）"
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    className="w-full text-xs font-serif p-2 bg-stone-50 border border-black/5 rounded outline-none"
                  />
                </div>
              ) : (
                <textarea
                  autoFocus
                  placeholder="在此记录你的创意..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full text-xs font-serif h-24 p-2 bg-stone-50 border border-black/5 rounded outline-none resize-none mb-3"
                />
              )}
              
              <div className="flex gap-2 mt-3">
                <button onClick={() => setIsAddingAssociation(false)} className="flex-1 py-1.5 text-[10px] font-mono text-black/30 hover:text-black">取消</button>
                <button 
                  onClick={handleAdd} 
                  disabled={newType === 'image' ? !newImageUrl : !newContent.trim()}
                  className="flex-2 py-1.5 text-[10px] font-mono bg-ink text-white rounded disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  确认添加
                </button>
              </div>
            </motion.div>
          )}

          {filteredAssociations.length > 0 ? (
            filteredAssociations.map((assoc) => (
              <motion.div
                key={assoc.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white p-5 rounded-2xl border border-border shadow-sm hover:shadow-xl hover:border-black/10 transition-all relative group cursor-pointer"
                onClick={() => jumpToPara(assoc)}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      "w-2 h-2 rounded-full",
                      assoc.type === 'foreshadowing' ? "bg-orange-400" :
                      assoc.type === 'chapter-link' ? "bg-blue-400" :
                      assoc.type === 'hidden' ? "bg-purple-400" :
                      assoc.type === 'image' ? "bg-green-400" : "bg-black/30"
                    )} />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-black/30">{assoc.label}</span>
                  </div>
                  <button 
                    onClick={(e) => { e.stopPropagation(); deleteAssociation(assoc.id); }}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-50 rounded-full transition-all"
                  >
                    <X size={12} className="text-red-400" />
                  </button>
                </div>
                
                {assoc.type === 'image' && assoc.imageUrl ? (
                  <div className="space-y-2">
                    <img src={assoc.imageUrl} alt={assoc.content} className="w-full rounded-lg" />
                    {assoc.content && assoc.content !== '图片参考' && (
                      <p className="text-xs font-serif leading-[1.6] text-black/80 tracking-wide">
                        {assoc.content}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs font-serif leading-[1.6] text-black/80 tracking-wide">
                     {assoc.content}
                  </p>
                )}
                
                {activeTab === 'all' && (
                   <div className="mt-3 flex items-center gap-1 text-[9px] font-mono text-black/20 uppercase tracking-tighter">
                      <Search size={8} /> 点击跳转
                   </div>
                )}
              </motion.div>
            ))
          ) : !isAddingAssociation && (
            <div className="py-20 flex flex-col items-center justify-center opacity-10">
               <MessageSquareQuote size={40} className="mb-4" />
               <p className="text-[10px] font-mono tracking-[0.3em] uppercase">No Data</p>
            </div>
          )}
        </AnimatePresence>
      </div>

      <footer className="p-6 bg-white border-t border-border">
        <button
          onClick={() => setIsAddingAssociation(true)}
          disabled={!activeParagraphId || isAddingAssociation}
          className="w-full py-4 bg-white border border-border rounded-2xl flex items-center justify-center gap-3 text-xs font-bold uppercase tracking-widest hover:bg-accent/30 hover:border-black/20 transition-all text-black/60 shadow-sm disabled:opacity-20 disabled:cursor-not-allowed group"
        >
          <Plus size={16} className="group-hover:rotate-90 transition-transform" />
          <span>添加关联标记</span>
        </button>
      </footer>
        </>
      )}
    </div>
  );
}
