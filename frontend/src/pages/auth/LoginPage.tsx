import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { extractApiError } from '../../utils';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/FormFields';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      await login(email, password);
      showToast('Welcome back to NEXORA', 'success');
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Unable to sign in'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="p-7">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-nexora-text-primary">Sign in to NEXORA</h2>
        <p className="mt-1 text-sm text-nexora-text-muted">
          Access your enterprise workspace and project telemetry.
        </p>
      </div>

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-3 text-xs text-[#FCA5A5]">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Work Email"
          type="email"
          required
          placeholder="elena.vance@nexora.io"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="Password"
          type="password"
          required
          placeholder="••••••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <div className="flex items-center justify-between text-xs">
          <Link to="/forgot-password" className="text-[#8B7CF6] hover:underline">
            Forgot password?
          </Link>
          <span className="inline-flex items-center gap-1 text-nexora-text-muted">
            <Lock className="h-3 w-3" /> TLS + JWT Rotation
          </span>
        </div>

        <Button type="submit" isLoading={isSubmitting} className="w-full" size="lg">
          Sign In
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

      <div className="mt-5 rounded-xl border border-nexora-border bg-nexora-elevated/60 p-3.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-nexora-text-secondary flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 text-[#8B7CF6]" /> Seeded Demo Account
          </span>
          <button
            type="button"
            onClick={() => {
              setEmail('elena.vance@nexora.io');
              setPassword('NexoraDemo!2026');
            }}
            className="font-medium text-[#8B7CF6] hover:underline"
          >
            Fill Demo Credentials
          </button>
        </div>
        <p className="mt-1 text-[11px] text-nexora-text-muted">
          elena.vance@nexora.io · NexoraDemo!2026 (ORG_ADMIN)
        </p>
      </div>

      <p className="mt-6 text-center text-xs text-nexora-text-muted">
        New to NEXORA?{' '}
        <Link to="/register" className="font-semibold text-[#8B7CF6] hover:underline">
          Create an enterprise workspace
        </Link>
      </p>
    </Card>
  );
};
