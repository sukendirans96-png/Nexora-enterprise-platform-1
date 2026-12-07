import React from 'react';
import { Outlet } from 'react-router-dom';
import { ShieldCheck, Sparkles, Layers } from 'lucide-react';
import { NexoraLogo } from '../components/common/NexoraLogo';

export const AuthLayout: React.FC = () => {
  return (
    <div className="grid min-h-screen bg-nexora-midnight nexora-ambient-bg lg:grid-cols-12">
      {/* Left Enterprise Showcase Panel */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between border-r border-nexora-border bg-gradient-to-b from-[#1E1B4B]/60 via-[#0B0F1A] to-[#0B0F1A] p-10">
        <NexoraLogo size="lg" />

        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#8B7CF6]/30 bg-[#5046E5]/15 px-3 py-1 text-xs font-medium text-[#C7C1FF]">
            <Sparkles className="h-3.5 w-3.5 text-[#8B7CF6]" />
            Enterprise Workflow & Project Intelligence
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-[#F5F7FF] leading-tight">
            Orchestrate complex portfolios with zero-trust precision.
          </h1>
          <p className="text-sm text-[#C7C1FF]/85 leading-relaxed">
            NEXORA unifies multi-tenant organizations, real-time Kanban execution, automated
            analytics, and Gemini-powered delivery intelligence inside one cohesive platform.
          </p>

          <div className="grid gap-3 pt-2">
            <div className="nexora-card-depth flex items-start gap-3 rounded-xl p-3.5">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#6B9071]" />
              <div>
                <p className="text-xs font-semibold text-[#F5F7FF]">Strict Tenant Isolation & RBAC</p>
                <p className="text-[11px] text-[#C7C1FF]/75">
                  5-tier role enforcement across every REST endpoint and Socket room.
                </p>
              </div>
            </div>
            <div className="nexora-card-depth flex items-start gap-3 rounded-xl p-3.5">
              <Layers className="h-5 w-5 shrink-0 text-[#2078CF]" />
              <div>
                <p className="text-xs font-semibold text-[#F5F7FF]">Real-Time Delivery Telemetry</p>
                <p className="text-[11px] text-[#C7C1FF]/75">
                  Live drag-and-drop Kanban sync, BullMQ deadline alerts, and CSV/PDF reporting.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-nexora-text-muted">
          © {new Date().getFullYear()} NEXORA Enterprise Platform. Engineered for reliability.
        </p>
      </div>

      {/* Right Auth Form Container */}
      <div className="flex items-center justify-center p-6 lg:col-span-7">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <NexoraLogo size="md" />
          </div>
          <Outlet />
        </div>
      </div>
    </div>
  );
};
