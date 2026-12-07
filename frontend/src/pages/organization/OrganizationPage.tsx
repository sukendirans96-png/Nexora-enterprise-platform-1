import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, MailPlus, Plus, Shield, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { usePermissions } from '../../hooks';
import { organizationService } from '../../services';
import type { Role } from '../../types';
import { extractApiError, formatDate } from '../../utils';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input, Select } from '../../components/common/FormFields';
import { Modal } from '../../components/common/Modal';
import { LoadingSkeleton } from '../../components/common/StateViews';

export const OrganizationPage: React.FC = () => {
  const { activeOrganization, refreshUser, switchOrganization } = useAuth();
  const { canManageOrg } = usePermissions();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [newOrgOpen, setNewOrgOpen] = useState(false);
  const [deptModal, setDeptModal] = useState(false);
  const [inviteModal, setInviteModal] = useState(false);

  const [newOrgForm, setNewOrgForm] = useState({ name: '', industry: '', description: '' });
  const [deptForm, setDeptForm] = useState({ name: '', code: '', description: '' });
  const [inviteForm, setInviteForm] = useState({ email: '', role: 'EMPLOYEE' as Role, departmentId: '' });

  const { data: currentOrg, isLoading } = useQuery({
    queryKey: ['organization-current', activeOrganization?.id],
    queryFn: () => organizationService.getCurrent(),
    enabled: Boolean(activeOrganization?.id),
  });

  const [orgName, setOrgName] = useState('');
  const [orgIndustry, setOrgIndustry] = useState('');

  const { data: members } = useQuery({
    queryKey: ['org-members', activeOrganization?.id],
    queryFn: () => organizationService.listMembers(),
    enabled: Boolean(activeOrganization?.id),
  });

  const { data: departments } = useQuery({
    queryKey: ['org-departments', activeOrganization?.id],
    queryFn: () => organizationService.listDepartments(),
    enabled: Boolean(activeOrganization?.id),
  });

  const { data: invitations } = useQuery({
    queryKey: ['org-invitations', activeOrganization?.id],
    queryFn: () => organizationService.listInvitations(),
    enabled: Boolean(activeOrganization?.id) && canManageOrg,
  });

  const createOrgMutation = useMutation({
    mutationFn: () => organizationService.create(newOrgForm),
    onSuccess: async (org) => {
      showToast(`Created organization ${org.name}`, 'success');
      setNewOrgOpen(false);
      setNewOrgForm({ name: '', industry: '', description: '' });
      await refreshUser();
      switchOrganization(org.id);
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const updateOrgMutation = useMutation({
    mutationFn: () =>
      organizationService.updateCurrent({
        name: orgName || currentOrg?.name,
        industry: orgIndustry || currentOrg?.industry,
      }),
    onSuccess: async () => {
      showToast('Organization settings saved', 'success');
      await refreshUser();
      void queryClient.invalidateQueries({ queryKey: ['organization-current'] });
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const createDeptMutation = useMutation({
    mutationFn: () =>
      organizationService.createDepartment({
        name: deptForm.name,
        code: deptForm.code.toUpperCase(),
        description: deptForm.description || undefined,
      }),
    onSuccess: () => {
      showToast('Department added', 'success');
      setDeptModal(false);
      setDeptForm({ name: '', code: '', description: '' });
      void queryClient.invalidateQueries({ queryKey: ['org-departments'] });
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const inviteMutation = useMutation({
    mutationFn: () =>
      organizationService.inviteMember({
        email: inviteForm.email,
        role: inviteForm.role,
        departmentId: inviteForm.departmentId || null,
      }),
    onSuccess: () => {
      showToast('Employee invitation dispatched', 'success');
      setInviteModal(false);
      setInviteForm({ email: '', role: 'EMPLOYEE', departmentId: '' });
      void queryClient.invalidateQueries({ queryKey: ['org-invitations'] });
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  const updateMemberMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: Role }) =>
      organizationService.updateMember(id, { role }),
    onSuccess: () => {
      showToast('Member role updated', 'success');
      void queryClient.invalidateQueries({ queryKey: ['org-members'] });
    },
    onError: (err) => showToast(extractApiError(err), 'error'),
  });

  if (isLoading || !currentOrg) return <LoadingSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-nexora-text-primary">Organization & Governance</h1>
          <p className="text-sm text-nexora-text-muted">
            Manage tenant isolation, departments, employee invitations, and RBAC roles.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setNewOrgOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
            Create Organization
          </Button>
          {canManageOrg && (
            <Button onClick={() => setInviteModal(true)} leftIcon={<MailPlus className="h-4 w-4" />}>
              Invite Employee
            </Button>
          )}
        </div>
      </div>

      {/* Settings & Departments */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6 space-y-4">
          <h2 className="text-base font-semibold text-nexora-text-primary flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#8B7CF6]" /> Workspace Profile
          </h2>
          <Input
            label="Organization Name"
            disabled={!canManageOrg}
            defaultValue={currentOrg.name}
            onChange={(e) => setOrgName(e.target.value)}
          />
          <Input
            label="Industry"
            disabled={!canManageOrg}
            defaultValue={currentOrg.industry ?? ''}
            onChange={(e) => setOrgIndustry(e.target.value)}
          />
          <div className="flex items-center justify-between text-xs text-nexora-text-muted">
            <span>Tenant Slug: {currentOrg.slug}</span>
            <Badge tone="violet">{currentOrg.planTier}</Badge>
          </div>
          {canManageOrg && (
            <Button onClick={() => updateOrgMutation.mutate()} isLoading={updateOrgMutation.isPending}>
              Save Organization Settings
            </Button>
          )}
        </Card>

        <Card className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-nexora-text-primary">Departments</h2>
            {canManageOrg && (
              <Button size="sm" variant="secondary" onClick={() => setDeptModal(true)}>
                Add Department
              </Button>
            )}
          </div>
          <div className="space-y-2.5">
            {(departments ?? []).map((dept) => (
              <div
                key={dept.id}
                className="flex items-center justify-between rounded-xl border border-nexora-border bg-nexora-elevated/50 px-3.5 py-2.5"
              >
                <div>
                  <p className="text-sm font-medium text-nexora-text-primary">
                    <span className="mr-2 font-mono text-xs text-[#8B7CF6]">{dept.code}</span>
                    {dept.name}
                  </p>
                  <p className="text-xs text-nexora-text-muted">
                    {dept._count?.members ?? 0} members · {dept._count?.projects ?? 0} projects
                  </p>
                </div>
                {canManageOrg && (
                  <button
                    type="button"
                    onClick={async () => {
                      await organizationService.deleteDepartment(dept.id);
                      void queryClient.invalidateQueries({ queryKey: ['org-departments'] });
                    }}
                    className="rounded-lg p-1.5 text-nexora-text-muted hover:text-[#EF4444]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Organization Members */}
      <Card>
        <h2 className="mb-4 text-base font-semibold text-nexora-text-primary flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#6B9071]" /> Organization Members & RBAC
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-nexora-border text-xs text-nexora-text-muted">
              <tr>
                <th className="pb-3 font-medium">Member</th>
                <th className="pb-3 font-medium">Department</th>
                <th className="pb-3 font-medium">Role</th>
                <th className="pb-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-nexora-border/60">
              {(members ?? []).map((m) => (
                <tr key={m.id}>
                  <td className="py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar firstName={m.user.firstName} lastName={m.user.lastName} size="sm" />
                      <div>
                        <p className="font-medium text-nexora-text-primary">
                          {m.user.firstName} {m.user.lastName}
                        </p>
                        <p className="text-xs text-nexora-text-muted">{m.user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 text-xs text-nexora-text-secondary">
                    {m.department?.name ?? 'Unassigned'}
                  </td>
                  <td className="py-3">
                    {canManageOrg ? (
                      <Select
                        value={m.role}
                        onChange={(e) =>
                          updateMemberMutation.mutate({ id: m.id, role: e.target.value as Role })
                        }
                        className="w-44 h-8 text-xs"
                        options={[
                          { label: 'Super Admin', value: 'SUPER_ADMIN' },
                          { label: 'Org Admin', value: 'ORG_ADMIN' },
                          { label: 'Project Manager', value: 'PROJECT_MANAGER' },
                          { label: 'Team Leader', value: 'TEAM_LEADER' },
                          { label: 'Employee', value: 'EMPLOYEE' },
                        ]}
                      />
                    ) : (
                      <Badge tone="violet">{m.role}</Badge>
                    )}
                  </td>
                  <td className="py-3 text-xs text-nexora-text-muted">{formatDate(m.joinedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Pending Invitations */}
      {canManageOrg && (invitations?.length ?? 0) > 0 && (
        <Card>
          <h2 className="mb-3 text-base font-semibold text-nexora-text-primary">
            Pending Invitations
          </h2>
          <div className="space-y-2">
            {invitations?.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between rounded-xl border border-nexora-border px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-semibold text-nexora-text-primary">{inv.email}</span>
                  <span className="ml-2 text-nexora-text-muted">Role: {inv.role}</span>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await organizationService.revokeInvitation(inv.id);
                    void queryClient.invalidateQueries({ queryKey: ['org-invitations'] });
                  }}
                >
                  Revoke
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Modals */}
      <Modal isOpen={newOrgOpen} onClose={() => setNewOrgOpen(false)} title="Create New Organization">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createOrgMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Organization Name"
            required
            value={newOrgForm.name}
            onChange={(e) => setNewOrgForm({ ...newOrgForm, name: e.target.value })}
          />
          <Input
            label="Industry"
            value={newOrgForm.industry}
            onChange={(e) => setNewOrgForm({ ...newOrgForm, industry: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setNewOrgOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createOrgMutation.isPending}>
              Create Organization
            </Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={deptModal} onClose={() => setDeptModal(false)} title="Create Department">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createDeptMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Department Name"
            required
            value={deptForm.name}
            onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
          />
          <Input
            label="Code"
            required
            value={deptForm.code}
            onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value.toUpperCase() })}
            placeholder="ENG"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setDeptModal(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createDeptMutation.isPending}>
              Create Department
            </Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={inviteModal} onClose={() => setInviteModal(false)} title="Invite Employee">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            inviteMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Email Address"
            type="email"
            required
            value={inviteForm.email}
            onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
          />
          <Select
            label="Role"
            value={inviteForm.role}
            onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value as Role })}
            options={[
              { label: 'Employee', value: 'EMPLOYEE' },
              { label: 'Team Leader', value: 'TEAM_LEADER' },
              { label: 'Project Manager', value: 'PROJECT_MANAGER' },
              { label: 'Org Admin', value: 'ORG_ADMIN' },
            ]}
          />
          <Select
            label="Department"
            value={inviteForm.departmentId}
            onChange={(e) => setInviteForm({ ...inviteForm, departmentId: e.target.value })}
            options={[
              { label: 'None', value: '' },
              ...(departments ?? []).map((d) => ({ label: d.name, value: d.id })),
            ]}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setInviteModal(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={inviteMutation.isPending}>
              Send Invitation
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
