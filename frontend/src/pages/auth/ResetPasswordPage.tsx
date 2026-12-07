import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authService } from '../../services';
import { useToast } from '../../contexts/ToastContext';
import { extractApiError } from '../../utils';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/FormFields';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [token, setToken] = useState(searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      await authService.resetPassword(token, password);
      showToast('Password updated. Please sign in.', 'success');
      navigate('/login');
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Reset failed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="p-7">
      <h2 className="text-2xl font-bold text-nexora-text-primary">Set new password</h2>
      <p className="mt-1 text-sm text-nexora-text-muted">
        Provide your reset token and choose a strong new password.
      </p>

      {errorMsg && (
        <div className="mt-4 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <Input
          label="Reset Token"
          required
          value={token}
          onChange={(e) => setToken(e.target.value)}
        />
        <Input
          label="New Password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Min 8 chars, upper, lower & digit"
        />
        <Button type="submit" isLoading={isSubmitting} className="w-full">
          Update Password
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-nexora-text-muted">
        <Link to="/login" className="text-[#8B7CF6] hover:underline">
          Back to sign in
        </Link>
      </p>
    </Card>
  );
};
