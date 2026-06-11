import React, { useState, useRef, useEffect } from 'react';
import Anthropic from '@anthropic-ai/sdk';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';
import { Send, Square, Settings, Trash2, BookOpen, Plus, X, RefreshCw, Check, Loader2, Pencil, RotateCcw } from 'lucide-react';
import { PromptTemplate } from '../../types';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function ClaudePanel() {
  const { books, activeBookId, settings, updateSettings } = useStore();
  const book = books.find(b => b.id === activeBookId);

  const claudeModels = settings.claudeModels || [];
  const promptTemplates: PromptTemplate[] = settings.claudePromptTemplates || [];

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [showSettings, setShowSettings] = useState(!settings.claudeApiKey);
  const [injectBook, setInjectBook] = useState(true);
  const [streamingContent, setStreamingContent] = useState('');

  const [settingsTab, setSettingsTab] = useState<'connection' | 'templates'>('connection');
  const [newModelName, setNewModelName] = useState('');
  const [fetchingModels, setFetchingModels] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [checkStatus, setCheckStatus] = useState<'idle' | 'checking' | 'success' | 'error'>('idle');

  // Template editing state
  const [editingTemplate, setEditingTemplate] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [templatePrompt, setTemplatePrompt] = useState('');
  const [addingTemplate, setAddingTemplate] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingContent]);

  // --- Model fetching ---
  const handleFetchModels = async () => {
    if (!settings.claudeApiKey) { setFetchError('请先填入 API Key'); return; }
    setFetchingModels(true);
    setFetchError('');
    try {
      const baseUrl = (settings.claudeBaseUrl || 'https://api.anthropic.com').replace(/\/$/, '');
      const res = await fetch(`${baseUrl}/v1/models`, {
        headers: {
          'Authorization': `Bearer ${settings.claudeApiKey}`,
          'x-api-key': settings.claudeApiKey,
          'anthropic-version': '2023-06-01',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data = await res.json();
      let modelIds: string[] = [];
      if (data.data && Array.isArray(data.data)) modelIds = data.data.map((m: any) => m.id).filter(Boolean);
      else if (data.models && Array.isArray(data.models)) modelIds = data.models.map((m: any) => m.id).filter(Boolean);
      else if (Array.isArray(data)) modelIds = data.map((m: any) => m.id || m).filter(Boolean);
      if (modelIds.length === 0) throw new Error('未获取到模型，请检查 API 地址是否正确');
      updateSettings({ claudeModels: modelIds });
      if (!settings.claudeModel || !modelIds.includes(settings.claudeModel)) updateSettings({ claudeModel: modelIds[0] });
    } catch (err: any) {
      setFetchError(err.message || '获取模型失败');
    } finally {
      setFetchingModels(false);
    }
  };

  const handleCheckConnection = async () => {
    if (!settings.claudeApiKey || !settings.claudeModel) return;
    setCheckStatus('checking');
    try {
      if (settings.claudeApiType === 'openai') {
        const baseUrl = (settings.claudeBaseUrl || 'https://api.openai.com').replace(/\/$/, '');
        const res = await fetch(`${baseUrl}/v1/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${settings.claudeApiKey}` },
          body: JSON.stringify({ model: settings.claudeModel, max_tokens: 10, messages: [{ role: 'user', content: 'hi' }] }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
      } else {
        const anthropic = new Anthropic({ apiKey: settings.claudeApiKey, baseURL: settings.claudeBaseUrl || undefined, dangerouslyAllowBrowser: true });
        await anthropic.messages.create({ model: settings.claudeModel, max_tokens: 10, messages: [{ role: 'user', content: 'hi' }] });
      }
      setCheckStatus('success');
      setTimeout(() => setCheckStatus('idle'), 3000);
    } catch {
      setCheckStatus('error');
      setTimeout(() => setCheckStatus('idle'), 3000);
    }
  };

  const handleAddModel = () => {
    const name = newModelName.trim();
    if (name && !claudeModels.includes(name)) {
      updateSettings({ claudeModels: [...claudeModels, name] });
      if (!settings.claudeModel) updateSettings({ claudeModel: name });
    }
    setNewModelName('');
  };

  const handleRemoveModel = (model: string) => {
    const updated = claudeModels.filter(m => m !== model);
    updateSettings({ claudeModels: updated });
    if (settings.claudeModel === model) updateSettings({ claudeModel: updated[0] || '' });
  };

  // --- Template management ---
  const handleSaveTemplate = () => {
    if (!templateName.trim() || !templatePrompt.trim()) return;
    if (editingTemplate) {
      const updated = promptTemplates.map(t => t.id === editingTemplate ? { ...t, name: templateName.trim(), prompt: templatePrompt.trim() } : t);
      updateSettings({ claudePromptTemplates: updated });
    } else {
      const newT: PromptTemplate = { id: crypto.randomUUID(), name: templateName.trim(), prompt: templatePrompt.trim() };
      updateSettings({ claudePromptTemplates: [...promptTemplates, newT] });
    }
    setEditingTemplate(null);
    setAddingTemplate(false);
    setTemplateName('');
    setTemplatePrompt('');
  };

  const handleDeleteTemplate = (id: string) => {
    updateSettings({ claudePromptTemplates: promptTemplates.filter(t => t.id !== id) });
  };

  const startEditTemplate = (t: PromptTemplate) => {
    setEditingTemplate(t.id);
    setTemplateName(t.name);
    setTemplatePrompt(t.prompt);
    setAddingTemplate(true);
  };

  // --- Book context ---
  const getBookContext = (): string => {
    if (!book || !injectBook) return '';
    let text = `《${book.title}》\n\n`;
    for (const chapter of book.chapters) {
      text += `## ${chapter.title}\n`;
      for (const p of chapter.paragraphs) { if (p.content.trim()) text += p.content + '\n'; }
      text += '\n';
    }
    if (text.length > 60000) text = text.slice(0, 60000) + '\n\n[内容过长，已截断至约6万字]';
    return text;
  };

  const getBookCharCount = (): number => {
    if (!book) return 0;
    return book.chapters.reduce((acc, ch) => acc + ch.paragraphs.reduce((a, p) => a + p.content.length, 0), 0);
  };

  // --- Send / Stream ---
  const sendWithHistory = async (history: Message[], userContent: string) => {
    const userMsg: Message = { id: crypto.randomUUID(), role: 'user', content: userContent };
    const newMessages = [...history, userMsg];
    setMessages(newMessages);
    setInput('');
    setIsStreaming(true);
    setStreamingContent('');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const bookContext = getBookContext();
      const systemPrompt = bookContext
        ? `你是一位专业的中文小说创作助手。以下是用户正在创作的书籍内容，请基于此提供帮助：\n\n${bookContext}`
        : '你是一位专业的中文小说创作助手，帮助用户进行创作、润色、提供灵感和建议。';

      let accumulated = '';

      if (settings.claudeApiType === 'openai') {
        // OpenAI compatible streaming
        const baseUrl = (settings.claudeBaseUrl || 'https://api.openai.com').replace(/\/$/, '');
        const openaiMessages = [
          { role: 'system' as const, content: systemPrompt },
          ...newMessages.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
        ];
        const res = await fetch(`${baseUrl}/v1/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${settings.claudeApiKey}` },
          body: JSON.stringify({ model: settings.claudeModel, max_tokens: 4096, messages: openaiMessages, stream: true }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
        const reader = res.body?.getReader();
        if (!reader) throw new Error('No response body');
        const decoder = new TextDecoder();
        let buffer = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed === 'data: [DONE]') continue;
            if (trimmed.startsWith('data: ')) {
              try {
                const json = JSON.parse(trimmed.slice(6));
                const delta = json.choices?.[0]?.delta?.content;
                if (delta) { accumulated += delta; setStreamingContent(accumulated); }
              } catch {}
            }
          }
        }
      } else {
        // Anthropic SDK streaming
        const anthropic = new Anthropic({ apiKey: settings.claudeApiKey, baseURL: settings.claudeBaseUrl || undefined, dangerouslyAllowBrowser: true });
        const stream = anthropic.messages.stream({
          model: settings.claudeModel,
          max_tokens: 4096,
          system: systemPrompt,
          messages: newMessages.map(m => ({ role: m.role, content: m.content })),
        }, { signal: controller.signal });
        stream.on('text', (text) => { accumulated += text; setStreamingContent(accumulated); });
        await stream.finalMessage();
      }

      setMessages(prev => [...prev, { id: crypto.randomUUID(), role: 'assistant', content: accumulated }]);
      setStreamingContent('');
    } catch (err: any) {
      if (err.name === 'AbortError' || err.message?.includes('abort')) {
        if (streamingContent) {
          setMessages(prev => [...prev, { id: crypto.randomUUID(), role: 'assistant', content: streamingContent + '\n\n[已中止]' }]);
          setStreamingContent('');
        }
      } else {
        setMessages(prev => [...prev, { id: crypto.randomUUID(), role: 'assistant', content: `[错误] ${err.message || '请求失败'}` }]);
        setStreamingContent('');
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    if (!settings.claudeApiKey) { setShowSettings(true); return; }
    sendWithHistory(messages, trimmed);
  };

  const handleStop = () => { if (abortRef.current) abortRef.current.abort(); };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleClear = () => { setMessages([]); setStreamingContent(''); };

  // --- Message operations ---
  const handleEditMessage = (msgId: string) => {
    const idx = messages.findIndex(m => m.id === msgId);
    if (idx < 0) return;
    setInput(messages[idx].content);
    setMessages(prev => prev.slice(0, idx));
    inputRef.current?.focus();
  };

  const handleRegenerate = (msgId: string) => {
    const idx = messages.findIndex(m => m.id === msgId);
    if (idx < 1) return;
    const userMsg = messages[idx - 1];
    const history = messages.slice(0, idx - 1);
    setMessages(history);
    sendWithHistory(history, userMsg.content);
  };

  // --- Template click ---
  const handleTemplateClick = (t: PromptTemplate) => {
    if (input.trim()) {
      setInput(prev => prev + '\n' + t.prompt);
    } else {
      setInput(t.prompt);
    }
    inputRef.current?.focus();
  };

  const isConfigured = settings.claudeApiKey && settings.claudeModel;

  return (
    <div className="flex flex-col h-full relative">
      {/* Settings Modal - centered overlay */}
      {showSettings && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/30" onClick={() => { if (isConfigured) setShowSettings(false); }} />
          <div className="relative w-[70%] h-[70%] max-w-[700px] max-h-[600px] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-border">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h3 className="text-base font-bold font-serif">AI 助手设置</h3>
              <button onClick={() => { if (isConfigured) setShowSettings(false); }} className="p-1.5 hover:bg-accent rounded-lg transition-colors text-black/40 hover:text-black">
                <X size={18} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-border px-6">
              {(['connection', 'templates'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setSettingsTab(tab)}
                  className={cn(
                    "px-5 py-3 text-xs font-bold transition-all border-b-2 -mb-[1px]",
                    settingsTab === tab ? "text-ink border-ink" : "text-black/30 border-transparent hover:text-black/50"
                  )}
                >
                  {tab === 'connection' ? '连接 & 模型' : '模板'}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {settingsTab === 'connection' && (
                <div className="space-y-5">
                  {/* API Type */}
                  <div>
                    <label className="text-xs font-bold text-black/60 block mb-1.5">API 类型</label>
                    <div className="flex gap-2">
                      <button
                        onClick={() => updateSettings({ claudeApiType: 'anthropic' })}
                        className={cn("flex-1 py-2.5 text-xs rounded-xl border transition-all font-bold",
                          (settings.claudeApiType || 'anthropic') === 'anthropic' ? "bg-ink text-white border-ink" : "bg-paper border-border hover:border-ink/20 text-black/60"
                        )}
                      >
                        Anthropic
                      </button>
                      <button
                        onClick={() => updateSettings({ claudeApiType: 'openai' })}
                        className={cn("flex-1 py-2.5 text-xs rounded-xl border transition-all font-bold",
                          settings.claudeApiType === 'openai' ? "bg-ink text-white border-ink" : "bg-paper border-border hover:border-ink/20 text-black/60"
                        )}
                      >
                        OpenAI 兼容
                      </button>
                    </div>
                    <p className="text-[10px] text-black/30 mt-1.5">
                      {settings.claudeApiType === 'openai' ? 'DeepSeek、OpenRouter、Moonshot 等使用 OpenAI 兼容格式' : 'Anthropic 原生 API 或兼容中转'}
                    </p>
                  </div>
                  {/* API Key */}
                  <div>
                    <label className="text-xs font-bold text-black/60 block mb-1.5">API Key</label>
                    <input
                      type="password"
                      value={settings.claudeApiKey || ''}
                      onChange={(e) => updateSettings({ claudeApiKey: e.target.value })}
                      placeholder="sk-ant-..."
                      className="w-full px-4 py-2.5 text-sm bg-paper border border-border rounded-xl outline-none focus:border-ink/30 transition-colors"
                    />
                  </div>
                  {/* Base URL */}
                  <div>
                    <label className="text-xs font-bold text-black/60 block mb-1.5">API 地址</label>
                    <input
                      type="text"
                      value={settings.claudeBaseUrl || ''}
                      onChange={(e) => updateSettings({ claudeBaseUrl: e.target.value })}
                      placeholder="https://api.anthropic.com"
                      className="w-full px-4 py-2.5 text-sm bg-paper border border-border rounded-xl outline-none focus:border-ink/30 transition-colors"
                    />
                  </div>
                  {/* Fetch models */}
                  <div className="flex gap-2">
                    <button
                      onClick={handleFetchModels}
                      disabled={!settings.claudeApiKey || fetchingModels}
                      className="px-4 py-2 text-xs bg-paper border border-border rounded-xl hover:bg-accent/50 hover:border-ink/20 transition-all disabled:opacity-30 flex items-center gap-2"
                    >
                      {fetchingModels ? <><Loader2 size={14} className="animate-spin" /> 获取中...</> : <><RefreshCw size={14} /> 获取模型列表</>}
                    </button>
                    <button
                      onClick={handleCheckConnection}
                      disabled={!isConfigured || checkStatus === 'checking'}
                      className="px-4 py-2 text-xs border border-border rounded-xl hover:bg-accent/50 transition-all disabled:opacity-30 flex items-center gap-2"
                    >
                      {checkStatus === 'checking' && <><Loader2 size={14} className="animate-spin" /> 测试中...</>}
                      {checkStatus === 'success' && <><Check size={14} className="text-green-500" /> 成功</>}
                      {checkStatus === 'error' && <><X size={14} className="text-red-500" /> 失败</>}
                      {checkStatus === 'idle' && '测试连接'}
                    </button>
                  </div>
                  {fetchError && <p className="text-xs text-red-500">{fetchError}</p>}
                  {/* Model selection */}
                  <div>
                    <label className="text-xs font-bold text-black/60 block mb-1.5">模型选择</label>
                    <div className="flex gap-1.5 mb-3">
                      <input
                        type="text"
                        value={newModelName}
                        onChange={(e) => setNewModelName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddModel())}
                        placeholder="手动输入模型名..."
                        className="flex-1 px-4 py-2 text-xs bg-paper border border-border rounded-xl outline-none focus:border-ink/30"
                      />
                      <button onClick={handleAddModel} disabled={!newModelName.trim()} className="px-3 py-2 bg-ink text-white rounded-xl hover:bg-ink/80 transition-colors disabled:opacity-30">
                        <Plus size={14} />
                      </button>
                    </div>
                    <div className="space-y-1.5 max-h-44 overflow-y-auto">
                      {claudeModels.length === 0 ? (
                        <p className="text-xs text-black/30 py-4 text-center">点击「获取模型列表」或手动添加</p>
                      ) : claudeModels.map((model) => (
                        <div
                          key={model}
                          onClick={() => updateSettings({ claudeModel: model })}
                          className={cn(
                            "flex items-center justify-between px-4 py-2.5 rounded-xl cursor-pointer text-xs transition-all",
                            settings.claudeModel === model ? "bg-ink text-white" : "bg-paper border border-border hover:border-ink/20"
                          )}
                        >
                          <span className="truncate">{model}</span>
                          <div className="flex items-center gap-1 shrink-0 ml-2">
                            {settings.claudeModel === model && <Check size={12} />}
                            <button onClick={(e) => { e.stopPropagation(); handleRemoveModel(model); }} className={cn("p-0.5 rounded transition-colors", settings.claudeModel === model ? "hover:bg-white/20" : "hover:bg-red-50 text-black/30 hover:text-red-500")}>
                              <X size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {settingsTab === 'templates' && (
                <div className="space-y-3">
                  {promptTemplates.map(t => (
                    <div key={t.id} className="bg-paper rounded-xl p-4 border border-border">
                      {editingTemplate === t.id && addingTemplate ? (
                        <div className="space-y-2">
                          <input value={templateName} onChange={e => setTemplateName(e.target.value)} placeholder="模板名称" className="w-full px-3 py-2 text-xs bg-white border border-border rounded-lg outline-none" />
                          <textarea value={templatePrompt} onChange={e => setTemplatePrompt(e.target.value)} placeholder="Prompt 内容" rows={3} className="w-full px-3 py-2 text-xs bg-white border border-border rounded-lg outline-none resize-none" />
                          <div className="flex gap-2">
                            <button onClick={() => { setEditingTemplate(null); setAddingTemplate(false); }} className="flex-1 py-2 text-xs text-black/40 hover:text-black">取消</button>
                            <button onClick={handleSaveTemplate} className="flex-1 py-2 text-xs bg-ink text-white rounded-lg">保存</button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-ink">{t.name}</p>
                            <p className="text-xs text-black/40 mt-1 line-clamp-2">{t.prompt}</p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button onClick={() => startEditTemplate(t)} className="p-1.5 hover:bg-accent rounded-lg text-black/30 hover:text-black transition-colors">
                              <Pencil size={13} />
                            </button>
                            <button onClick={() => handleDeleteTemplate(t.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-black/30 hover:text-red-500 transition-colors">
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                  {addingTemplate && !editingTemplate ? (
                    <div className="bg-paper rounded-xl p-4 border border-border space-y-2">
                      <input value={templateName} onChange={e => setTemplateName(e.target.value)} placeholder="模板名称" className="w-full px-3 py-2 text-xs bg-white border border-border rounded-lg outline-none" />
                      <textarea value={templatePrompt} onChange={e => setTemplatePrompt(e.target.value)} placeholder="Prompt 内容" rows={3} className="w-full px-3 py-2 text-xs bg-white border border-border rounded-lg outline-none resize-none" />
                      <div className="flex gap-2">
                        <button onClick={() => { setAddingTemplate(false); setTemplateName(''); setTemplatePrompt(''); }} className="flex-1 py-2 text-xs text-black/40 hover:text-black">取消</button>
                        <button onClick={handleSaveTemplate} disabled={!templateName.trim() || !templatePrompt.trim()} className="flex-1 py-2 text-xs bg-ink text-white rounded-lg disabled:opacity-30">保存</button>
                      </div>
                    </div>
                  ) : !addingTemplate && (
                    <button onClick={() => { setAddingTemplate(true); setEditingTemplate(null); setTemplateName(''); setTemplatePrompt(''); }} className="w-full py-3 border border-dashed border-border rounded-xl text-xs text-black/40 hover:text-black hover:border-ink/20 transition-all flex items-center justify-center gap-2">
                      <Plus size={14} /> 新增模板
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-border">
              <button
                onClick={() => setShowSettings(false)}
                disabled={!isConfigured}
                className="w-full py-3 text-sm bg-ink text-white rounded-xl hover:bg-ink/80 transition-colors disabled:opacity-30 font-bold"
              >
                完成
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chat View - always visible */}
      <>
        {/* Book context & model bar */}
        {book && injectBook && (
            <div className="px-4 py-1.5 border-b border-border bg-accent/20 flex items-center gap-2 text-[11px] text-black/40">
              <BookOpen size={11} />
              <span>已注入《{book.title}》（{getBookCharCount()}字）</span>
            </div>
          )}
          <div className="px-4 py-1.5 border-b border-border bg-white flex items-center">
            <span className="text-[10px] font-mono text-black/30 truncate">{settings.claudeModel}</span>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && !streamingContent && (
              <div className="text-center text-black/20 text-sm mt-12 font-serif">
                <p>AI 创作助手</p>
                <p className="text-[11px] mt-2 font-mono">输入问题或点击模板开始对话</p>
              </div>
            )}
            {messages.map((msg) => (
              <div key={msg.id} className={cn("flex group/msg", msg.role === 'user' ? "justify-end" : "justify-start")}>
                <div className="relative max-w-[85%]">
                  <div className={cn(
                    "px-3 py-2 rounded-xl text-sm whitespace-pre-wrap break-words",
                    msg.role === 'user' ? "bg-ink text-white rounded-br-sm" : "bg-accent text-ink rounded-bl-sm"
                  )}>
                    {msg.content}
                  </div>
                  {/* Hover actions */}
                  <div className={cn(
                    "absolute top-0 opacity-0 group-hover/msg:opacity-100 transition-opacity flex gap-0.5",
                    msg.role === 'user' ? "-left-8" : "-right-8"
                  )}>
                    {msg.role === 'user' ? (
                      <button onClick={() => handleEditMessage(msg.id)} className="p-1 rounded bg-white border border-border shadow-sm text-black/40 hover:text-ink" title="编辑">
                        <Pencil size={11} />
                      </button>
                    ) : (
                      <button onClick={() => handleRegenerate(msg.id)} disabled={isStreaming} className="p-1 rounded bg-white border border-border shadow-sm text-black/40 hover:text-ink disabled:opacity-30" title="重新生成">
                        <RotateCcw size={11} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {streamingContent && (
              <div className="flex justify-start">
                <div className="max-w-[85%] px-3 py-2 rounded-xl rounded-bl-sm bg-accent text-ink text-sm whitespace-pre-wrap break-words">
                  {streamingContent}
                  <span className="inline-block w-1.5 h-4 bg-ink/40 ml-0.5 animate-pulse" />
                </div>
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="p-3 border-t border-border bg-white space-y-2">
            {/* Template tags */}
            {promptTemplates.length > 0 && (
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {promptTemplates.map(t => (
                  <button
                    key={t.id}
                    onClick={() => handleTemplateClick(t)}
                    className="px-2.5 py-1 text-[11px] bg-accent border border-border rounded-full whitespace-nowrap hover:border-ink/20 hover:bg-accent/80 transition-all text-black/60 hover:text-black shrink-0"
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            )}
            {/* Controls */}
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-[11px] text-black/40 cursor-pointer select-none">
                <input type="checkbox" checked={injectBook} onChange={(e) => setInjectBook(e.target.checked)} className="w-3 h-3 rounded" />
                注入书籍
              </label>
              <div className="ml-auto flex items-center gap-1">
                <button onClick={() => setShowSettings(true)} className="p-1.5 text-black/30 hover:text-black hover:bg-accent rounded-lg transition-all" title="设置">
                  <Settings size={14} />
                </button>
                <button onClick={handleClear} className="p-1.5 text-black/30 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all" title="清空对话">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
            {/* Input */}
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="输入消息... (Enter 发送)"
                rows={2}
                className="flex-1 px-3 py-2 text-sm bg-accent/50 border border-border rounded-xl outline-none focus:border-ink/30 resize-none"
              />
              {isStreaming ? (
                <button onClick={handleStop} className="p-2.5 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors shrink-0" title="停止">
                  <Square size={16} />
                </button>
              ) : (
                <button onClick={handleSend} disabled={!input.trim()} className="p-2.5 bg-ink text-white rounded-xl hover:bg-ink/80 transition-colors disabled:opacity-30 shrink-0" title="发送">
                  <Send size={16} />
                </button>
              )}
            </div>
          </div>
        </>
    </div>
  );
}
