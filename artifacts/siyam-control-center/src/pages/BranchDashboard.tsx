import React, { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import {
  Calendar,
  ChevronDown,
  Download,
  MoreHorizontal,
  TrendingUp,
  Store,
  CreditCard,
  Users,
  Clock,
  Banknote,
  Smartphone,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';

const HOURLY_SALES = [
  { time: '10 AM', amount: 12000 },
  { time: '12 PM', amount: 28000 },
  { time: '2 PM', amount: 48000 },
  { time: '4 PM', amount: 36000 },
  { time: '6 PM', amount: 52000 },
  { time: '8 PM', amount: 42000 },
  { time: '10 PM', amount: 18000 },
];

const SHIFT_HOURS_BARS = [
  { shift: '10-12', value: 28, isPeak: false },
  { shift: '12-14', value: 48, isPeak: false },
  { shift: '14-16', value: 65, isPeak: false },
  { shift: '16-18', value: 89, isPeak: true }, // Peak evening shopping
  { shift: '18-20', value: 72, isPeak: false },
  { shift: '20-22', value: 41, isPeak: false },
];

const LOW_STOCK_SKUS = [
  {
    sku: 'SAM-S25U',
    name: 'Samsung Galaxy S25 Ultra (512GB)',
    category: 'Smartphones',
    current: 2,
    minThreshold: 10,
    status: 'Critical Low',
  },
  {
    sku: 'ANK-65W',
    name: 'Anker Nano 65W Fast GaN Dual Charger',
    category: 'Chargers',
    current: 4,
    minThreshold: 20,
    status: 'Reorder',
  },
  {
    sku: 'ANC-H900',
    name: 'Hybrid Active Noise Cancelling Headphone',
    category: 'Audio',
    current: 3,
    minThreshold: 15,
    status: 'Critical Low',
  },
  {
    sku: 'BOT-450',
    name: 'Boat Rockerz 450 Wireless Headphone',
    category: 'Audio',
    current: 5,
    minThreshold: 25,
    status: 'Reorder',
  },
];

function ShiftGauge({ percent = 92 }: { percent?: number }) {
  const totalTicks = 28;
  const activeTicks = Math.round((percent / 100) * totalTicks);

  return (
    <div className="relative flex flex-col items-center justify-center pt-2">
      <svg viewBox="0 0 200 120" className="w-48 h-28 overflow-visible">
        {Array.from({ length: totalTicks }).map((_, i) => {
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
          Shift Target Met
        </span>
      </div>

      <button className="mt-2 text-xs font-medium px-4 py-1.5 rounded-md border border-[#E5E7EB] hover:bg-[#F8FAFC] text-[#111827] transition-colors">
        Reconciliation Log
      </button>
    </div>
  );
}

export function BranchDashboard() {
  const { scope } = useAuth();
  const [selectedPeriod] = useState('Today (Live)');

  return (
    <div className="space-y-4 pb-8">
      {/* TOP HEADER: Shoppers Title & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1 pb-2">
        <div>
          <h1 className="text-2xl font-bold text-[#111827] tracking-tight flex items-center gap-2">
            <span>{scope.branchName}</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] font-medium">
              Counter Active
            </span>
          </h1>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Store Code: <strong className="text-[#111827]">DHK-FLG-01</strong> · Shop In-Charge: Karim Ullah
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] transition-colors shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-[#6B7280] stroke-[1.5]" />
            <span>Today, 25 Sep 2026</span>
          </button>
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] transition-colors shadow-2xs">
            <span>{selectedPeriod}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#9CA3AF] stroke-[1.5]" />
          </button>
          <button className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-medium transition-colors shadow-xs cursor-pointer">
            <Download className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>Day-End Settlement</span>
          </button>
        </div>
      </div>

      {/* ROW 1: 4 COMPACT KPI CARDS IN A SINGLE ROW */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1 */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Today&apos;s Store Sales</span>
            <CreditCard className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                ৳182.4K
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-semibold tabular-nums">
                <TrendingUp className="w-3 h-3 stroke-[2]" />
                8.2%
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">42 tickets billed</p>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Cash In Till</span>
            <Store className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                ৳45.0K
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-semibold tabular-nums">
                Verified
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">drawer physical count</p>
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Staff On Duty</span>
            <Users className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                4 Execs
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-semibold tabular-nums">
                Shift 1
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">Day counter active</p>
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Low Stock Alerts</span>
            <Clock className="w-4 h-4 text-[#EF4444] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                6 SKUs
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#FEF2F2] text-[#DC2626] text-[11px] font-semibold tabular-nums">
                Reorder
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">fast-moving items</p>
          </div>
        </div>
      </div>

      {/* ROW 2 & 3: Hourly Sales Area Chart + Right Column Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* LEFT COLUMN: Hourly Sales Flow & Tender Breakdown (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-2xs">
            <div className="flex items-center justify-between pb-2">
              <h2 className="text-sm font-semibold text-[#111827]">Today&apos;s Hourly Sales Pace</h2>
              <button className="text-[#9CA3AF] hover:text-[#111827]">
                <MoreHorizontal className="w-4 h-4 stroke-[1.5]" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-4">
                <div className="text-3xl font-bold text-[#111827] tracking-tight tabular-nums">
                  ৳182.4K
                </div>
                <div className="flex items-center gap-1.5 mt-2">
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-xs font-semibold tabular-nums">
                    <TrendingUp className="w-3 h-3 stroke-[2]" />
                    Peak 6 PM
                  </span>
                  <span className="text-xs text-[#9CA3AF]">high foot traffic</span>
                </div>
              </div>

              {/* Chart */}
              <div className="sm:col-span-8 h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={HOURLY_SALES}
                    margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="branchMintGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="time"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: '#9CA3AF', fontSize: 11 }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: '#9CA3AF', fontSize: 10 }}
                      tickFormatter={(v) => `${v / 1000}K`}
                      domain={[0, 60000]}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E5E7EB',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                      formatter={(val: number) => [`৳${val.toLocaleString()}`, 'Billed']}
                    />
                    <Area
                      type="monotone"
                      dataKey="amount"
                      stroke="#10B981"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#branchMintGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Tender Breakdown */}
            <div className="mt-5 pt-4 border-t border-[#F1F5F9]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-[#111827]">Tender Settlement Breakdown</span>
                <button className="text-[#9CA3AF] hover:text-[#111827]">
                  <MoreHorizontal className="w-3.5 h-3.5 stroke-[1.5]" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex flex-col justify-between">
                  <div className="flex items-center gap-2">
                    <Banknote className="w-3.5 h-3.5 text-[#3B82F6] stroke-[1.5]" />
                    <span className="text-xs font-bold text-[#111827] tabular-nums">৳105,000</span>
                  </div>
                  <span className="text-[11px] text-[#6B7280] mt-1">Physical Cash (Drawer)</span>
                  <div className="w-full bg-[#E2E8F0] h-1 rounded-full mt-2 overflow-hidden">
                    <div className="bg-[#3B82F6] h-full w-[58%]" />
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex flex-col justify-between">
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-3.5 h-3.5 text-[#10B981] stroke-[1.5]" />
                    <span className="text-xs font-bold text-[#111827] tabular-nums">৳52,000</span>
                  </div>
                  <span className="text-[11px] text-[#6B7280] mt-1">bKash / Nagad MFS</span>
                  <div className="w-full bg-[#E2E8F0] h-1 rounded-full mt-2 overflow-hidden">
                    <div className="bg-[#10B981] h-full w-[28%]" />
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex flex-col justify-between">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-3.5 h-3.5 text-[#F59E0B] stroke-[1.5]" />
                    <span className="text-xs font-bold text-[#111827] tabular-nums">৳25,400</span>
                  </div>
                  <span className="text-[11px] text-[#6B7280] mt-1">Card POS Terminal</span>
                  <div className="w-full bg-[#E2E8F0] h-1 rounded-full mt-2 overflow-hidden">
                    <div className="bg-[#F59E0B] h-full w-[14%]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Foot Traffic Shift Bars & Compliance (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Card: Peak Hours Bar Chart */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-2xs">
            <div className="flex items-center justify-between pb-3">
              <h2 className="text-sm font-semibold text-[#111827]">Traffic Distribution</h2>
              <button className="text-[#9CA3AF] hover:text-[#111827]">
                <MoreHorizontal className="w-4 h-4 stroke-[1.5]" />
              </button>
            </div>

            <div className="flex items-end justify-between gap-2 h-40 pt-4 px-1">
              {SHIFT_HOURS_BARS.map((s) => (
                <div key={s.shift} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  {s.isPeak && (
                    <span className="text-[10px] font-bold text-[#10B981] tabular-nums mb-1">
                      89
                    </span>
                  )}
                  <div
                    className={`w-full max-w-[28px] rounded-full transition-all duration-300 ${
                      s.isPeak ? 'bg-[#10B981]' : 'bg-[#F1F5F9] hover:bg-[#E2E8F0]'
                    }`}
                    style={{ height: `${(s.value / 95) * 100}%` }}
                  />
                  <span
                    className={`text-[10px] mt-1 truncate max-w-[34px] ${
                      s.isPeak ? 'font-bold text-[#10B981]' : 'text-[#9CA3AF]'
                    }`}
                  >
                    {s.shift}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Card: Shift Target Meter */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-2xs">
            <div className="flex items-center justify-between pb-1">
              <h2 className="text-sm font-semibold text-[#111827]">Daily Target Realized</h2>
              <button className="text-[#9CA3AF] hover:text-[#111827]">
                <MoreHorizontal className="w-4 h-4 stroke-[1.5]" />
              </button>
            </div>

            <ShiftGauge percent={92} />
          </div>
        </div>
      </div>

      {/* ROW 4: LOW STOCK REORDER ALERT TABLE */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-2xs">
        <div className="flex items-center justify-between pb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#EF4444]" />
            <h2 className="text-sm font-semibold text-[#111827]">
              Low Stock Alert & Automated Reorder Queue
            </h2>
          </div>
          <span className="text-xs text-[#EF4444] font-medium">4 items critical</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#F1F5F9] text-[11px] font-semibold text-[#9CA3AF] uppercase tracking-wider">
                <th className="py-2.5 px-3">SKU</th>
                <th className="py-2.5 px-3">PRODUCT</th>
                <th className="py-2.5 px-3">CATEGORY</th>
                <th className="py-2.5 px-3">CURRENT STOCK</th>
                <th className="py-2.5 px-3">MIN REQUIRED</th>
                <th className="py-2.5 px-3 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F8FAFC] text-xs">
              {LOW_STOCK_SKUS.map((item) => (
                <tr key={item.sku} className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="py-3 px-3 font-semibold text-[#111827]">{item.sku}</td>
                  <td className="py-3 px-3 font-medium text-[#111827]">{item.name}</td>
                  <td className="py-3 px-3 text-[#6B7280]">{item.category}</td>
                  <td className="py-3 px-3">
                    <span className="font-bold text-[#EF4444] tabular-nums">
                      {item.current} units
                    </span>
                  </td>
                  <td className="py-3 px-3 text-[#6B7280] tabular-nums">{item.minThreshold} units</td>
                  <td className="py-3 px-3 text-right">
                    <button className="px-2.5 py-1 rounded-md bg-[#10B981] hover:bg-[#059669] text-white text-[11px] font-medium transition-colors">
                      Reorder Now
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
