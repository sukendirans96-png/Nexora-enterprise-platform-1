import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  AlertOctagon,
  TrendingUp,
  CalendarClock,
  Activity,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import { useAuth } from '../../contexts/AuthContext';
import { dashboardService } from '../../services';
import { formatDate, formatRelativeTime } from '../../utils';
import { Card } from '../../components/common/Card';
import { Badge, priorityToTone, statusToTone } from '../../components/common/Badge';
import { Avatar } from '../../components/common/Avatar';
import { LoadingSkeleton } from '../../components/common/StateViews';

export const DashboardPage: React.FC = () => {
  const { activeOrganization, user } = useAuth();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboard', activeOrganization?.id],
    queryFn: () => dashboardService.getMetrics(),
    enabled: Boolean(activeOrganization?.id),
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;

  if (isError || !data) {
    return (
      <Card className="p-8 text-center text-sm text-[#FCA5A5]">
        Unable to load dashboard telemetry. Please verify your active workspace connection.
      </Card>
    );
  }

  const kpiCards = [
    {
      label: 'Total Projects',
      value: data.kpis.totalProjects,
      sub: `${data.kpis.activeProjects} active · ${data.kpis.completedProjects} completed`,
      icon: FolderKanban,
      accent: 'text-[#8B7CF6] bg-[#5046E5]/15',
    },
    {
      label: 'Pending Tasks',
      value: data.kpis.pendingTasks,
      sub: `${data.kpis.totalTasks} total tracked tasks`,
      icon: Clock,
      accent: 'text-[#2078CF] bg-[#2078CF]/15',
    },
    {
      label: 'Overdue Tasks',
      value: data.kpis.overdueTasks,
      sub: data.kpis.overdueTasks > 0 ? 'Requires immediate triage' : 'Schedule on track',
      icon: AlertOctagon,
      accent: data.kpis.overdueTasks > 0 ? 'text-[#EF4444] bg-[#EF4444]/15' : 'text-[#6B9071] bg-[#6B9071]/15',
    },
    {
      label: 'Completion Rate',
      value: `${data.kpis.completionRate}%`,
      sub: `${data.kpis.completedTasks} tasks delivered`,
      icon: CheckCircle2,
      accent: 'text-[#6B9071] bg-[#6B9071]/15',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8B7CF6]">
            Executive Telemetry
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-nexora-text-primary">
            Welcome back, {user?.firstName}
          </h1>
          <p className="text-sm text-nexora-text-muted">
            Live portfolio metrics calculated from {activeOrganization?.name}.
          </p>
        </div>
        <Badge tone="violet">{data.kpis.activeProjects} Active Workstreams</Badge>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: idx * 0.04 }}
            >
              <Card>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-nexora-text-muted">{item.label}</p>
                    <p className="mt-2 text-3xl font-bold text-nexora-text-primary">{item.value}</p>
                  </div>
                  <div className={`rounded-xl p-2.5 ${item.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <p className="mt-3 text-xs text-nexora-text-muted">{item.sub}</p>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-nexora-text-primary flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#8B7CF6]" /> 7-Day Task Velocity
              </h2>
              <p className="text-xs text-nexora-text-muted">
                Tasks created vs completed across all organization projects
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.productivityChart}>
                <defs>
                  <linearGradient id="nexoraCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#5046E5" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#5046E5" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="nexoraCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2078CF" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#2078CF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,124,246,0.12)" />
                <XAxis dataKey="date" stroke="#8E95B8" fontSize={11} />
                <YAxis stroke="#8E95B8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111629',
                    border: '1px solid rgba(139,124,246,0.3)',
                    borderRadius: '12px',
                    color: '#F5F7FF',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#8B7CF6"
                  strokeWidth={2}
                  fill="url(#nexoraCompleted)"
                />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#2078CF"
                  strokeWidth={2}
                  fill="url(#nexoraCreated)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <h2 className="text-base font-semibold text-nexora-text-primary">
            Workflow Stage Distribution
          </h2>
          <p className="mb-4 text-xs text-nexora-text-muted">Live task counts per Kanban stage</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.tasksByStatus}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,124,246,0.12)" />
                <XAxis dataKey="status" stroke="#8E95B8" fontSize={10} />
                <YAxis stroke="#8E95B8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111629',
                    border: '1px solid rgba(139,124,246,0.3)',
                    borderRadius: '12px',
                    color: '#F5F7FF',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Tasks" fill="#5046E5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Bottom Grid: Team Performance, Deadlines, Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <h2 className="mb-4 text-base font-semibold text-nexora-text-primary flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[#F59E0B]" /> Upcoming Deadlines (7 Days)
          </h2>
          {data.upcomingDeadlines.length === 0 ? (
            <p className="text-sm text-nexora-text-muted">No tasks due in the next 7 days.</p>
          ) : (
            <div className="space-y-3">
              {data.upcomingDeadlines.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between rounded-xl border border-nexora-border bg-nexora-elevated/60 px-3.5 py-2.5"
                >
                  <div className="min-w-0 pr-3">
                    <p className="truncate text-sm font-medium text-nexora-text-primary">
                      <span className="mr-1.5 font-mono text-xs text-[#8B7CF6]">{task.code}</span>
                      {task.title}
                    </p>
                    <p className="text-xs text-nexora-text-muted">
                      Due {formatDate(task.dueDate)} · {task.project?.name}
                    </p>
                  </div>
                  <Badge tone={priorityToTone(task.priority)}>{task.priority}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-7">
          <h2 className="mb-4 text-base font-semibold text-nexora-text-primary">
            Team Performance & Workload
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-nexora-border text-nexora-text-muted">
                  <th className="pb-2.5 font-medium">Member</th>
                  <th className="pb-2.5 font-medium">Role</th>
                  <th className="pb-2.5 font-medium text-right">Assigned</th>
                  <th className="pb-2.5 font-medium text-right">Completed</th>
                  <th className="pb-2.5 font-medium text-right">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nexora-border/60">
                {data.teamPerformance.map((m) => (
                  <tr key={m.userId}>
                    <td className="py-2.5 font-medium text-nexora-text-primary">{m.name}</td>
                    <td className="py-2.5">
                      <Badge tone={statusToTone(m.role)}>{m.role}</Badge>
                    </td>
                    <td className="py-2.5 text-right text-nexora-text-secondary">
                      {m.assignedTasks}
                    </td>
                    <td className="py-2.5 text-right text-[#6B9071] font-semibold">
                      {m.completedTasks}
                    </td>
                    <td className="py-2.5 text-right font-mono text-nexora-text-primary">
                      {m.completionRate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Recent Activities */}
      <Card>
        <h2 className="mb-4 text-base font-semibold text-nexora-text-primary flex items-center gap-2">
          <Activity className="h-4 w-4 text-[#2078CF]" /> Recent Audit Activity
        </h2>
        <div className="space-y-3">
          {data.recentActivities.map((log) => (
            <div key={log.id} className="flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar
                  firstName={log.actor?.firstName}
                  lastName={log.actor?.lastName}
                  avatarUrl={log.actor?.avatarUrl}
                  size="sm"
                />
                <p className="truncate text-nexora-text-primary">{log.summary}</p>
              </div>
              <span className="shrink-0 text-xs text-nexora-text-muted">
                {formatRelativeTime(log.createdAt)}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
