export type Role = 'SUPER_ADMIN' | 'ORG_ADMIN' | 'PROJECT_MANAGER' | 'TEAM_LEADER' | 'EMPLOYEE';
export type ProjectStatus = 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'ARCHIVED';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type TaskStatus = 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'COMPLETED';
export type MilestoneStatus = 'UPCOMING' | 'IN_PROGRESS' | 'COMPLETED' | 'MISSED';
export type ThemePreference = 'DARK' | 'LIGHT' | 'SYSTEM';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  meta?: PaginationMeta;
}

export interface UserSummary {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
  jobTitle?: string | null;
  bio?: string | null;
  isEmailVerified?: boolean;
  globalRole?: Role;
}

export interface UserPreference {
  id: string;
  theme: ThemePreference;
  emailNotifications: boolean;
  inAppNotifications: boolean;
  deadlineReminders: boolean;
  mentionAlerts: boolean;
  compactMode: boolean;
  twoFactorHintEnabled: boolean;
  defaultOrganizationId?: string | null;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  industry?: string | null;
  website?: string | null;
  timezone: string;
  planTier: string;
  _count?: {
    members: number;
    departments?: number;
    teams: number;
    projects: number;
  };
}

export interface Department {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  description?: string | null;
  _count?: {
    members: number;
    teams: number;
    projects: number;
  };
}

export interface OrganizationMembership {
  membershipId: string;
  role: Role;
  joinedAt: string;
  department?: Department | null;
  organization: Organization;
}

export interface AuthenticatedUser extends UserSummary {
  preferences?: UserPreference | null;
  organizationMemberships: Array<{
    id: string;
    organizationId: string;
    role: Role;
    departmentId?: string | null;
    organization: Organization;
    department?: Department | null;
  }>;
}

export interface OrganizationMember {
  id: string;
  organizationId: string;
  userId: string;
  role: Role;
  departmentId?: string | null;
  joinedAt: string;
  user: UserSummary;
  department?: Department | null;
}

export interface Invitation {
  id: string;
  email: string;
  role: Role;
  status: string;
  expiresAt: string;
  department?: Department | null;
  invitedBy?: UserSummary;
}

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  description?: string | null;
  status: MilestoneStatus;
  dueDate: string;
  completedAt?: string | null;
}

export interface Project {
  id: string;
  organizationId: string;
  name: string;
  key: string;
  description?: string | null;
  status: ProjectStatus;
  priority: Priority;
  progress: number;
  startDate?: string | null;
  deadline?: string | null;
  completedAt?: string | null;
  manager?: UserSummary | null;
  department?: Department | null;
  team?: { id: string; name: string } | null;
  members?: Array<{ id: string; role: Role; user: UserSummary }>;
  milestones?: Milestone[];
  _count?: { tasks: number; members: number; milestones: number; discussions?: number };
}

export interface Subtask {
  id: string;
  taskId: string;
  title: string;
  isCompleted: boolean;
  position: number;
}

export interface Comment {
  id: string;
  content: string;
  mentions: string[];
  createdAt: string;
  author: UserSummary;
}

export interface Attachment {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  createdAt: string;
  uploadedBy: { id: string; firstName: string; lastName: string };
}

export interface Task {
  id: string;
  projectId: string;
  code: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: Priority;
  position: number;
  estimatedHours?: number | null;
  dueDate?: string | null;
  completedAt?: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  project?: { id: string; name: string; key: string };
  assignee?: UserSummary | null;
  milestone?: { id: string; title: string } | null;
  subtasks?: Subtask[];
  comments?: Comment[];
  attachments?: Attachment[];
  blockedBy?: Array<{ id: string; dependsOn: { id: string; code: string; title: string; status: TaskStatus } }>;
  blocking?: Array<{ id: string; task: { id: string; code: string; title: string; status: TaskStatus } }>;
  _count?: { subtasks: number; comments: number; attachments: number; blockedBy?: number };
}

export type KanbanBoardData = Record<TaskStatus, Task[]>;

export interface Team {
  id: string;
  name: string;
  description?: string | null;
  department?: Department | null;
  members: Array<{ id: string; isLead: boolean; user: UserSummary }>;
  _count?: { projects: number; discussions: number };
}

export interface Discussion {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  createdAt: string;
  author: UserSummary;
  project?: { id: string; name: string; key: string } | null;
  team?: { id: string; name: string } | null;
  comments: Comment[];
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  entityType: string;
  action: string;
  summary: string;
  createdAt: string;
  actor?: UserSummary | null;
  project?: { id: string; name: string; key: string } | null;
}

export interface DashboardMetrics {
  kpis: {
    totalProjects: number;
    activeProjects: number;
    completedProjects: number;
    totalTasks: number;
    pendingTasks: number;
    completedTasks: number;
    overdueTasks: number;
    completionRate: number;
  };
  tasksByStatus: Array<{ status: TaskStatus; count: number }>;
  tasksByPriority: Array<{ priority: Priority; count: number }>;
  productivityChart: Array<{ date: string; completed: number; created: number }>;
  teamPerformance: Array<{
    userId: string;
    name: string;
    role: Role;
    jobTitle?: string | null;
    avatarUrl?: string | null;
    assignedTasks: number;
    completedTasks: number;
    overdueTasks: number;
    completionRate: number;
  }>;
  upcomingDeadlines: Task[];
  recentActivities: ActivityLog[];
  projectPerformance: Array<{
    id: string;
    key: string;
    name: string;
    status: ProjectStatus;
    priority: Priority;
    progress: number;
    totalTasks: number;
    completedTasks: number;
    overdueTasks: number;
    deadline?: string | null;
  }>;
}

export interface AiAnalysisResult {
  provider: 'gemini' | 'heuristic-fallback';
  configured: boolean;
  model: string;
  content: string;
  notice?: string;
}
