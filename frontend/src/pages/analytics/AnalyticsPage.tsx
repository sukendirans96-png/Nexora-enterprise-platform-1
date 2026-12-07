import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Download, FileSpreadsheet, FileText } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { analyticsService } from '../../services';
import { extractApiError, formatDate, triggerBlobDownload } from '../../utils';
import { Badge, priorityToTone, statusToTone } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { LoadingSkeleton } from '../../components/common/StateViews';

const PIE_COLORS = ['#5046E5', '#2078CF', '#8B7CF6', '#E97DA6', '#6B9071'];

export const AnalyticsPage: React.FC = () => {
  const { activeOrganization } = useAuth();
  const { showToast } = useToast();
  const [exporting, setExporting] = useState<'csv' | 'pdf' | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['analytics', activeOrganization?.id],
    queryFn: () => analyticsService.getOverview(),
    enabled: Boolean(activeOrganization?.id),
  });

  const handleExportCsv = async () => {
    setExporting('csv');
    try {
      const blob = await analyticsService.exportCsv();
      triggerBlobDownload(blob, 'nexora-analytics.csv');
      showToast('CSV export downloaded', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to export CSV'), 'error');
    } finally {
      setExporting(null);
    }
  };

  const handleExportPdf = async () => {
    setExporting('pdf');
    try {
      const blob = await analyticsService.exportPdf();
      triggerBlobDownload(blob, 'nexora-analytics-report.pdf');
      showToast('PDF executive report downloaded', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to export PDF'), 'error');
    } finally {
      setExporting(null);
    }
  };

  if (isLoading || !data) return <LoadingSkeleton rows={6} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-nexora-text-primary flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-[#8B7CF6]" /> Analytics & Reporting
          </h1>
          <p className="text-sm text-nexora-text-muted">
            Portfolio performance, team workload, overdue analysis, and executive exports.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            isLoading={exporting === 'csv'}
            onClick={handleExportCsv}
            leftIcon={<FileSpreadsheet className="h-4 w-4 text-[#6B9071]" />}
          >
            Export CSV
          </Button>
          <Button
            isLoading={exporting === 'pdf'}
            onClick={handleExportPdf}
            leftIcon={<FileText className="h-4 w-4" />}
          >
            <Download className="h-4 w-4" /> PDF Report
          </Button>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <h2 className="mb-4 text-base font-semibold text-nexora-text-primary">
            Employee Workload & Completion
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.teamPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,124,246,0.12)" />
                <XAxis dataKey="name" stroke="#8E95B8" fontSize={11} />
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
                <Bar dataKey="assignedTasks" name="Assigned" fill="#2078CF" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completedTasks" name="Completed" fill="#6B9071" radius={[4, 4, 0, 0]} />
                <Bar dataKey="overdueTasks" name="Overdue" fill="#EF4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <h2 className="mb-4 text-base font-semibold text-nexora-text-primary">
            Task Priority Breakdown
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.tasksByPriority}
                  dataKey="count"
                  nameKey="priority"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={95}
                  paddingAngle={4}
                >
                  {data.tasksByPriority.map((_entry, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111629',
                    border: '1px solid rgba(139,124,246,0.3)',
                    borderRadius: '12px',
                    color: '#F5F7FF',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Project Performance Table */}
      <Card>
        <h2 className="mb-4 text-base font-semibold text-nexora-text-primary">
          Project Performance & Overdue Analysis
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-nexora-border text-xs text-nexora-text-muted">
              <tr>
                <th className="pb-3 font-medium">Project</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium">Priority</th>
                <th className="pb-3 font-medium text-right">Tasks</th>
                <th className="pb-3 font-medium text-right">Completed</th>
                <th className="pb-3 font-medium text-right">Overdue</th>
                <th className="pb-3 font-medium text-right">Progress</th>
                <th className="pb-3 font-medium text-right">Deadline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-nexora-border/60">
              {data.projectPerformance.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 font-medium text-nexora-text-primary">
                    <span className="mr-2 font-mono text-xs text-[#8B7CF6]">{p.key}</span>
                    {p.name}
                  </td>
                  <td className="py-3">
                    <Badge tone={statusToTone(p.status)}>{p.status}</Badge>
                  </td>
                  <td className="py-3">
                    <Badge tone={priorityToTone(p.priority)}>{p.priority}</Badge>
                  </td>
                  <td className="py-3 text-right">{p.totalTasks}</td>
                  <td className="py-3 text-right text-[#6B9071] font-semibold">{p.completedTasks}</td>
                  <td className="py-3 text-right text-[#EF4444] font-semibold">{p.overdueTasks}</td>
                  <td className="py-3 text-right font-mono">{p.progress}%</td>
                  <td className="py-3 text-right text-xs text-nexora-text-muted">
                    {formatDate(p.deadline)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
