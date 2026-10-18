import React, { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/common/Button';
import {
  Calendar,
  ChevronDown,
  Download,
  Plus,
  MoreHorizontal,
  MoreVertical,
  TrendingUp,
  TrendingDown,
  Eye,
  Users,
  MousePointer,
  ShoppingBag,
  Store,
  Boxes,
  Truck,
  ShieldCheck,
  Sparkles,
  Maximize2,
  Headphones,
  Watch,
  Smartphone,
  Zap,
  Star,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { useLocation } from 'wouter';

// Chart Data matching reference Shoppers timeline
const PROFIT_CHART_DATA = [
  { date: '1 Jan', amount: 4800 },
  { date: '4 Jan', amount: 4200 },
  { date: '8 Jan', amount: 8900 },
  { date: '11 Jan', amount: 7600 },
  { date: '15 Jan', amount: 6100 },
  { date: '18 Jan', amount: 10400 },
  { date: '22 Jan', amount: 12200 },
  { date: '25 Jan', amount: 9800 },
  { date: '29 Jan', amount: 13900 },
];

// Most Active Day Bar Data (Sun - Sat)
const MOST_ACTIVE_DAYS = [
  { day: 'Sun', value: 3200, isPeak: false },
  { day: 'Mon', value: 4100, isPeak: false },
  { day: 'Tue', value: 8162, isPeak: true }, // Highlighted peak
  { day: 'Wed', value: 4900, isPeak: false },
  { day: 'Thu', value: 3800, isPeak: false },
  { day: 'Fri', value: 5600, isPeak: false },
  { day: 'Sat', value: 5100, isPeak: false },
];

// Best Selling Products matching reference table
const BEST_SELLING_PRODUCTS = [
  {
    id: '#83009',
    name: 'Hybrid Active Noise Cancelling Headphone',
    icon: Headphones,
    sold: '2,310 sold',
    revenue: '৳124,839',
    rating: '5.0',
  },
  {
    id: '#83001',
    name: 'Casio G-Shock Rugged Solar Edition',
    icon: Watch,
    sold: '1,230 sold',
    revenue: '৳92,662',
    rating: '4.8',
  },
  {
    id: '#83004',
    name: 'Samsung Galaxy S25 Ultra 5G (512GB)',
    icon: Smartphone,
    sold: '812 sold',
    revenue: '৳74,048',
    rating: '4.7',
  },
  {
    id: '#83007',
    name: 'Anker Nano 65W Fast GaN Dual Charger',
    icon: Zap,
    sold: '640 sold',
    revenue: '৳58,210',
    rating: '4.9',
  },
];

// Semi-circular speedometer gauge matching reference
function RepeatRateGauge({ percent = 68 }: { percent?: number }) {
  const totalTicks = 28;
  const activeTicks = Math.round((percent / 100) * totalTicks);

  return (
    <div className="relative flex flex-col items-center justify-center pt-2">
      <svg viewBox="0 0 200 120" className="w-48 h-28 overflow-visible">
        {Array.from({ length: totalTicks }).map((_, i) => {
          // Angle from 180 (left) to 0 (right)
          const angleDeg = 180 - (i / (totalTicks - 1)) * 180;
          const angleRad = (angleDeg * Math.PI) / 180;
          const radiusOuter = 82;
          const radiusInner = 68;

          const x1 = 100 + radiusInner * Math.cos(angleRad);
          const y1 = 105 - radiusInner * Math.sin(angleRad);
          const x2 = 100 + radiusOuter * Math.cos(angleRad);
          const y2 = 105 - radiusOuter * Math.sin(angleRad);

          const isActive = i < activeTicks;

          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isActive ? '#10B981' : '#E5E7EB'}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          );
        })}
      </svg>

      <div className="absolute top-12 flex flex-col items-center">
        <span className="text-3xl font-bold text-[#111827] tracking-tight tabular-nums">
          {percent}%
        </span>
        <span className="text-[11px] text-[#6B7280] font-normal mt-0.5">
          On track for 80% target
        </span>
      </div>

      <button className="mt-2 text-xs font-medium px-4 py-1.5 rounded-md border border-[#E5E7EB] hover:bg-[#F8FAFC] text-[#111827] transition-colors">
        Show details
      </button>
    </div>
  );
}

// 3D Glossy Sphere for AI Assistant Card
function GlossySphere3D() {
  return (
    <div className="relative w-28 h-28 flex items-center justify-center mx-auto">
      {/* Soft blurred ambient floor shadow */}
      <div className="absolute bottom-1 w-20 h-4 bg-[#1E3A8A]/15 rounded-full blur-md" />

      {/* SVG 3D Glossy Ball */}
      <svg viewBox="0 0 100 100" className="w-24 h-24 drop-shadow-sm">
        <defs>
          <radialGradient id="sphereGrad" cx="35%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="25%" stopColor="#3B82F6" />
            <stop offset="65%" stopColor="#1D4ED8" />
            <stop offset="100%" stopColor="#0F172A" />
          </radialGradient>
          <radialGradient id="specularGlow" cx="32%" cy="28%" r="30%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Sphere body */}
        <circle cx="50" cy="50" r="44" fill="url(#sphereGrad)" />

        {/* Glossy specular highlight */}
        <circle cx="50" cy="50" r="44" fill="url(#specularGlow)" />
      </svg>
    </div>
  );
}

export function ExecutiveDashboard() {
  const { scope } = useAuth();
  const [, setLocation] = useLocation();
  const [selectedPeriod, setSelectedPeriod] = useState('Last 30 days');
  const [isDrilldownOpen, setIsDrilldownOpen] = useState(false);

  return (
    <div className="space-y-4 pb-8">
      {/* TOP HEADER: Dashboard title + Date filter + Actions (Exact Shoppers reference) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1 pb-2">
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-bold text-[#111827] tracking-tight">
            Dashboard
          </h1>

          {/* 3-Dot Drill-down Menu for Owner */}
          <div className="relative">
            <button
              onClick={() => setIsDrilldownOpen(!isDrilldownOpen)}
              className="p-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-[#6B7280] hover:text-[#111827] transition-colors cursor-pointer shadow-2xs"
              title="Drill-down to Business Shop Dashboard"
            >
              <MoreVertical className="w-4 h-4 stroke-[2]" />
            </button>

            {isDrilldownOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setIsDrilldownOpen(false)} />
                <div className="absolute left-0 top-full mt-1.5 w-64 bg-white border border-[#E5E7EB] rounded-xl shadow-lg p-2 z-40 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-2.5 py-1.5 border-b border-[#E5E7EB]">
                    <span className="text-[10px] font-bold text-[#9CA3AF] uppercase tracking-wider block">
                      Shop Dashboard Drill-Down
                    </span>
                    <span className="text-xs text-[#6B7280]">
                      Open Zahir Store UI for any entity
                    </span>
                  </div>
                  <div className="space-y-0.5 pt-1">
                    {[
                      { key: 'mobile', name: 'SIYAM Mobile & Electronics', icon: Smartphone, tag: 'Retail' },
                      { key: 'agro', name: 'SIYAM Agro & Organic Farms', icon: Boxes, tag: 'Agro' },
                      { key: 'mill', name: 'SIYAM Auto Rice Mill', icon: Store, tag: 'Mill' },
                      { key: 'distribution', name: 'SIYAM Wholesale & Distribution', icon: Boxes, tag: 'B2B' },
                      { key: 'property', name: 'SIYAM Properties & Real Estate', icon: Boxes, tag: 'Lease' },
                      { key: 'logistics', name: 'SIYAM Logistics & Fleet', icon: Truck, tag: 'Fleet' },
                    ].map((b) => {
                      const Icon = b.icon;
                      return (
                        <button
                          key={b.key}
                          onClick={() => {
                            setLocation(`/shop-dashboard?business=${b.key}`);
                            setIsDrilldownOpen(false);
                          }}
                          className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[#ECFDF5] hover:text-[#059669] text-xs text-[#374151] transition-colors text-left cursor-pointer group"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <Icon className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                            <span className="truncate font-medium">{b.name}</span>
                          </div>
                          <span className="text-[10px] text-[#9CA3AF] group-hover:text-[#059669] font-mono">
                            {b.tag}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Date Range Picker Display */}
          <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] transition-colors shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-[#6B7280] stroke-[1.5]" />
            <span>Jan 1, 2026 - Feb 1, 2026</span>
          </button>

          {/* Period Dropdown */}
          <div className="relative">
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] transition-colors shadow-2xs">
              <span>{selectedPeriod}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#9CA3AF] stroke-[1.5]" />
            </button>
          </div>

          {/* Add Widget Button */}
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] transition-colors shadow-2xs">
            <Plus className="w-3.5 h-3.5 text-[#6B7280] stroke-[1.5]" />
            <span>Add widget</span>
          </button>

          {/* Export Button: Solid Mint Green (Reference CTA) */}
          <button className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-medium transition-colors shadow-xs cursor-pointer active:scale-98">
            <Download className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* ROW 1: 4 COMPACT KPI CARDS IN A SINGLE ROW (Exact Shoppers layout) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Page Views / Total Revenue */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Total Revenue</span>
            <Eye className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                ৳14.8M
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-semibold tabular-nums">
                <TrendingUp className="w-3 h-3 stroke-[2]" />
                18.4%
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">
              vs. ৳12.5M last period
            </p>
          </div>
        </div>

        {/* Card 2: Visitors / Cash & Bank */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Cash & Bank</span>
            <Users className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                ৳6.2M
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-semibold tabular-nums">
                <TrendingUp className="w-3 h-3 stroke-[2]" />
                5.2%
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">
              vs. ৳5.8M last period
            </p>
          </div>
        </div>

        {/* Card 3: Click / Active Units */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Active Units</span>
            <MousePointer className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                5 Entities
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#FEF2F2] text-[#DC2626] text-[11px] font-semibold tabular-nums">
                <TrendingDown className="w-3 h-3 stroke-[2]" />
                10.5%
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">
              across BD, AE, UK, SG
            </p>
          </div>
        </div>

        {/* Card 4: Orders / Pending Approvals */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Pending Approvals</span>
            <ShoppingBag className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                3 Orders
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-semibold tabular-nums">
                <TrendingUp className="w-3 h-3 stroke-[2]" />
                4.4%
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">
              dual-control maker-checker
            </p>
          </div>
        </div>
      </div>

      {/* ROW 2 & 3: Total Profit Card (2/3 width) + Right Column Cards (1/3 width) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* LEFT COLUMN: Total Profit & Customers Breakdown (8 cols / ~66%) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Total Profit Card with Line/Area Chart & Segments */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-2xs">
            <div className="flex items-center justify-between pb-2">
              <h2 className="text-sm font-semibold text-[#111827]">Total Profit</h2>
              <button className="text-[#9CA3AF] hover:text-[#111827] p-1 transition-colors">
                <MoreHorizontal className="w-4 h-4 stroke-[1.5]" />
              </button>
            </div>

            {/* Value + Trend on Left, Smooth Area Chart on Right */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-4">
                <div className="text-3xl font-bold text-[#111827] tracking-tight tabular-nums">
                  $446.7K
                </div>
                <div className="flex items-center gap-1.5 mt-2">
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-xs font-semibold tabular-nums">
                    <TrendingUp className="w-3 h-3 stroke-[2]" />
                    24.4%
                  </span>
                  <span className="text-xs text-[#9CA3AF]">vs. last period</span>
                </div>
              </div>

              {/* Recharts Area Line Chart */}
              <div className="sm:col-span-8 h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={PROFIT_CHART_DATA}
                    margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="mintGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="date"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: '#9CA3AF', fontSize: 11 }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: '#9CA3AF', fontSize: 10 }}
                      tickFormatter={(v) => `${v / 1000}K`}
                      domain={[0, 15000]}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E5E7EB',
                        borderRadius: '8px',
                        fontSize: '12px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                      }}
                      formatter={(val: number) => [`$${val.toLocaleString()}`, 'Profit']}
                    />
                    <Area
                      type="monotone"
                      dataKey="amount"
                      stroke="#10B981"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#mintGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Customers Segment Breakdown (Embedded in card matching reference) */}
            <div className="mt-5 pt-4 border-t border-[#F1F5F9]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-[#111827]">Customers</span>
                <button className="text-[#9CA3AF] hover:text-[#111827]">
                  <MoreHorizontal className="w-3.5 h-3.5 stroke-[1.5]" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Retailers */}
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex flex-col justify-between">
                  <div className="flex items-center gap-2">
                    <Store className="w-3.5 h-3.5 text-[#3B82F6] stroke-[1.5]" />
                    <span className="text-xs font-bold text-[#111827] tabular-nums">2.884</span>
                  </div>
                  <span className="text-[11px] text-[#6B7280] mt-1">Retailers</span>
                  <div className="w-full bg-[#E2E8F0] h-1 rounded-full mt-2 overflow-hidden">
                    <div className="bg-[#3B82F6] h-full w-[65%]" />
                  </div>
                </div>

                {/* Distributors */}
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex flex-col justify-between">
                  <div className="flex items-center gap-2">
                    <Truck className="w-3.5 h-3.5 text-[#10B981] stroke-[1.5]" />
                    <span className="text-xs font-bold text-[#111827] tabular-nums">1.432</span>
                  </div>
                  <span className="text-[11px] text-[#6B7280] mt-1">Distributors</span>
                  <div className="w-full bg-[#E2E8F0] h-1 rounded-full mt-2 overflow-hidden">
                    <div className="bg-[#10B981] h-full w-[45%]" />
                  </div>
                </div>

                {/* Wholesalers */}
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex flex-col justify-between">
                  <div className="flex items-center gap-2">
                    <Boxes className="w-3.5 h-3.5 text-[#F59E0B] stroke-[1.5]" />
                    <span className="text-xs font-bold text-[#111827] tabular-nums">562</span>
                  </div>
                  <span className="text-[11px] text-[#6B7280] mt-1">Wholesalers</span>
                  <div className="w-full bg-[#E2E8F0] h-1 rounded-full mt-2 overflow-hidden">
                    <div className="bg-[#F59E0B] h-full w-[25%]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Most Day Active & Repeat Customer Rate (4 cols / ~33%) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Card: Most Day Active (7 bars Sun-Sat) */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-2xs">
            <div className="flex items-center justify-between pb-3">
              <h2 className="text-sm font-semibold text-[#111827]">Most Day Active</h2>
              <button className="text-[#9CA3AF] hover:text-[#111827]">
                <MoreHorizontal className="w-4 h-4 stroke-[1.5]" />
              </button>
            </div>

            {/* Vertical Bars Container */}
            <div className="flex items-end justify-between gap-2 h-40 pt-4 px-1">
              {MOST_ACTIVE_DAYS.map((d) => (
                <div key={d.day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  {d.isPeak && (
                    <span className="text-[10px] font-bold text-[#10B981] tabular-nums mb-1">
                      {d.value}
                    </span>
                  )}
                  <div
                    className={`w-full max-w-[28px] rounded-full transition-all duration-300 ${
                      d.isPeak
                        ? 'bg-[#10B981]'
                        : 'bg-[#F1F5F9] hover:bg-[#E2E8F0]'
                    }`}
                    style={{ height: `${(d.value / 8500) * 100}%` }}
                  />
                  <span
                    className={`text-[11px] mt-1 ${
                      d.isPeak ? 'font-bold text-[#10B981]' : 'text-[#9CA3AF]'
                    }`}
                  >
                    {d.day}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Card: Repeat Customer Rate Gauge */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-2xs">
            <div className="flex items-center justify-between pb-1">
              <h2 className="text-sm font-semibold text-[#111827]">Repeat Customer Rate</h2>
              <button className="text-[#9CA3AF] hover:text-[#111827]">
                <MoreHorizontal className="w-4 h-4 stroke-[1.5]" />
              </button>
            </div>

            <RepeatRateGauge percent={68} />
          </div>
        </div>
      </div>

      {/* ROW 4: BEST SELLING PRODUCTS TABLE (Full width, exact Shoppers reference) */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-2xs">
        <div className="flex items-center justify-between pb-3">
          <h2 className="text-sm font-semibold text-[#111827]">Best Selling Products</h2>
          <button className="text-[#9CA3AF] hover:text-[#111827]">
            <MoreHorizontal className="w-4 h-4 stroke-[1.5]" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#F1F5F9] text-[11px] font-semibold text-[#9CA3AF] uppercase tracking-wider">
                <th className="py-2.5 px-3">ID</th>
                <th className="py-2.5 px-3">NAME</th>
                <th className="py-2.5 px-3">SOLD</th>
                <th className="py-2.5 px-3">REVENUE</th>
                <th className="py-2.5 px-3 text-right">RATING</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F8FAFC] text-xs">
              {BEST_SELLING_PRODUCTS.map((prod) => {
                const Icon = prod.icon;
                return (
                  <tr
                    key={prod.id}
                    className="hover:bg-[#F8FAFC] transition-colors duration-100 group"
                  >
                    <td className="py-3 px-3 font-medium text-[#6B7280]">
                      {prod.id}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-md bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-center text-[#6B7280] shrink-0">
                          <Icon className="w-3.5 h-3.5 stroke-[1.5]" />
                        </div>
                        <span className="font-medium text-[#111827] max-w-sm truncate">
                          {prod.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[#6B7280] tabular-nums font-medium">
                      {prod.sold}
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#10B981] tabular-nums">
                      {prod.revenue}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <span className="inline-flex items-center gap-1 text-[#F59E0B] font-semibold tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#F59E0B]" />
                        ({prod.rating})
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ROW 5: RECENT DUAL-CONTROL APPROVALS + AI ASSISTANT CARD (Exact Shoppers reference) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Recent Approvals & Governance (8 cols) */}
        <div className="lg:col-span-8 bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-2xs">
          <div className="flex items-center justify-between pb-3">
            <h2 className="text-sm font-semibold text-[#111827]">
              Maker-Checker Dual Control Queue
            </h2>
            <button
              onClick={() => setLocation('/approvals')}
              className="text-xs text-[#10B981] font-medium hover:underline"
            >
              View all (3)
            </button>
          </div>

          <div className="space-y-2">
            {[
              {
                id: 'PO-2026-081',
                type: 'Wholesale Purchase Order',
                entity: 'SIYAM Mobile & Electronics',
                amount: '৳1,250,000',
                initiator: 'Karim Ullah (Branch Manager)',
                time: '12 mins ago',
              },
              {
                id: 'JV-2026-042',
                type: 'Inter-Company Fund Transfer',
                entity: 'SIYAM Agro → SIYAM Mill',
                amount: '৳2,500,000',
                initiator: 'Rahim Chowdhury (GM)',
                time: '45 mins ago',
              },
              {
                id: 'FX-2026-019',
                type: 'Cross-Border Dubai Settlement',
                entity: 'SIYAM Deira UAE Trading',
                amount: 'AED 45,000',
                initiator: 'Treasury Desk',
                time: '2 hours ago',
              },
            ].map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-between text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#111827]">{item.id}</span>
                    <span className="text-[11px] text-[#6B7280]">· {item.type}</span>
                  </div>
                  <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                    {item.entity} · by {item.initiator}
                  </p>
                </div>

                <div className="text-right flex items-center gap-3">
                  <div>
                    <span className="font-semibold text-[#111827] block tabular-nums">
                      {item.amount}
                    </span>
                    <span className="text-[10px] text-[#9CA3AF] flex items-center justify-end gap-1">
                      <Clock className="w-2.5 h-2.5" />
                      {item.time}
                    </span>
                  </div>
                  <button
                    onClick={() => setLocation('/approvals')}
                    className="px-2.5 py-1 rounded-md bg-white border border-[#E5E7EB] hover:bg-[#10B981] hover:text-white hover:border-transparent text-[#111827] font-medium transition-colors text-[11px]"
                  >
                    Authorize
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: AI Assistant Card with 3D Glossy Sphere (4 cols) */}
        <div className="lg:col-span-4 bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2">
            <h2 className="text-sm font-semibold text-[#111827] flex items-center gap-1.5">
              <span>AI Assistant</span>
            </h2>
            <button
              onClick={() => setLocation('/ai')}
              className="text-[#9CA3AF] hover:text-[#111827] p-1"
            >
              <Maximize2 className="w-3.5 h-3.5 stroke-[1.5]" />
            </button>
          </div>

          {/* 3D Glossy Blue/Teal Sphere from Shoppers Reference */}
          <div className="py-2">
            <GlossySphere3D />
          </div>

          <div className="text-center space-y-2 mt-1">
            <p className="text-xs text-[#6B7280]">
              Ask V9 Copilot about financial trends, stock levels, or margin projections.
            </p>
            <button
              onClick={() => setLocation('/ai')}
              className="w-full py-2 px-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] hover:border-[#10B981] text-xs font-medium text-[#111827] hover:text-[#10B981] transition-colors flex items-center justify-center gap-2"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#10B981] stroke-[1.5]" />
              <span>&ldquo;Analyze our group cash reserves&rdquo;</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
