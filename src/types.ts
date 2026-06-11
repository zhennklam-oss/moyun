/**
 * Core types for MoYun Novel Assistant
 */

export interface Association {
  id: string;
  bookId: string;
  chapterId: string;
  paragraphId: string;
  content: string;
  type: 'foreshadowing' | 'hidden' | 'chapter-link' | 'character' | 'other' | 'image';
  label: string;
  createdAt: number;
  imageUrl?: string; // 支持图片URL（base64或文件路径）
}

export interface Paragraph {
  id: string;
  content: string;
  // associations: string[]; // Remove this from Paragraph to simplify, use global search
}

export interface Chapter {
  id: string;
  title: string;
  paragraphs: Paragraph[];
  createdAt: number;
}

export interface Book {
  id: string;
  title: string;
  description: string;
  type: 'creative' | 'reading-notes';
  chapters: Chapter[];
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

export interface PromptTemplate {
  id: string;
  name: string;
  prompt: string;
}

export interface AppState {
  books: Book[];
  trash: Book[];
  associations: Association[];
  activeBookId: string | null;
  activeChapterId: string | null;
  isAddingAssociation: boolean;
  settings: {
    fontSize: number;
    fontColor: string;
    lineHeight: number;
    autoIndent: boolean;
    rightSidebarWidth: number;
    claudeApiKey: string;
    claudeBaseUrl: string;
    claudeApiType: 'anthropic' | 'openai';
    claudeModel: string;
    claudeModels: string[];
    claudePromptTemplates: PromptTemplate[];
  };
}
