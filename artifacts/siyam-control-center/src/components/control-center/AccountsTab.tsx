import React, { useState } from 'react';
import {
  useListAccounts,
  useListAccountingPeriods,
  useListCurrencies,
  useListTaxRates,
} from '@workspace/api-client-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  BookOpen,
  Calendar,
  Coins,
  Percent,
  Search,
  Lock,
  Unlock,
  CheckCircle2,
} from 'lucide-react';
import type { ScopeState } from './types';

interface AccountsTabProps {
  scope: ScopeState;
}

export const AccountsTab: React.FC<AccountsTabProps> = ({ scope }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  const { data: rawAccounts, isLoading: accountsLoading } = useListAccounts(
    { businessId: scope.businessId },
    { query: { enabled: Boolean(scope.businessId) } }
  );

  const { data: rawPeriods } = useListAccountingPeriods(
    { businessId: scope.businessId },
    { query: { enabled: Boolean(scope.businessId) } }
  );

  const { data: rawCurrencies } = useListCurrencies();

  const { data: rawTaxRates } = useListTaxRates(
    { businessId: scope.businessId },
    { query: { enabled: Boolean(scope.businessId) } }
  );

  const accounts = Array.isArray(rawAccounts) ? rawAccounts : [];
  const periods = Array.isArray(rawPeriods) ? rawPeriods : [];
  const currencies = Array.isArray(rawCurrencies) ? rawCurrencies : [];
  const taxRates = Array.isArray(rawTaxRates) ? rawTaxRates : [];

  const filteredAccounts = accounts.filter((acc) => {
    const matchesSearch =
      acc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      acc.code.includes(searchTerm);
    const matchesType = typeFilter === 'ALL' || acc.accountType === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6">
      {/* Financial Accounting Rules Banner */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-5 h-5 text-indigo-600 shrink-0" />
          <div>
            <span className="font-bold text-slate-900">Standard 1000–7000 Chart of Accounts Architecture</span>
            <p className="text-slate-500 text-[11px] mt-0.5">
              Strict double-entry normal balance classification: Assets & Expenses (Debit) vs Liabilities, Equity & Revenue (Credit).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-300 font-mono text-[10px]">
            DEBIT = NORMAL DR
          </Badge>
          <Badge className="bg-indigo-50 text-indigo-700 border-indigo-300 font-mono text-[10px]">
            CREDIT = NORMAL CR
          </Badge>
        </div>
      </div>

      {/* Main Chart of Accounts Card */}
      <Card className="border-slate-200">
        <CardHeader className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="text-base font-bold text-slate-900">
              General Ledger Accounts ({filteredAccounts?.length || 0})
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Active ledger accounts scoped to the current business entity
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative w-48">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <Input
                placeholder="Search account..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 h-8 text-xs"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-8 text-xs rounded-md border border-slate-200 bg-white px-2 text-slate-700"
            >
              <option value="ALL">All Types</option>
              <option value="asset">1000 - Asset</option>
              <option value="liability">2000 - Liability</option>
              <option value="equity">3000 - Equity</option>
              <option value="revenue">4000 - Revenue</option>
              <option value="expense">5000/6000 - Expense</option>
              <option value="other">7000 - Other</option>
            </select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50/70">
                <TableHead className="w-24">Code</TableHead>
                <TableHead>Account Name</TableHead>
                <TableHead className="w-32">Classification</TableHead>
                <TableHead className="w-28 text-center">Normal Balance</TableHead>
                <TableHead className="w-24 text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAccounts?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-xs text-slate-400">
                    No accounts match the specified criteria.
                  </TableCell>
                </TableRow>
              ) : (
                filteredAccounts?.map((acc) => {
                  const isTopLevel = !acc.parentId;
                  return (
                    <TableRow key={acc.id} className={isTopLevel ? 'bg-slate-50/40 font-semibold' : ''}>
                      <TableCell className="font-mono text-xs font-bold text-slate-900">
                        {acc.code}
                      </TableCell>
                      <TableCell className="text-xs">
                        <span className={isTopLevel ? 'text-slate-900' : 'pl-4 text-slate-700'}>
                          {acc.name}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs">
                        <Badge variant="outline" className="text-[10px] uppercase font-mono border-slate-200 text-slate-600">
                          {acc.accountType}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          className={`text-[10px] font-mono uppercase px-2 ${
                            acc.normalBalance === 'debit'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                              : 'bg-indigo-50 text-indigo-700 border-indigo-300'
                          }`}
                        >
                          {acc.normalBalance}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                          <CheckCircle2 className="w-3 h-3" />
                          Active
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Financial Governance Sub-Panels: Periods, Currencies, Tax Rates */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Accounting Periods */}
        <Card className="border-slate-200">
          <CardHeader className="p-4 pb-2 border-b border-slate-100 flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-500" />
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Fiscal Periods
              </CardTitle>
            </div>
            <Badge variant="outline" className="text-[10px] font-mono">
              Lock Engine
            </Badge>
          </CardHeader>
          <CardContent className="p-3 space-y-2">
            {periods?.map((p) => {
              const isOpen = p.status === 'open';
              return (
                <div
                  key={p.id}
                  className="p-2.5 rounded-lg border border-slate-100 bg-white flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-800">
                      {new Date(p.startsOn).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })} –{' '}
                      {new Date(p.endsOn).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      Closes: {new Date(p.endsOn).toLocaleDateString()}
                    </div>
                  </div>
                  <Badge
                    className={`text-[10px] font-mono flex items-center gap-1 ${
                      isOpen
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {isOpen ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                    {isOpen ? 'OPEN' : 'LOCKED'}
                  </Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Currency Master */}
        <Card className="border-slate-200">
          <CardHeader className="p-4 pb-2 border-b border-slate-100 flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <Coins className="w-4 h-4 text-slate-500" />
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Currencies
              </CardTitle>
            </div>
            <Badge variant="outline" className="text-[10px] font-mono">
              ISO 4217
            </Badge>
          </CardHeader>
          <CardContent className="p-3 space-y-2">
            {currencies?.map((curr) => (
              <div
                key={curr.code}
                className="p-2.5 rounded-lg border border-slate-100 bg-white flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-bold font-mono text-slate-900">{curr.code}</div>
                  <div className="text-[11px] text-slate-500">{curr.name}</div>
                </div>
                <div className="text-right">
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {curr.minorUnit} Decimals
                  </Badge>
                  {curr.code === 'BDT' && (
                    <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">Group Base</div>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Tax Rates */}
        <Card className="border-slate-200">
          <CardHeader className="p-4 pb-2 border-b border-slate-100 flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <Percent className="w-4 h-4 text-slate-500" />
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Tax & VAT Rates
              </CardTitle>
            </div>
            <Badge variant="outline" className="text-[10px] font-mono">
              NBR Tax
            </Badge>
          </CardHeader>
          <CardContent className="p-3 space-y-2">
            {taxRates?.map((tax) => (
              <div
                key={tax.id}
                className="p-2.5 rounded-lg border border-slate-100 bg-white flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-800">{tax.name}</div>
                  <div className="text-[10px] text-slate-400 uppercase font-mono">
                    {tax.treatment} • {tax.direction || 'output'}
                  </div>
                </div>
                <Badge className="bg-slate-100 text-slate-800 font-mono text-xs">
                  {tax.rate}%
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
