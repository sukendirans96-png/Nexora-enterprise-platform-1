import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { extractApiError } from '../../utils';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/FormFields';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get('invite') || '';

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      await register({
        firstName,
        lastName,
        email,
        password,
        ...(inviteToken ? { invitationToken: inviteToken } : { organizationName }),
      });
      showToast('Account & workspace created successfully', 'success');
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Registration failed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="p-7">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-nexora-text-primary">Create your account</h2>
        <p className="mt-1 text-sm text-nexora-text-muted">
          {inviteToken
            ? 'Complete registration to accept your organization invitation.'
            : 'Launch a dedicated multi-tenant workspace in seconds.'}
        </p>
      </div>

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-3 text-xs text-[#FCA5A5]">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="First Name"
            required
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="Jordan"
          />
          <Input
            label="Last Name"
            required
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder="Reyes"
          />
        </div>
        <Input
          label="Work Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="jordan@company.com"
        />
        {!inviteToken && (
          <Input
            label="Organization Name"
            required
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            placeholder="Acme Cloud Engineering"
          />
        )}
        <Input
          label="Password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Min 8 chars, upper, lower & digit"
        />

        <Button type="submit" isLoading={isSubmitting} className="w-full" size="lg">
          Create Workspace Account
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-nexora-text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-[#8B7CF6] hover:underline">
          Sign in
        </Link>
      </p>
    </Card>
  );
};
