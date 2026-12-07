-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SUPER_ADMIN', 'ORG_ADMIN', 'PROJECT_MANAGER', 'TEAM_LEADER', 'EMPLOYEE');
CREATE TYPE "ProjectStatus" AS ENUM ('PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED');
CREATE TYPE "Priority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE "TaskStatus" AS ENUM ('BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED');
CREATE TYPE "MilestoneStatus" AS ENUM ('UPCOMING', 'IN_PROGRESS', 'COMPLETED', 'MISSED');
CREATE TYPE "NotificationType" AS ENUM ('TASK_ASSIGNED', 'TASK_UPDATED', 'PROJECT_UPDATED', 'COMMENT_MENTION', 'COMMENT_ADDED', 'DEADLINE_UPCOMING', 'INVITATION', 'SYSTEM');
CREATE TYPE "AuthTokenType" AS ENUM ('EMAIL_VERIFICATION', 'PASSWORD_RESET');
CREATE TYPE "InvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED');
CREATE TYPE "ThemePreference" AS ENUM ('DARK', 'LIGHT', 'SYSTEM');

-- CreateTable
CREATE TABLE "Users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "avatarUrl" TEXT,
    "jobTitle" TEXT,
    "bio" TEXT,
    "isEmailVerified" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "globalRole" "Role" NOT NULL DEFAULT 'EMPLOYEE',
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Organizations" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "industry" TEXT,
    "website" TEXT,
    "logoUrl" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "planTier" TEXT NOT NULL DEFAULT 'ENTERPRISE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Organizations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Departments" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Departments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "OrganizationMembers" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "departmentId" UUID,
    "role" "Role" NOT NULL DEFAULT 'EMPLOYEE',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "OrganizationMembers_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "OrganizationInvitations" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'EMPLOYEE',
    "departmentId" UUID,
    "token" TEXT NOT NULL,
    "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING',
    "invitedById" UUID NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "OrganizationInvitations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Teams" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "departmentId" UUID,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Teams_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TeamMembers" (
    "id" UUID NOT NULL,
    "teamId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "isLead" BOOLEAN NOT NULL DEFAULT false,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TeamMembers_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Projects" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "departmentId" UUID,
    "teamId" UUID,
    "managerId" UUID,
    "createdById" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "description" TEXT,
    "status" "ProjectStatus" NOT NULL DEFAULT 'PLANNING',
    "priority" "Priority" NOT NULL DEFAULT 'MEDIUM',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "startDate" TIMESTAMP(3),
    "deadline" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Projects_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ProjectMembers" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'EMPLOYEE',
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProjectMembers_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Milestones" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "MilestoneStatus" NOT NULL DEFAULT 'UPCOMING',
    "dueDate" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Milestones_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Tasks" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "milestoneId" UUID,
    "assigneeId" UUID,
    "createdById" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "TaskStatus" NOT NULL DEFAULT 'TODO',
    "priority" "Priority" NOT NULL DEFAULT 'MEDIUM',
    "position" INTEGER NOT NULL DEFAULT 0,
    "estimatedHours" DOUBLE PRECISION,
    "dueDate" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Tasks_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Subtasks" (
    "id" UUID NOT NULL,
    "taskId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Subtasks_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TaskDependencies" (
    "id" UUID NOT NULL,
    "taskId" UUID NOT NULL,
    "dependsOnId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TaskDependencies_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Discussions" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "projectId" UUID,
    "teamId" UUID,
    "authorId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Discussions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Comments" (
    "id" UUID NOT NULL,
    "taskId" UUID,
    "discussionId" UUID,
    "authorId" UUID NOT NULL,
    "content" TEXT NOT NULL,
    "mentions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Comments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Attachments" (
    "id" UUID NOT NULL,
    "taskId" UUID NOT NULL,
    "uploadedById" UUID NOT NULL,
    "fileName" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "storagePath" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Attachments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Notifications" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "link" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Notifications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ActivityLogs" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "actorId" UUID,
    "projectId" UUID,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "metadata" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ActivityLogs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RefreshTokens" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userAgent" TEXT,
    "ipAddress" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RefreshTokens_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AuthTokens" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "type" "AuthTokenType" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuthTokens_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "UserPreferences" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "theme" "ThemePreference" NOT NULL DEFAULT 'DARK',
    "emailNotifications" BOOLEAN NOT NULL DEFAULT true,
    "inAppNotifications" BOOLEAN NOT NULL DEFAULT true,
    "deadlineReminders" BOOLEAN NOT NULL DEFAULT true,
    "mentionAlerts" BOOLEAN NOT NULL DEFAULT true,
    "compactMode" BOOLEAN NOT NULL DEFAULT false,
    "twoFactorHintEnabled" BOOLEAN NOT NULL DEFAULT false,
    "defaultOrganizationId" UUID,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "UserPreferences_pkey" PRIMARY KEY ("id")
);

-- Indexes & Unique Constraints
CREATE UNIQUE INDEX "Users_email_key" ON "Users"("email");
CREATE INDEX "Users_email_idx" ON "Users"("email");
CREATE INDEX "Users_isActive_idx" ON "Users"("isActive");

CREATE UNIQUE INDEX "Organizations_slug_key" ON "Organizations"("slug");
CREATE INDEX "Organizations_slug_idx" ON "Organizations"("slug");

CREATE UNIQUE INDEX "Departments_organizationId_code_key" ON "Departments"("organizationId", "code");
CREATE INDEX "Departments_organizationId_idx" ON "Departments"("organizationId");

CREATE UNIQUE INDEX "OrganizationMembers_organizationId_userId_key" ON "OrganizationMembers"("organizationId", "userId");
CREATE INDEX "OrganizationMembers_organizationId_idx" ON "OrganizationMembers"("organizationId");
CREATE INDEX "OrganizationMembers_userId_idx" ON "OrganizationMembers"("userId");
CREATE INDEX "OrganizationMembers_departmentId_idx" ON "OrganizationMembers"("departmentId");

CREATE UNIQUE INDEX "OrganizationInvitations_token_key" ON "OrganizationInvitations"("token");
CREATE INDEX "OrganizationInvitations_organizationId_email_idx" ON "OrganizationInvitations"("organizationId", "email");
CREATE INDEX "OrganizationInvitations_token_idx" ON "OrganizationInvitations"("token");

CREATE UNIQUE INDEX "Teams_organizationId_name_key" ON "Teams"("organizationId", "name");
CREATE INDEX "Teams_organizationId_idx" ON "Teams"("organizationId");
CREATE INDEX "Teams_departmentId_idx" ON "Teams"("departmentId");

CREATE UNIQUE INDEX "TeamMembers_teamId_userId_key" ON "TeamMembers"("teamId", "userId");
CREATE INDEX "TeamMembers_teamId_idx" ON "TeamMembers"("teamId");
CREATE INDEX "TeamMembers_userId_idx" ON "TeamMembers"("userId");

CREATE UNIQUE INDEX "Projects_organizationId_key_key" ON "Projects"("organizationId", "key");
CREATE INDEX "Projects_organizationId_status_idx" ON "Projects"("organizationId", "status");
CREATE INDEX "Projects_organizationId_deadline_idx" ON "Projects"("organizationId", "deadline");
CREATE INDEX "Projects_managerId_idx" ON "Projects"("managerId");

CREATE UNIQUE INDEX "ProjectMembers_projectId_userId_key" ON "ProjectMembers"("projectId", "userId");
CREATE INDEX "ProjectMembers_projectId_idx" ON "ProjectMembers"("projectId");
CREATE INDEX "ProjectMembers_userId_idx" ON "ProjectMembers"("userId");

CREATE INDEX "Milestones_projectId_idx" ON "Milestones"("projectId");
CREATE INDEX "Milestones_dueDate_idx" ON "Milestones"("dueDate");

CREATE UNIQUE INDEX "Tasks_projectId_code_key" ON "Tasks"("projectId", "code");
CREATE INDEX "Tasks_organizationId_status_idx" ON "Tasks"("organizationId", "status");
CREATE INDEX "Tasks_projectId_status_position_idx" ON "Tasks"("projectId", "status", "position");
CREATE INDEX "Tasks_assigneeId_idx" ON "Tasks"("assigneeId");
CREATE INDEX "Tasks_dueDate_idx" ON "Tasks"("dueDate");

CREATE INDEX "Subtasks_taskId_idx" ON "Subtasks"("taskId");

CREATE UNIQUE INDEX "TaskDependencies_taskId_dependsOnId_key" ON "TaskDependencies"("taskId", "dependsOnId");
CREATE INDEX "TaskDependencies_taskId_idx" ON "TaskDependencies"("taskId");
CREATE INDEX "TaskDependencies_dependsOnId_idx" ON "TaskDependencies"("dependsOnId");

CREATE INDEX "Discussions_organizationId_idx" ON "Discussions"("organizationId");
CREATE INDEX "Discussions_projectId_idx" ON "Discussions"("projectId");
CREATE INDEX "Discussions_teamId_idx" ON "Discussions"("teamId");

CREATE INDEX "Comments_taskId_idx" ON "Comments"("taskId");
CREATE INDEX "Comments_discussionId_idx" ON "Comments"("discussionId");
CREATE INDEX "Comments_authorId_idx" ON "Comments"("authorId");

CREATE INDEX "Attachments_taskId_idx" ON "Attachments"("taskId");

CREATE INDEX "Notifications_userId_isRead_createdAt_idx" ON "Notifications"("userId", "isRead", "createdAt");
CREATE INDEX "Notifications_organizationId_idx" ON "Notifications"("organizationId");

CREATE INDEX "ActivityLogs_organizationId_createdAt_idx" ON "ActivityLogs"("organizationId", "createdAt");
CREATE INDEX "ActivityLogs_projectId_createdAt_idx" ON "ActivityLogs"("projectId", "createdAt");
CREATE INDEX "ActivityLogs_actorId_idx" ON "ActivityLogs"("actorId");

CREATE UNIQUE INDEX "RefreshTokens_tokenHash_key" ON "RefreshTokens"("tokenHash");
CREATE INDEX "RefreshTokens_userId_idx" ON "RefreshTokens"("userId");
CREATE INDEX "RefreshTokens_expiresAt_idx" ON "RefreshTokens"("expiresAt");

CREATE UNIQUE INDEX "AuthTokens_tokenHash_key" ON "AuthTokens"("tokenHash");
CREATE INDEX "AuthTokens_userId_type_idx" ON "AuthTokens"("userId", "type");

CREATE UNIQUE INDEX "UserPreferences_userId_key" ON "UserPreferences"("userId");

-- Foreign Keys
ALTER TABLE "Departments" ADD CONSTRAINT "Departments_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OrganizationMembers" ADD CONSTRAINT "OrganizationMembers_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OrganizationMembers" ADD CONSTRAINT "OrganizationMembers_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OrganizationMembers" ADD CONSTRAINT "OrganizationMembers_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "OrganizationInvitations" ADD CONSTRAINT "OrganizationInvitations_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OrganizationInvitations" ADD CONSTRAINT "OrganizationInvitations_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "OrganizationInvitations" ADD CONSTRAINT "OrganizationInvitations_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Teams" ADD CONSTRAINT "Teams_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Teams" ADD CONSTRAINT "Teams_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "TeamMembers" ADD CONSTRAINT "TeamMembers_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Teams"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamMembers" ADD CONSTRAINT "TeamMembers_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Projects" ADD CONSTRAINT "Projects_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Projects" ADD CONSTRAINT "Projects_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Projects" ADD CONSTRAINT "Projects_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Teams"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Projects" ADD CONSTRAINT "Projects_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "Users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Projects" ADD CONSTRAINT "Projects_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProjectMembers" ADD CONSTRAINT "ProjectMembers_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProjectMembers" ADD CONSTRAINT "ProjectMembers_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Milestones" ADD CONSTRAINT "Milestones_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Tasks" ADD CONSTRAINT "Tasks_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Tasks" ADD CONSTRAINT "Tasks_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Tasks" ADD CONSTRAINT "Tasks_milestoneId_fkey" FOREIGN KEY ("milestoneId") REFERENCES "Milestones"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Tasks" ADD CONSTRAINT "Tasks_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "Users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Tasks" ADD CONSTRAINT "Tasks_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Subtasks" ADD CONSTRAINT "Subtasks_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TaskDependencies" ADD CONSTRAINT "TaskDependencies_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TaskDependencies" ADD CONSTRAINT "TaskDependencies_dependsOnId_fkey" FOREIGN KEY ("dependsOnId") REFERENCES "Tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Discussions" ADD CONSTRAINT "Discussions_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Discussions" ADD CONSTRAINT "Discussions_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Discussions" ADD CONSTRAINT "Discussions_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Teams"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Discussions" ADD CONSTRAINT "Discussions_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Comments" ADD CONSTRAINT "Comments_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Comments" ADD CONSTRAINT "Comments_discussionId_fkey" FOREIGN KEY ("discussionId") REFERENCES "Discussions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Comments" ADD CONSTRAINT "Comments_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Attachments" ADD CONSTRAINT "Attachments_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Attachments" ADD CONSTRAINT "Attachments_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Notifications" ADD CONSTRAINT "Notifications_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Notifications" ADD CONSTRAINT "Notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ActivityLogs" ADD CONSTRAINT "ActivityLogs_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ActivityLogs" ADD CONSTRAINT "ActivityLogs_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "Users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ActivityLogs" ADD CONSTRAINT "ActivityLogs_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "RefreshTokens" ADD CONSTRAINT "RefreshTokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AuthTokens" ADD CONSTRAINT "AuthTokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserPreferences" ADD CONSTRAINT "UserPreferences_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
