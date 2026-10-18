import React from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/lib/auth-context';
import { canUserAccessModule, MODULE_REGISTRY } from '@/lib/team-access-service';
import { Lock, ShieldAlert, ArrowLeft, Home, Sparkles } from 'lucide-react';
import { Button } from './Button';

interface ModuleGuardProps {
  moduleKey: string;
  children: React.ReactNode;
}

export function ModuleGuard({ moduleKey, children }: ModuleGuardProps) {
  const { user, switchDemoRole } = useAuth();
  const [, setLocation] = useLocation();

  // If user is owner or allowed, render children directly
  const hasAccess = canUserAccessModule(user, moduleKey);

  if (hasAccess) {
    return <>{children}</>;
  }

  // Find module details
  const moduleInfo = MODULE_REGISTRY.find((m) => m.key === moduleKey);
  const moduleTitle = moduleInfo?.name || moduleKey.replace('_', ' ').toUpperCase();

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-[#E5E7EB] rounded-xl p-8 text-center space-y-5 shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7 stroke-[1.75]" />
        </div>

        <div className="space-y-1.5">
          <h2 className="text-xl font-semibold text-[#111827] tracking-tight">
            Access Restricted
          </h2>
          <p className="text-xs text-[#6B7280] leading-relaxed">
            Your active employee account ({user?.name} · <strong className="text-[#111827]">{user?.roleTitle}</strong>) does not have permission to view the <strong className="text-[#111827]">{moduleTitle}</strong> module.
          </p>
        </div>

        <div className="p-3 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg text-xs text-left space-y-1 text-[#4B5563]">
          <div className="flex items-center gap-1.5 font-medium text-[#111827]">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
            <span>Role-Based Access Control</span>
          </div>
          <p className="text-[11px] text-[#6B7280]">
            Permissions are set by the business owner. To request access to this module, please contact your store manager or Sayed Siyam.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2 border-t border-[#E5E7EB]">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLocation('/shop-dashboard')}
            leftIcon={<Home className="w-3.5 h-3.5" />}
          >
            Dashboard
          </Button>

          {user?.role !== 'OWNER' && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => switchDemoRole('OWNER')}
              leftIcon={<Sparkles className="w-3.5 h-3.5" />}
            >
              Switch to Owner View
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
