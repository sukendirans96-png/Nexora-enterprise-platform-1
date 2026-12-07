import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Compass } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';

export const NotFoundPage: React.FC = () => (
  <div className="flex min-h-screen items-center justify-center bg-nexora-midnight p-6">
    <Card className="max-w-md p-8 text-center">
      <Compass className="mx-auto mb-3 h-10 w-10 text-[#8B7CF6]" />
      <h1 className="text-2xl font-bold text-nexora-text-primary">404 — Route Not Found</h1>
      <p className="mt-2 text-sm text-nexora-text-muted">
        The workspace resource you requested does not exist or has been relocated.
      </p>
      <Link to="/dashboard" className="mt-5 inline-block">
        <Button>Return to Dashboard</Button>
      </Link>
    </Card>
  </div>
);

export const UnauthorizedPage: React.FC = () => (
  <div className="flex min-h-screen items-center justify-center bg-nexora-midnight p-6">
    <Card className="max-w-md p-8 text-center">
      <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-[#EF4444]" />
      <h1 className="text-2xl font-bold text-nexora-text-primary">403 — Access Denied</h1>
      <p className="mt-2 text-sm text-nexora-text-muted">
        Your current role does not hold sufficient privileges for this action.
      </p>
      <Link to="/dashboard" className="mt-5 inline-block">
        <Button>Return to Dashboard</Button>
      </Link>
    </Card>
  </div>
);
