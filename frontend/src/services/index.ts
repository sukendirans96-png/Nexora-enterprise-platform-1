import type {
  AiAnalysisResult,
  ActivityLog,
  ApiResponse,
  AuthenticatedUser,
  DashboardMetrics,
  Department,
  Discussion,
  Invitation,
  KanbanBoardData,
  NotificationItem,
  Organization,
  OrganizationMember,
  OrganizationMembership,
  Priority,
  Project,
  ProjectStatus,
  Role,
  Task,
  TaskStatus,
  Team,
  UserPreference,
} from '../types';
import { apiClient } from './api';

export const authService = {
  async login(email: string, password: string) {
    const res = await apiClient.post<
      ApiResponse<{ user: AuthenticatedUser; accessToken: string; refreshToken: string }>
    >('/auth/login', { email, password });
    return res.data.data;
  },
  async register(payload: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    organizationName?: string;
    invitationToken?: string;
  }) {
    const res = await apiClient.post<
      ApiResponse<{ user: AuthenticatedUser; accessToken: string; refreshToken: string }>
    >('/auth/register', payload);
    return res.data.data;
  },
  async me() {
    const res = await apiClient.get<ApiResponse<AuthenticatedUser>>('/auth/me');
    return res.data.data;
  },
  async logout(refreshToken?: string | null) {
    await apiClient.post('/auth/logout', refreshToken ? { refreshToken } : {});
  },
  async forgotPassword(email: string) {
    const res = await apiClient.post<ApiResponse<{ sent: boolean }>>('/auth/forgot-password', { email });
    return res.data;
  },
  async resetPassword(token: string, password: string) {
    const res = await apiClient.post<ApiResponse<{ reset: boolean }>>('/auth/reset-password', {
      token,
      password,
    });
    return res.data;
  },
  async verifyEmail(token: string) {
    const res = await apiClient.post<ApiResponse<{ verified: boolean }>>('/auth/verify-email', { token });
    return res.data;
  },
};

export const organizationService = {
  async listMine() {
    const res = await apiClient.get<ApiResponse<OrganizationMembership[]>>('/organizations');
    return res.data.data;
  },
  async create(payload: { name: string; industry?: string; description?: string; timezone?: string }) {
    const res = await apiClient.post<ApiResponse<Organization>>('/organizations', payload);
    return res.data.data;
  },
  async getCurrent() {
    const res = await apiClient.get<ApiResponse<Organization>>('/organizations/current');
    return res.data.data;
  },
  async updateCurrent(payload: Partial<Organization>) {
    const res = await apiClient.patch<ApiResponse<Organization>>('/organizations/current', payload);
    return res.data.data;
  },
  async listMembers() {
    const res = await apiClient.get<ApiResponse<OrganizationMember[]>>('/organizations/members');
    return res.data.data;
  },
  async updateMember(id: string, payload: { role?: Role; departmentId?: string | null }) {
    const res = await apiClient.patch<ApiResponse<OrganizationMember>>(
      `/organizations/members/${id}`,
      payload
    );
    return res.data.data;
  },
  async removeMember(id: string) {
    await apiClient.delete(`/organizations/members/${id}`);
  },
  async listDepartments() {
    const res = await apiClient.get<ApiResponse<Department[]>>('/organizations/departments');
    return res.data.data;
  },
  async createDepartment(payload: { name: string; code: string; description?: string }) {
    const res = await apiClient.post<ApiResponse<Department>>('/organizations/departments', payload);
    return res.data.data;
  },
  async deleteDepartment(id: string) {
    await apiClient.delete(`/organizations/departments/${id}`);
  },
  async listInvitations() {
    const res = await apiClient.get<ApiResponse<Invitation[]>>('/organizations/invitations');
    return res.data.data;
  },
  async inviteMember(payload: { email: string; role: Role; departmentId?: string | null }) {
    const res = await apiClient.post<ApiResponse<Invitation>>('/organizations/invitations', payload);
    return res.data.data;
  },
  async revokeInvitation(id: string) {
    await apiClient.delete(`/organizations/invitations/${id}`);
  },
};

export const dashboardService = {
  async getMetrics() {
    const res = await apiClient.get<ApiResponse<DashboardMetrics>>('/dashboard/metrics');
    return res.data.data;
  },
};

export const projectService = {
  async list(params?: { status?: ProjectStatus; search?: string; page?: number; limit?: number }) {
    const res = await apiClient.get<ApiResponse<Project[]>>('/projects', { params });
    return res.data;
  },
  async getById(id: string) {
    const res = await apiClient.get<ApiResponse<Project>>(`/projects/${id}`);
    return res.data.data;
  },
  async create(payload: {
    name: string;
    key: string;
    description?: string;
    status: ProjectStatus;
    priority: Priority;
    managerId?: string | null;
    departmentId?: string | null;
    teamId?: string | null;
    deadline?: string | null;
  }) {
    const res = await apiClient.post<ApiResponse<Project>>('/projects', payload);
    return res.data.data;
  },
  async update(id: string, payload: Record<string, unknown>) {
    const res = await apiClient.patch<ApiResponse<Project>>(`/projects/${id}`, payload);
    return res.data.data;
  },
  async remove(id: string) {
    await apiClient.delete(`/projects/${id}`);
  },
  async addMember(projectId: string, userId: string, role: Role) {
    const res = await apiClient.post(`/projects/${projectId}/members`, { userId, role });
    return res.data.data;
  },
  async removeMember(projectId: string, userId: string) {
    await apiClient.delete(`/projects/${projectId}/members/${userId}`);
  },
  async createMilestone(projectId: string, payload: { title: string; description?: string; dueDate: string }) {
    const res = await apiClient.post(`/projects/${projectId}/milestones`, payload);
    return res.data.data;
  },
  async updateMilestone(projectId: string, milestoneId: string, payload: Record<string, unknown>) {
    const res = await apiClient.patch(`/projects/${projectId}/milestones/${milestoneId}`, payload);
    return res.data.data;
  },
};

export const taskService = {
  async list(params?: Record<string, unknown>) {
    const res = await apiClient.get<ApiResponse<Task[]>>('/tasks', { params });
    return res.data;
  },
  async getKanban(projectId?: string) {
    const res = await apiClient.get<ApiResponse<KanbanBoardData>>('/tasks/kanban', {
      params: projectId ? { projectId } : undefined,
    });
    return res.data.data;
  },
  async getById(id: string) {
    const res = await apiClient.get<ApiResponse<Task>>(`/tasks/${id}`);
    return res.data.data;
  },
  async create(payload: {
    projectId: string;
    title: string;
    description?: string;
    status: TaskStatus;
    priority: Priority;
    assigneeId?: string | null;
    estimatedHours?: number | null;
    dueDate?: string | null;
    tags?: string[];
  }) {
    const res = await apiClient.post<ApiResponse<Task>>('/tasks', payload);
    return res.data.data;
  },
  async update(id: string, payload: Record<string, unknown>) {
    const res = await apiClient.patch<ApiResponse<Task>>(`/tasks/${id}`, payload);
    return res.data.data;
  },
  async move(id: string, status: TaskStatus, position: number) {
    const res = await apiClient.patch<ApiResponse<Task>>(`/tasks/${id}/move`, { status, position });
    return res.data.data;
  },
  async remove(id: string) {
    await apiClient.delete(`/tasks/${id}`);
  },
  async addSubtask(taskId: string, title: string) {
    const res = await apiClient.post(`/tasks/${taskId}/subtasks`, { title });
    return res.data.data;
  },
  async toggleSubtask(taskId: string, subtaskId: string, isCompleted: boolean) {
    const res = await apiClient.patch(`/tasks/${taskId}/subtasks/${subtaskId}`, { isCompleted });
    return res.data.data;
  },
  async addComment(taskId: string, content: string) {
    const res = await apiClient.post(`/tasks/${taskId}/comments`, { content });
    return res.data.data;
  },
  async addDependency(taskId: string, dependsOnId: string) {
    const res = await apiClient.post(`/tasks/${taskId}/dependencies`, { dependsOnId });
    return res.data.data;
  },
  async uploadAttachment(taskId: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post(`/tasks/${taskId}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },
};

export const collaborationService = {
  async listTeams() {
    const res = await apiClient.get<ApiResponse<Team[]>>('/collaboration/teams');
    return res.data.data;
  },
  async createTeam(payload: { name: string; description?: string; departmentId?: string | null }) {
    const res = await apiClient.post<ApiResponse<Team>>('/collaboration/teams', payload);
    return res.data.data;
  },
  async addTeamMember(teamId: string, userId: string, isLead = false) {
    const res = await apiClient.post(`/collaboration/teams/${teamId}/members`, { userId, isLead });
    return res.data.data;
  },
  async listDiscussions(projectId?: string) {
    const res = await apiClient.get<ApiResponse<Discussion[]>>('/collaboration/discussions', {
      params: projectId ? { projectId } : undefined,
    });
    return res.data.data;
  },
  async createDiscussion(payload: { title: string; content: string; projectId?: string | null; teamId?: string | null }) {
    const res = await apiClient.post<ApiResponse<Discussion>>('/collaboration/discussions', payload);
    return res.data.data;
  },
  async replyDiscussion(discussionId: string, content: string) {
    const res = await apiClient.post(`/collaboration/discussions/${discussionId}/replies`, { content });
    return res.data.data;
  },
  async listActivity(limit = 30) {
    const res = await apiClient.get<ApiResponse<ActivityLog[]>>('/collaboration/activity', {
      params: { limit },
    });
    return res.data.data;
  },
};

export const notificationService = {
  async list(page = 1, unreadOnly = false) {
    const res = await apiClient.get<
      ApiResponse<{ items: NotificationItem[]; unreadCount: number }>
    >('/notifications', { params: { page, limit: 20, unreadOnly } });
    return res.data;
  },
  async markRead(id: string) {
    await apiClient.patch(`/notifications/${id}/read`);
  },
  async markAllRead() {
    await apiClient.patch('/notifications/read-all');
  },
};

export const analyticsService = {
  async getOverview() {
    const res = await apiClient.get<ApiResponse<DashboardMetrics>>('/analytics/overview');
    return res.data.data;
  },
  async exportCsv(): Promise<Blob> {
    const res = await apiClient.get('/analytics/export/csv', { responseType: 'blob' });
    return res.data as Blob;
  },
  async exportPdf(): Promise<Blob> {
    const res = await apiClient.get('/analytics/export/pdf', { responseType: 'blob' });
    return res.data as Blob;
  },
};

export const settingsService = {
  async getAll() {
    const res = await apiClient.get<
      ApiResponse<{
        user: AuthenticatedUser;
        activeSessions: Array<{ id: string; userAgent?: string; ipAddress?: string; createdAt: string }>;
      }>
    >('/settings');
    return res.data.data;
  },
  async updateProfile(payload: { firstName?: string; lastName?: string; jobTitle?: string; bio?: string }) {
    const res = await apiClient.patch<ApiResponse<AuthenticatedUser>>('/settings/profile', payload);
    return res.data.data;
  },
  async uploadAvatar(file: File) {
    const formData = new FormData();
    formData.append('avatar', file);
    const res = await apiClient.post<ApiResponse<AuthenticatedUser>>('/settings/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },
  async changePassword(currentPassword: string, newPassword: string) {
    await apiClient.post('/settings/password', { currentPassword, newPassword });
  },
  async updatePreferences(payload: Partial<UserPreference>) {
    const res = await apiClient.patch<ApiResponse<UserPreference>>('/settings/preferences', payload);
    return res.data.data;
  },
  async revokeSession(id: string) {
    await apiClient.delete(`/settings/sessions/${id}`);
  },
};

export const aiService = {
  async getStatus() {
    const res = await apiClient.get<ApiResponse<{ configured: boolean; model: string }>>('/ai/status');
    return res.data.data;
  },
  async projectSummary(projectId: string) {
    const res = await apiClient.post<ApiResponse<AiAnalysisResult>>('/ai/project-summary', { projectId });
    return res.data.data;
  },
  async taskDescription(payload: { title: string; projectId?: string; context?: string }) {
    const res = await apiClient.post<ApiResponse<AiAnalysisResult>>('/ai/task-description', payload);
    return res.data.data;
  },
  async discussionSummary(discussionId: string) {
    const res = await apiClient.post<ApiResponse<AiAnalysisResult>>('/ai/discussion-summary', {
      discussionId,
    });
    return res.data.data;
  },
  async suggestPriority(payload: { title: string; description?: string; dueDate?: string }) {
    const res = await apiClient.post<ApiResponse<AiAnalysisResult>>('/ai/suggest-priority', payload);
    return res.data.data;
  },
  async delayInsights(projectId?: string) {
    const res = await apiClient.post<ApiResponse<AiAnalysisResult>>('/ai/delay-insights', {
      ...(projectId ? { projectId } : {}),
    });
    return res.data.data;
  },
};
