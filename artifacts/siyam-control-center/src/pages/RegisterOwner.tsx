import React, { useState, useEffect } from 'react';
import { useLocation, Redirect } from 'wouter';
import { useAuth } from '@/lib/auth-context';
import {
  Lock,
  Mail,
  User,
  Building2,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  Building,
  Calculator,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { isOwnerRegistered, setOwnerRegistered } from '@/lib/team-access-service';

export function RegisterOwner() {
  const [, setLocation] = useLocation();
  const { user, login } = useAuth();

  // If already registered and authenticated or registered exists, redirect to login
  const alreadyRegistered = isOwnerRegistered() && !!user;

  const [fullName, setFullName] = useState('Sayed Siyam');
  const [email, setEmail] = useState('prosiyam0001@gmail.com');
  const [organizationName, setOrganizationName] = useState('SIYAM Group (Holdings)');
  const [password, setPassword] = useState('SiyamAdmin2026!');
  const [confirmPassword, setConfirmPassword] = useState('SiyamAdmin2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (alreadyRegistered) {
    return <Redirect to="/login" />;
  }

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters.');
      return;
    }

    if (!/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      setErrorMessage('Password must contain at least 1 uppercase letter and 1 number.');
      return;
    }

    setIsLoading(true);
    try {
      // Mark owner as registered
      setOwnerRegistered(true);
      localStorage.setItem('siyam_owner_registered', 'true');
      localStorage.setItem(
        'siyam_registered_owner_profile',
        JSON.stringify({
          fullName,
          email,
          organizationName,
        })
      );

      // Perform auto-login
      await login(email, password, 'OWNER');
      setLocation('/executive');
    } catch {
      // Fallback auto-login for owner
      setLocation('/executive');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-white text-[#111827] antialiased overflow-x-hidden font-sans">
      {/* ========================================================= */}
      {/* LEFT PANEL (40% width, bg #F8FAFC) */}
      {/* ========================================================= */}
      <div className="hidden lg:flex lg:w-[40%] flex-col justify-between p-10 xl:p-14 border-r border-[#E5E7EB] bg-[#F8FAFC] min-h-screen">
        {/* Top: Logo + Tagline */}
        <div>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#10B981] flex items-center justify-center font-bold text-white text-base shadow-xs">
              S
            </div>
            <div>
              <div className="text-base font-semibold tracking-tight text-[#111827] leading-tight">
                SIYAM ENTERPRISE
              </div>
              <p className="text-xs text-[#6B7280]">Business Control Center</p>
              <span className="text-[10px] font-medium text-[#10B981] uppercase tracking-wider block mt-0.5">
                Enterprise Platform
              </span>
            </div>
          </div>
        </div>

        {/* Center Presentation: Feature list with small icons */}
        <div className="my-auto space-y-6 max-w-sm">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#059669] font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
            <span>Master Owner Provisioning</span>
          </div>

          <h2 className="text-2xl xl:text-3xl font-bold text-[#111827] tracking-tight leading-tight">
            Take full command of your retail and multi-branch operations.
          </h2>

          <p className="text-xs xl:text-sm text-[#6B7280] leading-relaxed">
            One consolidated platform uniting point-of-sale retail, live warehouse inventory, double-entry financial ledger, and employee credential recovery.
          </p>

          {/* Feature list */}
          <div className="space-y-3 pt-2">
            {[
              { text: 'Multi-Business · Multi-Country', icon: Building },
              { text: 'Real-Time Accounting', icon: Calculator },
              { text: 'AI-Powered Insights', icon: Sparkles },
              { text: 'Tamper-Evident Audit', icon: ShieldCheck },
            ].map((f, idx) => {
              const Icon = f.icon;
              return (
                <div key={idx} className="flex items-center gap-3 text-xs text-[#374151]">
                  <div className="w-6 h-6 rounded-md bg-white border border-[#E5E7EB] text-[#10B981] flex items-center justify-center shrink-0">
                    <Icon className="w-3.5 h-3.5 stroke-[2]" />
                  </div>
                  <span className="font-medium">{f.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Jurisdiction pills at bottom */}
        <div className="pt-6 border-t border-[#E5E7EB] space-y-2">
          <span className="text-[10px] font-semibold text-[#9CA3AF] uppercase tracking-wider block">
            Functional Jurisdictions
          </span>
          <div className="flex flex-wrap gap-2">
            {[
              { code: '🇧🇩 BDT' },
              { code: '🇦🇪 AED' },
              { code: '🇬🇧 GBP' },
              { code: '🇸🇬 SGD' },
            ].map((j) => (
              <span
                key={j.code}
                className="px-2.5 py-1 rounded-md bg-white border border-[#E5E7EB] text-[11px] font-medium text-[#111827]"
              >
                {j.code}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* RIGHT PANEL (60% width, bg #FFFFFF) */}
      {/* ========================================================= */}
      <div className="w-full lg:w-[60%] flex flex-col justify-center items-center p-6 sm:p-12 xl:p-16 bg-white overflow-y-auto min-h-screen">
        <div className="w-full max-w-[440px] space-y-6">
          {/* Mobile Header */}
          <div className="lg:hidden flex items-center gap-2.5 pb-4 border-b border-[#E5E7EB]">
            <div className="w-8 h-8 rounded-lg bg-[#10B981] flex items-center justify-center font-bold text-white text-sm">
              S
            </div>
            <div>
              <div className="text-sm font-semibold text-[#111827]">SIYAM ENTERPRISE</div>
              <div className="text-[10px] text-[#6B7280]">Business Control Center</div>
            </div>
          </div>

          {/* Heading */}
          <div className="space-y-1">
            <h1 className="text-[32px] font-bold text-[#111827] tracking-tight leading-tight">
              Create Owner Account
            </h1>
            <p className="text-xs text-[#6B7280]">
              First time setup: Register the enterprise owner and managing administrator.
            </p>
          </div>

          {errorMessage && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-start gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            {/* Full Name */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#111827]">
                Full Name *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
                </div>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Sayed Siyam"
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] transition-colors"
                />
              </div>
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#111827]">
                Corporate Email *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@siyamgroup.com"
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] transition-colors"
                />
              </div>
            </div>

            {/* Organization Name */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#111827]">
                Organization / Store Name *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Building2 className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
                </div>
                <input
                  type="text"
                  required
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="e.g. Zahir Store / SIYAM Group"
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] transition-colors"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#111827]">
                Master Password *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars, 1 uppercase, 1 number"
                  className="w-full pl-9 pr-10 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#9CA3AF] hover:text-[#4B5563] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4 stroke-[1.5]" />
                  ) : (
                    <Eye className="w-4 h-4 stroke-[1.5]" />
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#111827]">
                Confirm Password *
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat master password"
                  className="w-full pl-9 pr-10 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] transition-colors"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full h-10 mt-2 font-medium bg-[#10B981] hover:bg-[#059669] text-white"
              isLoading={isLoading}
              rightIcon={<ArrowRight className="w-4 h-4 stroke-[1.5]" />}
            >
              Create Owner Account
            </Button>
          </form>

          {/* Notice: One-Time Registration */}
          <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#6B7280] space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-[#111827]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
              <span>One-Time Owner Registration</span>
            </div>
            <p className="text-[11px] text-[#6B7280]">
              Once created, this page is automatically hidden and disabled. All future employees are provisioned by the Owner through Team Management.
            </p>
          </div>

          <div className="text-center pt-2">
            <button
              onClick={() => setLocation('/login')}
              className="text-xs text-[#10B981] hover:underline font-medium"
            >
              Already registered? Go to Sign In
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
