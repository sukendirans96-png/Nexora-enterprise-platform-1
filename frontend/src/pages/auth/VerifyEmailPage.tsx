import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { authService } from '../../services';
import { extractApiError } from '../../utils';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';

export const VerifyEmailPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>(token ? 'loading' : 'error');
  const [message, setMessage] = useState(
    token ? 'Verifying your email address...' : 'Missing verification token.'
  );

  useEffect(() => {
    if (!token) return;
    authService
      .verifyEmail(token)
      .then(() => {
        setStatus('success');
        setMessage('Your email address has been verified.');
      })
      .catch((err) => {
        setStatus('error');
        setMessage(extractApiError(err, 'Verification link is invalid or expired.'));
      });
  }, [token]);

  return (
    <Card className="p-7 text-center">
      {status === 'success' ? (
        <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-[#6B9071]" />
      ) : (
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-[#F59E0B]" />
      )}
      <h2 className="text-xl font-bold text-nexora-text-primary">Email Verification</h2>
      <p className="mt-2 text-sm text-nexora-text-muted">{message}</p>
      <div className="mt-6">
        <Link to="/login">
          <Button>Continue to Sign In</Button>
        </Link>
      </div>
    </Card>
  );
};
