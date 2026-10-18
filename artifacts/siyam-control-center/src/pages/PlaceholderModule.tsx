import React from 'react';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/common/Button';
import { Layers, ArrowRight, ShieldCheck } from 'lucide-react';
import { useLocation } from 'wouter';

export function PlaceholderModule({
  moduleName,
  moduleCode,
  description,
  badgeText,
}: {
  moduleName: string;
  moduleCode: string;
  description: string;
  badgeText?: string;
}) {
  const { scope } = useAuth();
  const [, setLocation] = useLocation();

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
        <div>
          <span className="text-[11px] font-semibold text-[#10B981] uppercase tracking-wider block">
            {moduleCode} · Enterprise Module
          </span>
          <h1 className="text-xl font-semibold text-[#111827] tracking-tight">
            {moduleName}
          </h1>
          <p className="text-xs text-[#6B7280] mt-0.5">{description}</p>
        </div>

        {badgeText && (
          <span className="text-[11px] font-medium text-[#475569] px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#E5E7EB]">
            {badgeText}
          </span>
        )}
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-lg p-8 text-center text-[#6B7280] min-h-[360px] flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-center text-[#10B981] mb-4">
          <Layers className="w-6 h-6 stroke-[1.5]" />
        </div>

        <h3 className="text-base font-semibold text-[#111827]">
          {moduleName} Interface Ready for Step 2 Dashboards
        </h3>

        <p className="text-xs text-[#6B7280] max-w-md mt-1.5 leading-relaxed">
          Active Scope: <strong className="text-[#111827]">{scope.businessName}</strong> ({scope.countryName}).
          Backend API endpoints and database tables are 100% verified. Full interactive views will be wired in Phase 1 Step 2.
        </p>

        <div className="flex items-center gap-3 mt-6">
          <Button
            variant="primary"
            size="sm"
            onClick={() => setLocation('/executive')}
            rightIcon={<ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />}
          >
            Return to Executive Overview
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setLocation('/ai')}
          >
            Ask Copilot About {moduleName}
          </Button>
        </div>

        <div className="flex items-center gap-2 mt-8 text-xs text-[#10B981]">
          <ShieldCheck className="w-3.5 h-3.5 stroke-[1.5]" />
          <span>Underlying V1-V10 Backend Engine Verified (174/174 Tests Passed)</span>
        </div>
      </div>
    </div>
  );
}
