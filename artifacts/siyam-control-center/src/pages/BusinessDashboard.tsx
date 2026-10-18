import React, { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import {
  Calendar,
  ChevronDown,
  Download,
  Plus,
  MoreHorizontal,
  TrendingUp,
  TrendingDown,
  Building2,
  ShoppingCart,
  Receipt,
  Boxes,
  Store,
  Truck,
  Users,
  Star,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';

const BIZ_CHART_DATA = [
  { date: '1 Jan', amount: 3200 },
  { date: '4 Jan', amount: 3800 },
  { date: '8 Jan', amount: 6400 },
  { date: '11 Jan', amount: 5900 },
  { date: '15 Jan', amount: 7800 },
  { date: '18 Jan', amount: 9200 },
  { date: '22 Jan', amount: 8900 },
  { date: '25 Jan', amount: 11400 },
  { date: '29 Jan', amount: 12800 },
];

const BRANCH_CONTRIBUTION = [
  { name: 'Dhaka', value: 8400, isPeak: true },
  { name: 'CTG', value: 5200, isPeak: false },
  { name: 'Bogura', value: 3900, isPeak: false },
  { name: 'Sylhet', value: 2800, isPeak: false },
  { name: 'Dubai', value: 6100, isPeak: false },
];

const RECENT_BIZ_INVOICES = [
  {
    id: '#INV-9021',
    customer: 'Apex Electronics Mega Mall',
    channel: 'B2B Wholesale',
    volume: '140 units',
    amount: '৳485,000',
    status: 'Settled',
  },
  {
    id: '#INV-9022',
    customer: 'Dhaka Central Flagship Counter',
    channel: 'Retail POS',
    volume: '24 tickets',
    amount: '৳142,500',
    status: 'Settled',
  },
  {
    id: '#INV-9023',
    customer: 'Chattogram Commercial Traders',
    channel: 'Wholesale Credit',
    volume: '85 units',
    amount: '৳290,000',
    status: 'Pending 30D',
  },
  {
    id: '#INV-9024',
    customer: 'Bogura Modern Tech Center',
    channel: 'Retail POS',
    volume: '18 tickets',
    amount: '৳88,400',
    status: 'Settled',
  },
];

function TurnoverGauge({ percent = 74 }: { percent?: number }) {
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
          On track for 85% target
        </span>
      </div>

      <button className="mt-2 text-xs font-medium px-4 py-1.5 rounded-md border border-[#E5E7EB] hover:bg-[#F8FAFC] text-[#111827] transition-colors">
        Show details
      </button>
    </div>
  );
}

export function BusinessDashboard() {
  const { scope } = useAuth();
  const [selectedPeriod] = useState('Last 30 days');

  return (
    <div className="space-y-4 pb-8">
      {/* TOP HEADER: Shoppers Title & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1 pb-2">
        <div>
          <h1 className="text-2xl font-bold text-[#111827] tracking-tight flex items-center gap-2">
            <span>{scope.businessName}</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] font-medium">
              Operating Unit
            </span>
          </h1>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Jurisdiction: <strong className="text-[#111827]">{scope.countryName}</strong> · Functional Currency: {scope.currency}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] transition-colors shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-[#6B7280] stroke-[1.5]" />
            <span>Jan 1, 2026 - Feb 1, 2026</span>
          </button>
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] transition-colors shadow-2xs">
            <span>{selectedPeriod}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#9CA3AF] stroke-[1.5]" />
          </button>
          <button className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-medium transition-colors shadow-xs cursor-pointer">
            <Download className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* ROW 1: 4 COMPACT KPI CARDS IN A SINGLE ROW */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1 */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Monthly Unit Revenue</span>
            <ShoppingCart className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                ৳4.25M
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-semibold tabular-nums">
                <TrendingUp className="w-3 h-3 stroke-[2]" />
                12.1%
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">vs. ৳3.79M last month</p>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Operating Expenses</span>
            <Receipt className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                ৳820K
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-semibold tabular-nums">
                <TrendingDown className="w-3 h-3 stroke-[2]" />
                3.4%
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">within monthly budget</p>
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Stock Valuation</span>
            <Boxes className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                ৳8.40M
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-semibold tabular-nums">
                FIFO
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">450 verified SKUs</p>
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Active Branches</span>
            <Building2 className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                3 Shops
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-semibold tabular-nums">
                Active
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">Dhaka, CTG, Bogura</p>
          </div>
        </div>
      </div>

      {/* ROW 2 & 3: Profit Area Chart + Right Column Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* LEFT COLUMN: Total Profit & Channel Breakdown (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-2xs">
            <div className="flex items-center justify-between pb-2">
              <h2 className="text-sm font-semibold text-[#111827]">Unit Net Profit Trend</h2>
              <button className="text-[#9CA3AF] hover:text-[#111827]">
                <MoreHorizontal className="w-4 h-4 stroke-[1.5]" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-4">
                <div className="text-3xl font-bold text-[#111827] tracking-tight tabular-nums">
                  ৳1.42M
                </div>
                <div className="flex items-center gap-1.5 mt-2">
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-xs font-semibold tabular-nums">
                    <TrendingUp className="w-3 h-3 stroke-[2]" />
                    18.2%
                  </span>
                  <span className="text-xs text-[#9CA3AF]">vs. last period</span>
                </div>
              </div>

              {/* Chart */}
              <div className="sm:col-span-8 h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={BIZ_CHART_DATA}
                    margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="bizMintGrad" x1="0" y1="0" x2="0" y2="1">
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
                      }}
                      formatter={(val: number) => [`৳${val.toLocaleString()}`, 'Net Profit']}
                    />
                    <Area
                      type="monotone"
                      dataKey="amount"
                      stroke="#10B981"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#bizMintGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Channels Breakdown */}
            <div className="mt-5 pt-4 border-t border-[#F1F5F9]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-[#111827]">Revenue Channels</span>
                <button className="text-[#9CA3AF] hover:text-[#111827]">
                  <MoreHorizontal className="w-3.5 h-3.5 stroke-[1.5]" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex flex-col justify-between">
                  <div className="flex items-center gap-2">
                    <Store className="w-3.5 h-3.5 text-[#3B82F6] stroke-[1.5]" />
                    <span className="text-xs font-bold text-[#111827] tabular-nums">৳2.45M</span>
                  </div>
                  <span className="text-[11px] text-[#6B7280] mt-1">Retail POS Counters</span>
                  <div className="w-full bg-[#E2E8F0] h-1 rounded-full mt-2 overflow-hidden">
                    <div className="bg-[#3B82F6] h-full w-[60%]" />
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex flex-col justify-between">
                  <div className="flex items-center gap-2">
                    <Truck className="w-3.5 h-3.5 text-[#10B981] stroke-[1.5]" />
                    <span className="text-xs font-bold text-[#111827] tabular-nums">৳1.25M</span>
                  </div>
                  <span className="text-[11px] text-[#6B7280] mt-1">B2B Wholesale Hub</span>
                  <div className="w-full bg-[#E2E8F0] h-1 rounded-full mt-2 overflow-hidden">
                    <div className="bg-[#10B981] h-full w-[35%]" />
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex flex-col justify-between">
                  <div className="flex items-center gap-2">
                    <Boxes className="w-3.5 h-3.5 text-[#F59E0B] stroke-[1.5]" />
                    <span className="text-xs font-bold text-[#111827] tabular-nums">৳550K</span>
                  </div>
                  <span className="text-[11px] text-[#6B7280] mt-1">E-Commerce & Delivery</span>
                  <div className="w-full bg-[#E2E8F0] h-1 rounded-full mt-2 overflow-hidden">
                    <div className="bg-[#F59E0B] h-full w-[15%]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Branch Contribution & Inventory Turnover (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Card: Branch Contribution Bar Chart */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-2xs">
            <div className="flex items-center justify-between pb-3">
              <h2 className="text-sm font-semibold text-[#111827]">Branch Contribution</h2>
              <button className="text-[#9CA3AF] hover:text-[#111827]">
                <MoreHorizontal className="w-4 h-4 stroke-[1.5]" />
              </button>
            </div>

            <div className="flex items-end justify-between gap-2 h-40 pt-4 px-1">
              {BRANCH_CONTRIBUTION.map((b) => (
                <div key={b.name} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  {b.isPeak && (
                    <span className="text-[10px] font-bold text-[#10B981] tabular-nums mb-1">
                      8.4K
                    </span>
                  )}
                  <div
                    className={`w-full max-w-[28px] rounded-full transition-all duration-300 ${
                      b.isPeak ? 'bg-[#10B981]' : 'bg-[#F1F5F9] hover:bg-[#E2E8F0]'
                    }`}
                    style={{ height: `${(b.value / 9000) * 100}%` }}
                  />
                  <span
                    className={`text-[11px] mt-1 truncate max-w-[36px] ${
                      b.isPeak ? 'font-bold text-[#10B981]' : 'text-[#9CA3AF]'
                    }`}
                  >
                    {b.name}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Card: Inventory Turnover Gauge */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-2xs">
            <div className="flex items-center justify-between pb-1">
              <h2 className="text-sm font-semibold text-[#111827]">Inventory Velocity</h2>
              <button className="text-[#9CA3AF] hover:text-[#111827]">
                <MoreHorizontal className="w-4 h-4 stroke-[1.5]" />
              </button>
            </div>

            <TurnoverGauge percent={74} />
          </div>
        </div>
      </div>

      {/* ROW 4: TOP UNIT INVOICES & ORDERS TABLE */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-2xs">
        <div className="flex items-center justify-between pb-3">
          <h2 className="text-sm font-semibold text-[#111827]">Recent Commercial Invoices</h2>
          <button className="text-[#9CA3AF] hover:text-[#111827]">
            <MoreHorizontal className="w-4 h-4 stroke-[1.5]" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#F1F5F9] text-[11px] font-semibold text-[#9CA3AF] uppercase tracking-wider">
                <th className="py-2.5 px-3">INVOICE ID</th>
                <th className="py-2.5 px-3">CLIENT / OUTLET</th>
                <th className="py-2.5 px-3">CHANNEL</th>
                <th className="py-2.5 px-3">VOLUME</th>
                <th className="py-2.5 px-3">AMOUNT</th>
                <th className="py-2.5 px-3 text-right">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F8FAFC] text-xs">
              {RECENT_BIZ_INVOICES.map((inv) => (
                <tr key={inv.id} className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="py-3 px-3 font-semibold text-[#111827]">{inv.id}</td>
                  <td className="py-3 px-3 font-medium text-[#111827]">{inv.customer}</td>
                  <td className="py-3 px-3 text-[#6B7280]">{inv.channel}</td>
                  <td className="py-3 px-3 text-[#6B7280] tabular-nums">{inv.volume}</td>
                  <td className="py-3 px-3 font-semibold text-[#10B981] tabular-nums">{inv.amount}</td>
                  <td className="py-3 px-3 text-right">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        inv.status === 'Settled'
                          ? 'bg-[#ECFDF5] text-[#059669]'
                          : 'bg-[#FFFBEB] text-[#D97706]'
                      }`}
                    >
                      {inv.status}
                    </span>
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
