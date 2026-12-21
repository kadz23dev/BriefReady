import { create } from 'zustand';
import { analysisApi, extractApiError } from '../services/api';
import type {
  Analysis,
  ChecklistItem,
  ClientQuestion,
  ProjectBrief,
  ProjectType,
  RequirementCategory,
  RequirementStatus,
} from '../types/analysis';

export const BAKERY_SAMPLE_REQUEST =
  'I need a 5-page website for my bakery: Home, Menu, About, Contact and Gallery. People should be able to order cakes online. I will send the photos next week. Please make it simple and modern, and finish before 26 January.';

export const MAX_REQUEST_CHARS = 6000;

const STORAGE_DRAFT_KEY = 'briefready_draft_request';
const STORAGE_TYPE_KEY = 'briefready_project_type';
const STORAGE_LAST_ID_KEY = 'briefready_last_analysis_id';

function readStorage(key: string, fallback: string): string {
  try {
    return sessionStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

interface ToastState {
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface AnalysisState {
  draftRequest: string;
  projectType: ProjectType;
  analysis: Analysis | null;
  isAnalyzing: boolean;
  isSaving: boolean;
  error: string | null;
  toast: ToastState | null;
  highlightedQuote: string | null;

  setDraftRequest: (text: string) => void;
  setProjectType: (type: ProjectType) => void;
  insertBakerySample: () => void;
  clearDraft: () => void;
  clearError: () => void;
  showToast: (message: string, tone?: ToastState['tone']) => void;
  clearToast: () => void;
  setHighlightedQuote: (quote: string | null) => void;

  analyzeRequest: () => Promise<Analysis | null>;
  loadAnalysis: (id?: string) => Promise<Analysis | null>;
  saveBrief: (brief: Partial<ProjectBrief>) => Promise<void>;
  resetBrief: () => Promise<void>;
  addRequirement: (payload: {
    status: RequirementStatus;
    title: string;
    description?: string;
    category?: RequirementCategory;
    quote?: string;
    reason?: string;
    suggestedQuestion?: string;
  }) => Promise<void>;
  updateRequirement: (
    requirementId: string,
    updates: {
      title?: string;
      description?: string;
      category?: RequirementCategory;
      quote?: string;
      reason?: string;
      whyItMatters?: string;
      suggestedQuestion?: string;
      status?: RequirementStatus;
    }
  ) => Promise<void>;
  deleteRequirement: (requirementId: string) => Promise<void>;
  addChecklistItem: (title: string, description: string, status: 'CONFIRMED' | 'PENDING') => Promise<void>;
  updateChecklistItem: (
    itemId: string,
    updates: Partial<Pick<ChecklistItem, 'title' | 'description' | 'status' | 'completed'>>
  ) => Promise<void>;
  deleteChecklistItem: (itemId: string) => Promise<void>;
  updateQuestion: (
    questionId: string,
    updates: Partial<Pick<ClientQuestion, 'text' | 'priority' | 'reason' | 'answered' | 'answer'>>
  ) => Promise<void>;
  deleteQuestion: (questionId: string) => Promise<void>;
}

export const useAnalysisStore = create<AnalysisState>((set, get) => ({
  draftRequest: readStorage(STORAGE_DRAFT_KEY, ''),
  projectType: (readStorage(STORAGE_TYPE_KEY, 'website') as ProjectType) || 'website',
  analysis: null,
  isAnalyzing: false,
  isSaving: false,
  error: null,
  toast: null,
  highlightedQuote: null,

  setDraftRequest: (text) => {
    const clipped = text.slice(0, MAX_REQUEST_CHARS);
    writeStorage(STORAGE_DRAFT_KEY, clipped);
    set({ draftRequest: clipped, error: null });
  },

  setProjectType: (projectType) => {
    writeStorage(STORAGE_TYPE_KEY, projectType);
    set({ projectType });
  },

  insertBakerySample: () => {
    writeStorage(STORAGE_DRAFT_KEY, BAKERY_SAMPLE_REQUEST);
    writeStorage(STORAGE_TYPE_KEY, 'website');
    set({ draftRequest: BAKERY_SAMPLE_REQUEST, projectType: 'website', error: null });
  },

  clearDraft: () => {
    writeStorage(STORAGE_DRAFT_KEY, '');
    set({ draftRequest: '', error: null });
  },

  clearError: () => set({ error: null }),

  showToast: (message, tone = 'info') => {
    set({ toast: { message, tone } });
  },

  clearToast: () => set({ toast: null }),

  setHighlightedQuote: (quote) => set({ highlightedQuote: quote }),

  analyzeRequest: async () => {
    const { draftRequest, projectType, isAnalyzing } = get();
    if (isAnalyzing) return null;

    const trimmed = draftRequest.trim();
    if (!trimmed) {
      set({ error: 'Please paste a client message before analyzing.' });
      return null;
    }
    if (trimmed.length > MAX_REQUEST_CHARS) {
      set({ error: `Request exceeds the ${MAX_REQUEST_CHARS.toLocaleString()} character limit.` });
      return null;
    }

    set({ isAnalyzing: true, error: null });
    try {
      const result = await analysisApi.create(trimmed, projectType);
      writeStorage(STORAGE_LAST_ID_KEY, result.id);
      set({ analysis: result, isAnalyzing: false, highlightedQuote: null });
      return result;
    } catch (err) {
      const msg = extractApiError(err);
      set({ error: msg, isAnalyzing: false });
      return null;
    }
  },

  loadAnalysis: async (id) => {
    const targetId = id || readStorage(STORAGE_LAST_ID_KEY, '');
    if (!targetId) return null;
    set({ isSaving: true, error: null });
    try {
      const result = await analysisApi.getById(targetId);
      writeStorage(STORAGE_LAST_ID_KEY, result.id);
      set({
        analysis: result,
        draftRequest: result.originalRequest,
        projectType: result.projectType,
        isSaving: false,
      });
      return result;
    } catch (err) {
      set({ error: extractApiError(err), isSaving: false });
      return null;
    }
  },

  saveBrief: async (brief) => {
    const analysis = get().analysis;
    if (!analysis) return;
    set({ isSaving: true, error: null });
    try {
      const updated = await analysisApi.update(analysis.id, { brief });
      set({ analysis: updated, isSaving: false, toast: { message: 'Brief saved.', tone: 'success' } });
    } catch (err) {
      const msg = extractApiError(err);
      set({ error: msg, isSaving: false, toast: { message: msg, tone: 'error' } });
    }
  },

  resetBrief: async () => {
    const analysis = get().analysis;
    if (!analysis) return;
    set({ isSaving: true, error: null });
    try {
      const updated = await analysisApi.update(analysis.id, { resetBrief: true });
      set({ analysis: updated, isSaving: false, toast: { message: 'Brief reset to compiled requirements.', tone: 'success' } });
    } catch (err) {
      const msg = extractApiError(err);
      set({ error: msg, isSaving: false, toast: { message: msg, tone: 'error' } });
    }
  },

  addRequirement: async (payload) => {
    const analysis = get().analysis;
    if (!analysis) return;
    set({ isSaving: true, error: null });
    try {
      const updated = await analysisApi.update(analysis.id, { addRequirement: payload });
      set({ analysis: updated, isSaving: false, toast: { message: 'Requirement added.', tone: 'success' } });
    } catch (err) {
      const msg = extractApiError(err);
      set({ error: msg, isSaving: false, toast: { message: msg, tone: 'error' } });
    }
  },

  updateRequirement: async (requirementId, updates) => {
    const analysis = get().analysis;
    if (!analysis) return;
    set({ isSaving: true, error: null });
    try {
      const updated = await analysisApi.updateRequirement(analysis.id, requirementId, updates);
      set({ analysis: updated, isSaving: false, toast: { message: 'Requirement updated.', tone: 'success' } });
    } catch (err) {
      const msg = extractApiError(err);
      set({ error: msg, isSaving: false, toast: { message: msg, tone: 'error' } });
    }
  },

  deleteRequirement: async (requirementId) => {
    const analysis = get().analysis;
    if (!analysis) return;
    set({ isSaving: true, error: null });
    try {
      const updated = await analysisApi.deleteRequirement(analysis.id, requirementId);
      set({ analysis: updated, isSaving: false, toast: { message: 'Requirement deleted.', tone: 'success' } });
    } catch (err) {
      const msg = extractApiError(err);
      set({ error: msg, isSaving: false, toast: { message: msg, tone: 'error' } });
    }
  },

  addChecklistItem: async (title, description, status) => {
    const analysis = get().analysis;
    if (!analysis) return;
    set({ isSaving: true, error: null });
    try {
      const updated = await analysisApi.createChecklistItem(analysis.id, {
        title,
        description,
        status,
      });
      set({ analysis: updated, isSaving: false, toast: { message: 'Deliverable added.', tone: 'success' } });
    } catch (err) {
      const msg = extractApiError(err);
      set({ error: msg, isSaving: false, toast: { message: msg, tone: 'error' } });
    }
  },

  updateChecklistItem: async (itemId, updates) => {
    const analysis = get().analysis;
    if (!analysis) return;
    set({ isSaving: true, error: null });
    try {
      const updated = await analysisApi.updateChecklistItem(analysis.id, itemId, updates);
      set({ analysis: updated, isSaving: false });
    } catch (err) {
      const msg = extractApiError(err);
      set({ error: msg, isSaving: false, toast: { message: msg, tone: 'error' } });
    }
  },

  deleteChecklistItem: async (itemId) => {
    const analysis = get().analysis;
    if (!analysis) return;
    set({ isSaving: true, error: null });
    try {
      const updated = await analysisApi.deleteChecklistItem(analysis.id, itemId);
      set({ analysis: updated, isSaving: false, toast: { message: 'Checklist item deleted.', tone: 'success' } });
    } catch (err) {
      const msg = extractApiError(err);
      set({ error: msg, isSaving: false, toast: { message: msg, tone: 'error' } });
    }
  },

  updateQuestion: async (questionId, updates) => {
    const analysis = get().analysis;
    if (!analysis) return;
    set({ isSaving: true, error: null });
    try {
      const updated = await analysisApi.updateQuestion(analysis.id, questionId, updates);
      set({ analysis: updated, isSaving: false, toast: { message: 'Question updated.', tone: 'success' } });
    } catch (err) {
      const msg = extractApiError(err);
      set({ error: msg, isSaving: false, toast: { message: msg, tone: 'error' } });
    }
  },

  deleteQuestion: async (questionId) => {
    const analysis = get().analysis;
    if (!analysis) return;
    set({ isSaving: true, error: null });
    try {
      const updated = await analysisApi.deleteQuestion(analysis.id, questionId);
      set({ analysis: updated, isSaving: false, toast: { message: 'Question deleted.', tone: 'success' } });
    } catch (err) {
      const msg = extractApiError(err);
      set({ error: msg, isSaving: false, toast: { message: msg, tone: 'error' } });
    }
  },
}));
