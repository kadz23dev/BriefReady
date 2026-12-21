import axios, { AxiosError } from 'axios';
import type {
  Analysis,
  ChecklistItem,
  ClientQuestion,
  ProjectBrief,
  ProjectType,
  RequirementCategory,
  RequirementStatus,
} from '../types/analysis';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 45000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function extractApiError(err: unknown): string {
  if (err instanceof AxiosError) {
    if (err.code === 'ECONNABORTED') {
      return 'Request timed out. Please try again.';
    }
    const serverMsg = (err.response?.data as { error?: { message?: string } } | undefined)?.error
      ?.message;
    if (serverMsg) return serverMsg;
    if (!err.response) {
      return 'Cannot reach the BriefReady server. Please check that the backend is running.';
    }
    return `Server error (${err.response.status}).`;
  }
  if (err instanceof Error) return err.message;
  return 'An unexpected error occurred.';
}

export const analysisApi = {
  async create(originalRequest: string, projectType: ProjectType): Promise<Analysis> {
    const { data } = await api.post<Analysis>('/analyses', { originalRequest, projectType });
    return data;
  },

  async getById(id: string): Promise<Analysis> {
    const { data } = await api.get<Analysis>(`/analyses/${id}`);
    return data;
  },

  async update(
    id: string,
    payload: {
      projectType?: ProjectType;
      brief?: Partial<ProjectBrief>;
      resetBrief?: boolean;
      addRequirement?: {
        status: RequirementStatus;
        title: string;
        description?: string;
        category?: RequirementCategory;
        quote?: string;
        reason?: string;
        suggestedQuestion?: string;
      };
      addChecklistItem?: {
        title: string;
        description: string;
        status: 'CONFIRMED' | 'PENDING';
      };
      addQuestion?: {
        text: string;
        priority: ClientQuestion['priority'];
        reason: string;
      };
    }
  ): Promise<Analysis> {
    const { data } = await api.patch<Analysis>(`/analyses/${id}`, payload);
    return data;
  },

  async reanalyze(id: string, projectType?: ProjectType): Promise<Analysis> {
    const { data } = await api.post<Analysis>(`/analyses/${id}/reanalyze`, { projectType });
    return data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/analyses/${id}`);
  },

  async updateRequirement(
    id: string,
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
  ): Promise<Analysis> {
    const { data } = await api.patch<Analysis>(
      `/analyses/${id}/requirements/${requirementId}`,
      updates
    );
    return data;
  },

  async deleteRequirement(id: string, requirementId: string): Promise<Analysis> {
    const { data } = await api.delete<Analysis>(
      `/analyses/${id}/requirements/${requirementId}`
    );
    return data;
  },

  async createChecklistItem(
    id: string,
    payload: { title: string; description: string; status: 'CONFIRMED' | 'PENDING' }
  ): Promise<Analysis> {
    const { data } = await api.post<Analysis>(`/analyses/${id}/checklist`, payload);
    return data;
  },

  async updateChecklistItem(
    id: string,
    itemId: string,
    updates: Partial<Pick<ChecklistItem, 'title' | 'description' | 'status' | 'completed'>>
  ): Promise<Analysis> {
    const { data } = await api.patch<Analysis>(
      `/analyses/${id}/checklist/${itemId}`,
      updates
    );
    return data;
  },

  async deleteChecklistItem(id: string, itemId: string): Promise<Analysis> {
    const { data } = await api.delete<Analysis>(`/analyses/${id}/checklist/${itemId}`);
    return data;
  },

  async createQuestion(
    id: string,
    payload: { text: string; priority: ClientQuestion['priority']; reason: string }
  ): Promise<Analysis> {
    const { data } = await api.post<Analysis>(`/analyses/${id}/questions`, payload);
    return data;
  },

  async updateQuestion(
    id: string,
    questionId: string,
    updates: Partial<Pick<ClientQuestion, 'text' | 'priority' | 'reason' | 'answered' | 'answer'>>
  ): Promise<Analysis> {
    const { data } = await api.patch<Analysis>(
      `/analyses/${id}/questions/${questionId}`,
      updates
    );
    return data;
  },

  async deleteQuestion(id: string, questionId: string): Promise<Analysis> {
    const { data } = await api.delete<Analysis>(`/analyses/${id}/questions/${questionId}`);
    return data;
  },
};
