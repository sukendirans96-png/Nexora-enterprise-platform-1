import { PrismaClient, Role, ProjectStatus, Priority, TaskStatus, MilestoneStatus, NotificationType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log('Seeding NEXORA Enterprise database...');

  const existingOrg = await prisma.organization.findUnique({
    where: { slug: 'nexora-labs' },
  });

  if (existingOrg) {
    console.log('Seed data already present (nexora-labs). Skipping duplicate insertion.');
    return;
  }

  const demoPassword = process.env.SEED_DEMO_PASSWORD || 'NexoraDemo!2026';
  const passwordHash = await bcrypt.hash(demoPassword, 12);

  // 1. Users covering all 5 RBAC roles
  const usersData = [
    {
      email: 'alex.mercer@nexora.io',
      firstName: 'Alex',
      lastName: 'Mercer',
      jobTitle: 'Chief Technology Officer',
      bio: 'Leading enterprise platform architecture and distributed engineering operations.',
      globalRole: Role.SUPER_ADMIN,
    },
    {
      email: 'elena.vance@nexora.io',
      firstName: 'Elena',
      lastName: 'Vance',
      jobTitle: 'VP of Operations',
      bio: 'Overseeing cross-functional delivery, compliance, and tenant governance.',
      globalRole: Role.ORG_ADMIN,
    },
    {
      email: 'marcus.chen@nexora.io',
      firstName: 'Marcus',
      lastName: 'Chen',
      jobTitle: 'Principal Project Manager',
      bio: 'Driving enterprise roadmap execution, risk mitigation, and release velocity.',
      globalRole: Role.PROJECT_MANAGER,
    },
    {
      email: 'priya.sharma@nexora.io',
      firstName: 'Priya',
      lastName: 'Sharma',
      jobTitle: 'Platform Engineering Lead',
      bio: 'Architecting high-throughput APIs, observability, and team mentorship.',
      globalRole: Role.TEAM_LEADER,
    },
    {
      email: 'daniel.okafor@nexora.io',
      firstName: 'Daniel',
      lastName: 'Okafor',
      jobTitle: 'Senior Full-Stack Engineer',
      bio: 'Building resilient TypeScript services and interactive telemetry interfaces.',
      globalRole: Role.EMPLOYEE,
    },
    {
      email: 'sofia.lindqvist@nexora.io',
      firstName: 'Sofia',
      lastName: 'Lindqvist',
      jobTitle: 'Product Security Engineer',
      bio: 'Zero-trust RBAC, tenant isolation audits, and automated threat modeling.',
      globalRole: Role.EMPLOYEE,
    },
  ];

  const users = await Promise.all(
    usersData.map((u) =>
      prisma.user.create({
        data: {
          ...u,
          passwordHash,
          isEmailVerified: true,
          isActive: true,
        },
      })
    )
  );

  const [superAdmin, orgAdmin, projectManager, teamLeader, engineer1, engineer2] = users;

  // 2. Primary Organization + Secondary Organization (for multi-tenant isolation testing)
  const primaryOrg = await prisma.organization.create({
    data: {
      name: 'Nexora Enterprise Labs',
      slug: 'nexora-labs',
      description: 'Global enterprise workflow orchestration & cloud intelligence division.',
      industry: 'Enterprise SaaS & Cloud Infrastructure',
      website: 'https://nexora.enterprise',
      timezone: 'UTC',
      planTier: 'ENTERPRISE',
    },
  });

  const secondaryOrg = await prisma.organization.create({
    data: {
      name: 'Vanguard Financial Systems',
      slug: 'vanguard-fin',
      description: 'Independent tenant workspace for financial compliance workflows.',
      industry: 'FinTech',
      timezone: 'America/New_York',
      planTier: 'ENTERPRISE',
    },
  });

  // User Preferences
  await Promise.all(
    users.map((u) =>
      prisma.userPreference.create({
        data: {
          userId: u.id,
          defaultOrganizationId: primaryOrg.id,
        },
      })
    )
  );

  // 3. Departments
  const [engDept, secDept, opsDept] = await Promise.all([
    prisma.department.create({
      data: {
        organizationId: primaryOrg.id,
        name: 'Core Engineering',
        code: 'ENG',
        description: 'Platform infrastructure, APIs, and distributed worker systems.',
      },
    }),
    prisma.department.create({
      data: {
        organizationId: primaryOrg.id,
        name: 'Security & Compliance',
        code: 'SEC',
        description: 'Application security, SOC2 controls, and identity architecture.',
      },
    }),
    prisma.department.create({
      data: {
        organizationId: primaryOrg.id,
        name: 'Product Delivery',
        code: 'OPS',
        description: 'Program management, analytics, and customer onboarding.',
      },
    }),
  ]);

  // 4. Organization Memberships
  await Promise.all([
    prisma.organizationMember.create({
      data: { organizationId: primaryOrg.id, userId: superAdmin.id, departmentId: engDept.id, role: Role.SUPER_ADMIN },
    }),
    prisma.organizationMember.create({
      data: { organizationId: primaryOrg.id, userId: orgAdmin.id, departmentId: opsDept.id, role: Role.ORG_ADMIN },
    }),
    prisma.organizationMember.create({
      data: { organizationId: primaryOrg.id, userId: projectManager.id, departmentId: opsDept.id, role: Role.PROJECT_MANAGER },
    }),
    prisma.organizationMember.create({
      data: { organizationId: primaryOrg.id, userId: teamLeader.id, departmentId: engDept.id, role: Role.TEAM_LEADER },
    }),
    prisma.organizationMember.create({
      data: { organizationId: primaryOrg.id, userId: engineer1.id, departmentId: engDept.id, role: Role.EMPLOYEE },
    }),
    prisma.organizationMember.create({
      data: { organizationId: primaryOrg.id, userId: engineer2.id, departmentId: secDept.id, role: Role.EMPLOYEE },
    }),
    // Secondary org membership only for superAdmin
    prisma.organizationMember.create({
      data: { organizationId: secondaryOrg.id, userId: superAdmin.id, role: Role.ORG_ADMIN },
    }),
  ]);

  // 5. Teams & Members
  const [coreTeam, secTeam] = await Promise.all([
    prisma.team.create({
      data: {
        organizationId: primaryOrg.id,
        departmentId: engDept.id,
        name: 'Core Runtime Squad',
        description: 'Owns real-time workflow orchestration, WebSockets, and BullMQ pipelines.',
      },
    }),
    prisma.team.create({
      data: {
        organizationId: primaryOrg.id,
        departmentId: secDept.id,
        name: 'Trust & Identity Guild',
        description: 'Zero-trust RBAC, token rotation, and audit telemetry.',
      },
    }),
  ]);

  await Promise.all([
    prisma.teamMember.create({ data: { teamId: coreTeam.id, userId: teamLeader.id, isLead: true } }),
    prisma.teamMember.create({ data: { teamId: coreTeam.id, userId: engineer1.id, isLead: false } }),
    prisma.teamMember.create({ data: { teamId: coreTeam.id, userId: projectManager.id, isLead: false } }),
    prisma.teamMember.create({ data: { teamId: secTeam.id, userId: engineer2.id, isLead: true } }),
    prisma.teamMember.create({ data: { teamId: secTeam.id, userId: orgAdmin.id, isLead: false } }),
  ]);

  // 6. Projects
  const now = new Date();
  const addDays = (days: number): Date => new Date(now.getTime() + days * 86400000);

  const [projectAlpha, projectBeta, projectGamma] = await Promise.all([
    prisma.project.create({
      data: {
        organizationId: primaryOrg.id,
        departmentId: engDept.id,
        teamId: coreTeam.id,
        managerId: projectManager.id,
        createdById: orgAdmin.id,
        name: 'Cloud Telemetry Engine v3',
        key: 'CTE',
        description: 'Next-generation distributed event ingestion and real-time analytics pipeline.',
        status: ProjectStatus.ACTIVE,
        priority: Priority.CRITICAL,
        progress: 62,
        startDate: addDays(-25),
        deadline: addDays(18),
      },
    }),
    prisma.project.create({
      data: {
        organizationId: primaryOrg.id,
        departmentId: secDept.id,
        teamId: secTeam.id,
        managerId: projectManager.id,
        createdById: orgAdmin.id,
        name: 'Zero-Trust Identity Gateway',
        key: 'ZTG',
        description: 'Multi-tenant RBAC enforcement, refresh token rotation, and SOC2 audit stream.',
        status: ProjectStatus.ACTIVE,
        priority: Priority.HIGH,
        progress: 75,
        startDate: addDays(-30),
        deadline: addDays(9),
      },
    }),
    prisma.project.create({
      data: {
        organizationId: primaryOrg.id,
        departmentId: opsDept.id,
        teamId: coreTeam.id,
        managerId: orgAdmin.id,
        createdById: superAdmin.id,
        name: 'Enterprise Billing Portal',
        key: 'EBP',
        description: 'Automated invoice reconciliation and usage metering dashboard.',
        status: ProjectStatus.COMPLETED,
        priority: Priority.MEDIUM,
        progress: 100,
        startDate: addDays(-60),
        deadline: addDays(-5),
        completedAt: addDays(-6),
      },
    }),
  ]);

  // Project Members
  await Promise.all([
    prisma.projectMember.create({ data: { projectId: projectAlpha.id, userId: projectManager.id, role: Role.PROJECT_MANAGER } }),
    prisma.projectMember.create({ data: { projectId: projectAlpha.id, userId: teamLeader.id, role: Role.TEAM_LEADER } }),
    prisma.projectMember.create({ data: { projectId: projectAlpha.id, userId: engineer1.id, role: Role.EMPLOYEE } }),
    prisma.projectMember.create({ data: { projectId: projectAlpha.id, userId: engineer2.id, role: Role.EMPLOYEE } }),
    prisma.projectMember.create({ data: { projectId: projectBeta.id, userId: projectManager.id, role: Role.PROJECT_MANAGER } }),
    prisma.projectMember.create({ data: { projectId: projectBeta.id, userId: engineer2.id, role: Role.TEAM_LEADER } }),
    prisma.projectMember.create({ data: { projectId: projectBeta.id, userId: teamLeader.id, role: Role.EMPLOYEE } }),
    prisma.projectMember.create({ data: { projectId: projectGamma.id, userId: orgAdmin.id, role: Role.PROJECT_MANAGER } }),
    prisma.projectMember.create({ data: { projectId: projectGamma.id, userId: engineer1.id, role: Role.EMPLOYEE } }),
  ]);

  // 7. Milestones
  const [ms1, ms2, ms3] = await Promise.all([
    prisma.milestone.create({
      data: {
        projectId: projectAlpha.id,
        title: 'Ingestion Pipeline GA',
        description: 'Complete Redis + BullMQ worker throughput benchmarks.',
        status: MilestoneStatus.IN_PROGRESS,
        dueDate: addDays(7),
      },
    }),
    prisma.milestone.create({
      data: {
        projectId: projectAlpha.id,
        title: 'Executive Analytics Cutover',
        description: 'Deliver CSV/PDF reporting and live WebSocket metrics.',
        status: MilestoneStatus.UPCOMING,
        dueDate: addDays(16),
      },
    }),
    prisma.milestone.create({
      data: {
        projectId: projectBeta.id,
        title: 'Penetration Test Sign-off',
        description: 'Resolve all RBAC and token lifecycle audit findings.',
        status: MilestoneStatus.IN_PROGRESS,
        dueDate: addDays(5),
      },
    }),
  ]);

  // 8. Tasks across all Kanban statuses
  const task1 = await prisma.task.create({
    data: {
      organizationId: primaryOrg.id,
      projectId: projectAlpha.id,
      milestoneId: ms1.id,
      assigneeId: teamLeader.id,
      createdById: projectManager.id,
      code: 'CTE-101',
      title: 'Implement Redis cluster failover for BullMQ workers',
      description: 'Configure automatic exponential backoff and dead-letter queue alerts for ingestion workers.',
      status: TaskStatus.COMPLETED,
      priority: Priority.HIGH,
      position: 0,
      estimatedHours: 8,
      dueDate: addDays(-2),
      completedAt: addDays(-3),
      tags: ['backend', 'redis', 'resilience'],
    },
  });

  const task2 = await prisma.task.create({
    data: {
      organizationId: primaryOrg.id,
      projectId: projectAlpha.id,
      milestoneId: ms1.id,
      assigneeId: engineer1.id,
      createdById: teamLeader.id,
      code: 'CTE-102',
      title: 'Build WebSocket room multiplexing for live Kanban sync',
      description: 'Broadcast task reorder and status transitions scoped strictly to organization and project rooms.',
      status: TaskStatus.IN_PROGRESS,
      priority: Priority.CRITICAL,
      position: 0,
      estimatedHours: 12,
      dueDate: addDays(3),
      tags: ['websocket', 'realtime', 'frontend'],
    },
  });

  const task3 = await prisma.task.create({
    data: {
      organizationId: primaryOrg.id,
      projectId: projectAlpha.id,
      milestoneId: ms2.id,
      assigneeId: engineer1.id,
      createdById: projectManager.id,
      code: 'CTE-103',
      title: 'Optimize PostgreSQL composite indexes for analytics queries',
      description: 'Verify execution plans on Tasks and ActivityLogs under 100k-row tenant load.',
      status: TaskStatus.IN_REVIEW,
      priority: Priority.HIGH,
      position: 0,
      estimatedHours: 6,
      dueDate: addDays(4),
      tags: ['database', 'performance'],
    },
  });

  const task4 = await prisma.task.create({
    data: {
      organizationId: primaryOrg.id,
      projectId: projectAlpha.id,
      milestoneId: ms2.id,
      assigneeId: engineer2.id,
      createdById: projectManager.id,
      code: 'CTE-104',
      title: 'Audit multipart upload sanitization and MIME verification',
      description: 'Enforce strict extension allowlist, size limit, and randomized UUID storage paths.',
      status: TaskStatus.TODO,
      priority: Priority.HIGH,
      position: 0,
      estimatedHours: 5,
      dueDate: addDays(6),
      tags: ['security', 'uploads'],
    },
  });

  const task5 = await prisma.task.create({
    data: {
      organizationId: primaryOrg.id,
      projectId: projectAlpha.id,
      assigneeId: teamLeader.id,
      createdById: projectManager.id,
      code: 'CTE-105',
      title: 'Prepare Kubernetes HPA autoscaling manifest',
      description: 'Define CPU and memory thresholds for API and worker deployments.',
      status: TaskStatus.BACKLOG,
      priority: Priority.MEDIUM,
      position: 0,
      estimatedHours: 4,
      dueDate: addDays(14),
      tags: ['devops', 'infra'],
    },
  });

  const task6 = await prisma.task.create({
    data: {
      organizationId: primaryOrg.id,
      projectId: projectBeta.id,
      milestoneId: ms3.id,
      assigneeId: engineer2.id,
      createdById: orgAdmin.id,
      code: 'ZTG-201',
      title: 'Enforce refresh token rotation & reuse detection',
      description: 'Invalidate entire token family if a previously revoked refresh token is presented.',
      status: TaskStatus.IN_PROGRESS,
      priority: Priority.CRITICAL,
      position: 1,
      estimatedHours: 10,
      dueDate: addDays(-1), // Intentionally overdue to showcase overdue analytics & alerts
      tags: ['auth', 'security'],
    },
  });

  const task7 = await prisma.task.create({
    data: {
      organizationId: primaryOrg.id,
      projectId: projectBeta.id,
      milestoneId: ms3.id,
      assigneeId: engineer2.id,
      createdById: projectManager.id,
      code: 'ZTG-202',
      title: 'Add automated Supertest RBAC boundary regression suite',
      description: 'Test EMPLOYEE, TEAM_LEADER, PROJECT_MANAGER, ORG_ADMIN, and cross-tenant boundaries.',
      status: TaskStatus.COMPLETED,
      priority: Priority.HIGH,
      position: 1,
      estimatedHours: 7,
      dueDate: addDays(-3),
      completedAt: addDays(-4),
      tags: ['testing', 'rbac'],
    },
  });

  // Dependencies & Subtasks
  await prisma.taskDependency.create({
    data: { taskId: task3.id, dependsOnId: task1.id },
  });

  await prisma.subtask.createMany({
    data: [
      { taskId: task2.id, title: 'Authenticate Socket.IO handshake via JWT', isCompleted: true, position: 0 },
      { taskId: task2.id, title: 'Verify organization membership before joining org room', isCompleted: true, position: 1 },
      { taskId: task2.id, title: 'Emit optimistic Kanban card move events', isCompleted: false, position: 2 },
    ],
  });

  // 9. Discussions & Comments
  const discussion = await prisma.discussion.create({
    data: {
      organizationId: primaryOrg.id,
      projectId: projectAlpha.id,
      teamId: coreTeam.id,
      authorId: teamLeader.id,
      title: 'Q4 Telemetry Pipeline Architecture & Latency SLA',
      content: 'Team, please review our P99 target of 85ms for Kanban state transitions and real-time notifications. Let us align on BullMQ queue concurrency before Friday release freeze.',
      isPinned: true,
    },
  });

  await prisma.comment.createMany({
    data: [
      {
        taskId: task2.id,
        authorId: teamLeader.id,
        content: 'Handshake JWT verification is live. @daniel.okafor please wire the frontend Toast listener.',
        mentions: ['daniel.okafor'],
      },
      {
        taskId: task2.id,
        authorId: engineer1.id,
        content: 'Acknowledged! Integrating SocketContext updates with TanStack Query cache invalidation now.',
        mentions: [],
      },
      {
        discussionId: discussion.id,
        authorId: projectManager.id,
        content: 'Approved from Delivery perspective. Let us keep CTE-102 and ZTG-201 top priority.',
        mentions: [],
      },
    ],
  });

  // 10. Notifications & Activity Logs
  await prisma.notification.createMany({
    data: [
      {
        organizationId: primaryOrg.id,
        userId: engineer1.id,
        type: NotificationType.TASK_ASSIGNED,
        title: 'Task Assigned: CTE-102',
        message: 'Priya Sharma assigned you to "Build WebSocket room multiplexing for live Kanban sync".',
        link: '/tasks',
        isRead: false,
      },
      {
        organizationId: primaryOrg.id,
        userId: engineer2.id,
        type: NotificationType.DEADLINE_UPCOMING,
        title: 'Overdue Task Alert: ZTG-201',
        message: 'Task "Enforce refresh token rotation & reuse detection" is past due.',
        link: '/kanban',
        isRead: false,
      },
      {
        organizationId: primaryOrg.id,
        userId: superAdmin.id,
        type: NotificationType.PROJECT_UPDATED,
        title: 'Project Completed: Enterprise Billing Portal',
        message: 'Enterprise Billing Portal reached 100% completion.',
        link: '/projects',
        isRead: true,
      },
    ],
  });

  await prisma.activityLog.createMany({
    data: [
      {
        organizationId: primaryOrg.id,
        actorId: orgAdmin.id,
        projectId: projectAlpha.id,
        entityType: 'PROJECT',
        entityId: projectAlpha.id,
        action: 'PROJECT_CREATED',
        summary: 'Elena Vance initialized project Cloud Telemetry Engine v3 (CTE)',
      },
      {
        organizationId: primaryOrg.id,
        actorId: teamLeader.id,
        projectId: projectAlpha.id,
        entityType: 'TASK',
        entityId: task1.id,
        action: 'TASK_COMPLETED',
        summary: 'Priya Sharma completed CTE-101: Implement Redis cluster failover for BullMQ workers',
      },
      {
        organizationId: primaryOrg.id,
        actorId: engineer2.id,
        projectId: projectBeta.id,
        entityType: 'TASK',
        entityId: task7.id,
        action: 'TASK_COMPLETED',
        summary: 'Sofia Lindqvist completed ZTG-202: Add automated Supertest RBAC boundary regression suite',
      },
    ],
  });

  console.log('NEXORA database seed complete.');
  console.log(`Demo credentials password: ${demoPassword}`);
  console.log('Seeded accounts: alex.mercer@nexora.io (SUPER_ADMIN), elena.vance@nexora.io (ORG_ADMIN), marcus.chen@nexora.io (PROJECT_MANAGER), priya.sharma@nexora.io (TEAM_LEADER), daniel.okafor@nexora.io (EMPLOYEE), sofia.lindqvist@nexora.io (EMPLOYEE)');
}

main()
  .catch((err) => {
    console.error('Database seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
