import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { temporal } from 'zundo';
import { AppState, Book, Chapter, Paragraph, Association } from '../types';

interface StoreActions {
  // Book Actions
  addBook: (title: string, type?: Book['type']) => void;
  deleteBook: (id: string, force?: boolean) => void;
  restoreBook: (id: string) => void;
  permanentlyDeleteBook: (id: string) => void;
  renameBook: (id: string, title: string) => void;
  setActiveBook: (id: string | null) => void;
  clearTrash: () => void;
  reorderBooks: (books: Book[]) => void;

  // Chapter Actions
  addChapter: (bookId: string, title: string) => void;
  deleteChapter: (bookId: string, chapterId: string) => void;
  renameChapter: (bookId: string, chapterId: string, title: string) => void;
  reorderChapters: (bookId: string, chapters: Chapter[]) => void;
  setActiveChapter: (id: string | null) => void;

  // Writing Actions
  updateParagraph: (bookId: string, chapterId: string, paragraphId: string, content: string) => void;
  addParagraph: (bookId: string, chapterId: string, index: number) => void;
  deleteParagraph: (bookId: string, chapterId: string, paragraphId: string) => void;
  setParagraphs: (bookId: string, chapterId: string, paragraphs: Paragraph[]) => void;

  // Association Actions
  addAssociation: (paragraphId: string, content: string, type: Association['type'], imageUrl?: string) => void;
  updateAssociation: (id: string, content: string) => void;
  deleteAssociation: (id: string) => void;
  setIsAddingAssociation: (isAdding: boolean) => void;

  // Settings
  updateSettings: (settings: Partial<AppState['settings']>) => void;
}

interface ExtraState {
  isAddingAssociation: boolean;
}

export const useStore = create<AppState & StoreActions & ExtraState>()(
  temporal(
    persist(
      (set) => ({
        books: [],
        trash: [],
        associations: [],
        activeBookId: null,
        activeChapterId: null,
        isAddingAssociation: false,
        settings: {
          fontSize: 18,
          fontColor: '#1a1a1a',
          lineHeight: 1.8,
          autoIndent: true,
          rightSidebarWidth: 22,
          claudeApiKey: '',
          claudeBaseUrl: 'https://api.anthropic.com',
          claudeApiType: 'anthropic' as const,
          claudeModel: 'claude-sonnet-4-6-20250514',
          claudeModels: ['claude-opus-4-7-20250219', 'claude-sonnet-4-6-20250514', 'claude-haiku-4-5-20251001'],
          claudePromptTemplates: [
            { id: '1', name: '续写', prompt: '请根据以上内容，延续文风和情节继续续写下一段，保持一致的叙事节奏。' },
            { id: '2', name: '润色', prompt: '请对以上段落进行润色，保留原意，改善语言的流畅度和文学性。' },
            { id: '3', name: '扩写', prompt: '请将以上内容进行扩写，丰富细节、场景描写和人物心理活动。' },
            { id: '4', name: '缩写', prompt: '请将以上内容精简缩写，保留核心情节，去除冗余描述。' },
            { id: '5', name: '角色分析', prompt: '请分析以上段落中出现的角色特征、动机和人物关系。' },
            { id: '6', name: '情节建议', prompt: '基于当前书籍内容，请提供3个可能的后续情节发展方向。' },
          ],
        },

        setIsAddingAssociation: (isAdding) => set({ isAddingAssociation: isAdding }),

        addBook: (title, type = 'creative') => set((state) => ({
          books: [
            ...state.books,
            {
              id: crypto.randomUUID(),
              title,
              description: '',
              type,
              chapters: [
                {
                  id: crypto.randomUUID(),
                  title: '未命名',
                  paragraphs: [{ id: crypto.randomUUID(), content: '' }],
                  createdAt: Date.now(),
                }
              ],
              createdAt: Date.now(),
              updatedAt: Date.now(),
            }
          ]
        })),

        deleteBook: (id, force = false) => set((state) => {
          if (force) {
            return {
              books: state.books.filter(b => b.id !== id),
              associations: state.associations.filter(a => a.bookId !== id),
              activeBookId: state.activeBookId === id ? null : state.activeBookId
            };
          }
          const bookToDelete = state.books.find(b => b.id === id);
          if (!bookToDelete) return state;

          return {
            books: state.books.filter(b => b.id !== id),
            trash: [...state.trash, { ...bookToDelete, deletedAt: Date.now() }],
            activeBookId: state.activeBookId === id ? null : state.activeBookId
          };
        }),

        restoreBook: (id) => set((state) => {
          const bookToRestore = state.trash.find(b => b.id === id);
          if (!bookToRestore) return state;

          const { deletedAt, ...rest } = bookToRestore;
          return {
            trash: state.trash.filter(b => b.id !== id),
            books: [...state.books, rest as Book]
          };
        }),

        permanentlyDeleteBook: (id) => set((state) => ({
          trash: state.trash.filter(b => b.id !== id),
          associations: state.associations.filter(a => a.bookId !== id)
        })),

        clearTrash: () => set({ trash: [] }),
        reorderBooks: (books) => set({ books }),

      renameBook: (id, title) => set((state) => ({
        books: state.books.map((b) => b.id === id ? { ...b, title, updatedAt: Date.now() } : b)
      })),

      setActiveBook: (id) => set({ activeBookId: id, activeChapterId: null }),

      addChapter: (bookId, title) => set((state) => ({
        books: state.books.map((b) => b.id === bookId ? {
          ...b,
          chapters: [...b.chapters, {
            id: crypto.randomUUID(),
            title,
            paragraphs: [{ id: crypto.randomUUID(), content: '' }],
            createdAt: Date.now(),
          }],
          updatedAt: Date.now()
        } : b)
      })),

      deleteChapter: (bookId, chapterId) => set((state) => ({
        books: state.books.map((b) => b.id === bookId ? {
          ...b,
          chapters: b.chapters.filter((c) => c.id !== chapterId),
          updatedAt: Date.now()
        } : b),
        associations: state.associations.filter(a => a.chapterId !== chapterId),
        activeChapterId: state.activeChapterId === chapterId ? null : state.activeChapterId
      })),

      renameChapter: (bookId, chapterId, title) => set((state) => ({
        books: state.books.map((b) => b.id === bookId ? {
          ...b,
          chapters: b.chapters.map((c) => c.id === chapterId ? { ...c, title } : c),
          updatedAt: Date.now()
        } : b)
      })),

      reorderChapters: (bookId, chapters) => set((state) => ({
        books: state.books.map((b) => b.id === bookId ? { ...b, chapters, updatedAt: Date.now() } : b)
      })),

      setActiveChapter: (id) => set({ activeChapterId: id }),

      updateParagraph: (bookId, chapterId, paragraphId, content) => set((state) => {
        const book = state.books.find(b => b.id === bookId);
        if (!book) return state;
        
        const newBooks = state.books.map((b) => b.id === bookId ? {
          ...b,
          chapters: b.chapters.map((c) => c.id === chapterId ? {
            ...c,
            paragraphs: c.paragraphs.map((p) => p.id === paragraphId ? { ...p, content } : p)
          } : c),
          updatedAt: Date.now()
        } : b);

        return { books: newBooks };
      }),

      addParagraph: (bookId, chapterId, index) => set((state) => ({
        books: state.books.map((b) => b.id === bookId ? {
          ...b,
          chapters: b.chapters.map((c) => c.id === chapterId ? {
            ...c,
            paragraphs: [
              ...c.paragraphs.slice(0, index + 1),
              { id: crypto.randomUUID(), content: '' },
              ...c.paragraphs.slice(index + 1)
            ]
          } : c),
          updatedAt: Date.now()
        } : b)
      })),

      deleteParagraph: (bookId, chapterId, paragraphId) => set((state) => ({
        books: state.books.map((b) => b.id === bookId ? {
          ...b,
          chapters: b.chapters.map((c) => c.id === chapterId ? {
            ...c,
            paragraphs: c.paragraphs.length > 1 
              ? c.paragraphs.filter((p) => p.id !== paragraphId)
              : c.paragraphs
          } : c),
          updatedAt: Date.now()
        } : b),
        associations: state.associations.filter(a => a.paragraphId !== paragraphId)
      })),

      setParagraphs: (bookId, chapterId, paragraphs) => set((state) => ({
        books: state.books.map((b) => b.id === bookId ? {
          ...b,
          chapters: b.chapters.map((c) => c.id === chapterId ? { ...c, paragraphs } : c),
          updatedAt: Date.now()
        } : b)
      })),

      addAssociation: (paragraphId, content, type, imageUrl) => set((state) => {
        const bookId = state.activeBookId;
        const chapterId = state.activeChapterId;
        if (!bookId || !chapterId) return state;

        const labels = {
          'foreshadowing': '伏笔',
          'hidden': '隐藏',
          'chapter-link': '关联章节',
          'character': '角色',
          'image': '图片',
          'other': '其他'
        };

        const newAssoc: Association = {
          id: crypto.randomUUID(),
          bookId,
          chapterId,
          paragraphId,
          content,
          type,
          label: labels[type],
          createdAt: Date.now(),
          ...(imageUrl && { imageUrl })
        };

        return {
          associations: [...state.associations, newAssoc]
        };
      }),

      updateAssociation: (id, content) => set((state) => ({
        associations: state.associations.map(a => a.id === id ? { ...a, content } : a)
      })),

      deleteAssociation: (id) => set((state) => ({
        associations: state.associations.filter(a => a.id !== id)
      })),

      updateSettings: (newSettings) => set((state) => ({
        settings: { ...state.settings, ...newSettings }
      })),
    }),
    {
      name: 'moyun-storage',
      merge: (persisted: any, current: any) => {
        const merged = { ...current, ...persisted };
        merged.settings = { ...current.settings, ...(persisted as any)?.settings };
        return merged;
      },
    }
  )
 )
);
