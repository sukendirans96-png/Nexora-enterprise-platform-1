import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../../services';
import { extractApiError } from '../../utils';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/FormFields';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      await authService.forgotPassword(email);
      setSent(true);
    } catch (err) {
      setErrorMsg(extractApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="p-7">
      <h2 className="text-2xl font-bold text-nexora-text-primary">Reset password</h2>
      <p className="mt-1 text-sm text-nexora-text-muted">
        Enter your account email to receive a secure password reset link.
      </p>

      {sent ? (
        <div className="mt-5 rounded-xl border border-[#6B9071]/40 bg-[#6B9071]/15 p-4 text-sm text-nexora-text-primary">
          If an account exists for <strong>{email}</strong>, reset instructions have been sent.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {errorMsg && (
            <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]">
              {errorMsg}
            </div>
          )}
          <Input
            label="Email Address"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@enterprise.io"
          />
          <Button type="submit" isLoading={isSubmitting} className="w-full">
            Send Reset Link
          </Button>
        </form>
      )}

      <p className="mt-5 text-center text-xs text-nexora-text-muted">
        <Link to="/login" className="text-[#8B7CF6] hover:underline">
          Back to sign in
        </Link>
      </p>
    </Card>
  );
};
