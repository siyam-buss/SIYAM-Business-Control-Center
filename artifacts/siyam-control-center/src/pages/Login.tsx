import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/lib/auth-context';
import {
  Lock,
  Mail,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  Building,
  Calculator,
  Sparkles,
  ShieldCheck,
  X,
  HelpCircle,
  UserCheck,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { getFirstAllowedRouteForUser, isOwnerRegistered } from '@/lib/team-access-service';

export function Login() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();

  const [email, setEmail] = useState('prosiyam0001@gmail.com');
  const [password, setPassword] = useState('SiyamAdmin2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState<string | null>(null);
  const [showForgotModal, setShowForgotModal] = useState(false);

  // Check for session expiry notice on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const notice = sessionStorage.getItem('siyam_auth_message');
      if (notice) {
        setSessionExpiredNotice(notice);
        sessionStorage.removeItem('siyam_auth_message');
      }
    }
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await login(email, password);
      if (res && res.user) {
        // Redirect to FIRST allowed module based on employee / owner role
        const targetRoute = getFirstAllowedRouteForUser(res.user);
        setLocation(targetRoute);
      } else {
        setLocation('/executive');
      }
    } catch {
      // Flow 2 & Flow 4 Requirement: Never reveal which credential is wrong
      setErrorMessage('Invalid credentials');
    } finally {
      setIsLoading(false);
    }
  };

  // Quick fill helper for testing different personas
  const handleQuickFill = (testEmail: string, testPass: string) => {
    setEmail(testEmail);
    setPassword(testPass);
    setErrorMessage(null);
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

        {/* Center Presentation: Feature list with small icons + text */}
        <div className="my-auto space-y-6 max-w-sm">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#059669] font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
            <span>Multi-Business Control Operating System</span>
          </div>

          <h2 className="text-2xl xl:text-3xl font-bold text-[#111827] tracking-tight leading-tight">
            Unified Commerce, General Ledger & Multi-Branch Network.
          </h2>

          <p className="text-xs xl:text-sm text-[#6B7280] leading-relaxed">
            Consolidated operating system uniting multi-branch retail, point-of-sale billing, live stock inventory, and owner-managed employee access.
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

        {/* Jurisdiction pills at bottom: [🇧🇩 BDT] [🇦🇪 AED] [🇬🇧 GBP] [🇸🇬 SGD] */}
        <div className="pt-6 border-t border-[#E5E7EB] space-y-2">
          <span className="text-[10px] font-semibold text-[#9CA3AF] uppercase tracking-wider block">
            Functional Currencies & Jurisdictions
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
        <div className="w-full max-w-[400px] space-y-6">
          {/* Mobile Brand Heading */}
          <div className="lg:hidden flex items-center gap-2.5 pb-4 border-b border-[#E5E7EB]">
            <div className="w-8 h-8 rounded-lg bg-[#10B981] flex items-center justify-center font-bold text-white text-sm">
              S
            </div>
            <div>
              <div className="text-sm font-semibold text-[#111827]">SIYAM ENTERPRISE</div>
              <div className="text-[10px] text-[#6B7280]">Business Control Center</div>
            </div>
          </div>

          {/* Centered Login Card Header */}
          <div className="space-y-1">
            <h1 className="text-[32px] font-bold text-[#111827] tracking-tight leading-tight">
              Sign In
            </h1>
            <p className="text-xs text-[#6B7280]">
              Access your business dashboard
            </p>
          </div>

          {/* Session Expired Alert */}
          {sessionExpiredNotice && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>{sessionExpiredNotice}</span>
            </div>
          )}

          {/* Invalid credentials Alert */}
          {errorMessage && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
              <span className="font-medium">{errorMessage}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            {/* Email input with mail icon */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#111827]">
                Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@siyamgroup.com"
                  required
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] transition-colors"
                />
              </div>
            </div>

            {/* Password input with lock icon + eye toggle */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#111827]">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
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

            {/* Options: Remember device + Forgot password? */}
            <div className="flex items-center justify-between text-xs pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer text-[#6B7280] select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-[#E5E7EB] text-[#10B981] focus:ring-[#10B981]"
                />
                Remember this device
              </label>
              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="text-[#10B981] hover:underline cursor-pointer font-medium"
              >
                Forgot password?
              </button>
            </div>

            {/* Sign In mint green button (full width) */}
            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full h-10 mt-2 font-medium bg-[#10B981] hover:bg-[#059669] text-white"
              isLoading={isLoading}
              rightIcon={<ArrowRight className="w-4 h-4 stroke-[1.5]" />}
            >
              Sign In
            </Button>
          </form>

          {/* Divider: "New employee?" */}
          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E5E7EB]" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-2 text-[#9CA3AF] font-medium">New employee?</span>
            </div>
          </div>

          {/* Bottom text: "Your business owner creates your account. Contact them for credentials." */}
          <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-center text-xs text-[#6B7280]">
            Your business owner creates your account. Contact them for credentials.
          </div>

          {/* Quick Demo Credentials Bar (Convenience for Testing) */}
          <div className="pt-2 border-t border-[#E5E7EB] space-y-1.5">
            <span className="text-[10px] font-semibold text-[#9CA3AF] uppercase tracking-wider block text-center">
              Quick Test Personas
            </span>
            <div className="flex flex-wrap justify-center gap-1.5">
              <button
                type="button"
                onClick={() => handleQuickFill('prosiyam0001@gmail.com', 'SiyamAdmin2026!')}
                className="px-2 py-1 text-[11px] font-medium bg-[#F1F5F9] hover:bg-[#ECFDF5] hover:text-[#059669] rounded border border-[#E2E8F0] text-[#475569] transition-colors"
                title="Log in as Managing Director / Owner"
              >
                Owner
              </button>
              <button
                type="button"
                onClick={() => handleQuickFill('anika.pos@siyamgroup.com', 'Cashier123!')}
                className="px-2 py-1 text-[11px] font-medium bg-[#F1F5F9] hover:bg-[#ECFDF5] hover:text-[#059669] rounded border border-[#E2E8F0] text-[#475569] transition-colors"
                title="Log in as Cashier (redirects to /sales/new)"
              >
                Cashier
              </button>
              <button
                type="button"
                onClick={() => handleQuickFill('karim.branch@siyamgroup.com', 'Manager123!')}
                className="px-2 py-1 text-[11px] font-medium bg-[#F1F5F9] hover:bg-[#ECFDF5] hover:text-[#059669] rounded border border-[#E2E8F0] text-[#475569] transition-colors"
                title="Log in as Branch Manager (redirects to /shop-dashboard)"
              >
                Manager
              </button>
              <button
                type="button"
                onClick={() => handleQuickFill('zakir.fleet@siyamgroup.com', 'Driver123!')}
                className="px-2 py-1 text-[11px] font-medium bg-[#F1F5F9] hover:bg-[#ECFDF5] hover:text-[#059669] rounded border border-[#E2E8F0] text-[#475569] transition-colors"
                title="Log in as Driver (redirects to /delivery)"
              >
                Driver
              </button>
              <button
                type="button"
                onClick={() => handleQuickFill('rahim.mgr@siyamgroup.com', 'Account123!')}
                className="px-2 py-1 text-[11px] font-medium bg-[#F1F5F9] hover:bg-[#ECFDF5] hover:text-[#059669] rounded border border-[#E2E8F0] text-[#475569] transition-colors"
                title="Log in as Accountant (redirects to /accounting)"
              >
                Accountant
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* FLOW 8: FORGOT PASSWORD MODAL */}
      {/* ========================================================= */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs">
          <div className="bg-white border border-[#E5E7EB] rounded-xl max-w-sm w-full p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[#10B981]" />
                <h3 className="text-sm font-semibold text-[#111827]">Password Reset Assistance</h3>
              </div>
              <button
                onClick={() => setShowForgotModal(false)}
                className="text-[#9CA3AF] hover:text-[#4B5563] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-[#4B5563]">
              <div className="p-3 bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg text-[#059669] space-y-1">
                <span className="font-semibold block">Employee Credentials:</span>
                <p>Your business owner can reset your password. Contact them.</p>
              </div>

              <div className="p-3 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg text-[#6B7280] space-y-1">
                <span className="font-semibold text-[#111827] block">Business Owner Recovery:</span>
                <p>
                  To reset master owner credentials, contact system support or verify via master security keys.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-[#E5E7EB]">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setShowForgotModal(false)}
              >
                Understood
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
