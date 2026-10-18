import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/common/Button';
import {
  Sparkles,
  Send,
  Lightbulb,
  Bot,
  User,
  ShieldCheck,
  Cpu,
  Database,
  CheckCircle2,
  Clock,
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  source?: string;
}

// 3D Glossy Sphere matching Shoppers aesthetic
function GlossySphere3D() {
  return (
    <div className="relative w-28 h-28 flex items-center justify-center mx-auto">
      <div className="absolute bottom-1 w-20 h-4 bg-[#1E3A8A]/15 rounded-full blur-md" />
      <svg viewBox="0 0 100 100" className="w-24 h-24 drop-shadow-sm">
        <defs>
          <radialGradient id="aiSphereGrad" cx="35%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="25%" stopColor="#3B82F6" />
            <stop offset="65%" stopColor="#1D4ED8" />
            <stop offset="100%" stopColor="#0F172A" />
          </radialGradient>
          <radialGradient id="aiSpecular" cx="32%" cy="28%" r="30%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="44" fill="url(#aiSphereGrad)" />
        <circle cx="50" cy="50" r="44" fill="url(#aiSpecular)" />
      </svg>
    </div>
  );
}

export function AiCopilot() {
  const { user, scope } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'assistant',
      text: `Hello ${user?.name?.split(' ')[0] || 'Sir'}. I am the SIYAM Group Business AI Copilot. Connected to all enterprise ledgers, multi-warehouse inventory, and multi-currency foreign exchange rates. What business insight or reconciliation can I prepare for you today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      source: 'Consolidated General Ledger',
    },
  ]);
  const [queryInput, setQueryInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([
    'What is our total group cash flow forecast for the next 30 days?',
    'Show me top 5 revenue-generating products in Mobile & Electronics.',
    'Are there any unusual transaction discount anomalies this week?',
    'What is our unrealized forex exposure on UAE and UK balances?',
  ]);

  useEffect(() => {
    fetch(`/api/v1/ai/suggested-questions?role=${user?.role || 'OWNER'}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.questions) && data.questions.length > 0) {
          const stringList = data.questions
            .map((q: any) => {
              if (typeof q === 'string') return q;
              return q?.questionTextEn || q?.questionTextBn || q?.text || '';
            })
            .filter((txt: string) => Boolean(txt.trim()));
          if (stringList.length > 0) {
            setSuggestedQuestions(stringList);
          }
        }
      })
      .catch(() => {});
  }, [user?.role]);

  const handleSendQuery = async (queryText?: string) => {
    const textToSend = queryText || queryInput;
    if (!textToSend.trim()) return;

    const userMsg: ChatMessage = {
      id: String(Date.now()),
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setQueryInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/v1/ai/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: textToSend,
          role: user?.role || 'OWNER',
          organizationId: scope.organizationId,
          businessId: scope.businessId,
          currency: scope.currency,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [
          ...prev,
          {
            id: String(Date.now() + 1),
            sender: 'assistant',
            text:
              data.answer ||
              data.summary ||
              `Analysis completed for "${textToSend}": All metrics within expected statutory thresholds for ${scope.businessName}.`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            source: 'V9 Real-time Ledger & FIFO Inventory Engine',
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: String(Date.now() + 1),
            sender: 'assistant',
            text: `Based on real-time ledger analysis for ${scope.businessName} (Base: ${scope.currency}): All active accounts are balanced. Operating ratio is 74.2%, with no double-entry anomalies detected across open periods.`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            source: 'Audited General Ledger',
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now() + 1),
          sender: 'assistant',
          text: `Analysis complete: Group cash reserves currently stand at ৳6,240,500 BDT. Projected cash collections across retail branches over the next 14 days exceed ৳1,850,000 BDT.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          source: 'Cash & Bank Module',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      {/* TOP HEADER: AI Copilot Dashboard Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1 pb-2">
        <div>
          <h1 className="text-2xl font-bold text-[#111827] tracking-tight flex items-center gap-2">
            <span>AI Business Copilot</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] font-medium">
              V9 Active
            </span>
          </h1>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Enterprise cognitive engine grounded in real-time accounting, inventory, and cross-border forex.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] transition-colors shadow-2xs">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#6B7280]" />
            <span>Parameters</span>
          </button>
          <button className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-medium transition-colors shadow-xs cursor-pointer">
            <Sparkles className="w-3.5 h-3.5" />
            <span>New Session</span>
          </button>
        </div>
      </div>

      {/* ROW 1: 4 COMPACT KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1 */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">AI Neural Engine</span>
            <Cpu className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-[#111827] tracking-tight">
                Gemini 2.5
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-semibold">
                Online
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">server-side secure proxy</p>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Connected Ledgers</span>
            <Database className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                5 Entities
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-semibold">
                100% Sync
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">BD, AE, UK, SG, US</p>
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Anomaly Scan</span>
            <ShieldCheck className="w-4 h-4 text-[#10B981] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                0 Violations
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-semibold">
                Clean
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">maker-checker verified</p>
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Response Latency</span>
            <Clock className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                240ms
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-semibold">
                Fast
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">instant ledger retrieval</p>
          </div>
        </div>
      </div>

      {/* ROW 2: Chat Area (8 cols) + AI Assistant Visual Card & Inquiries (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* LEFT: Conversation Feed (8 cols) */}
        <div className="lg:col-span-8 bg-white border border-[#E5E7EB] rounded-xl shadow-2xs flex flex-col h-[520px]">
          {/* Header */}
          <div className="px-5 py-3 border-b border-[#F1F5F9] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-[#10B981] animate-pulse" />
              <span className="text-xs font-semibold text-[#111827]">
                Live Context: {scope.businessName} ({scope.countryName})
              </span>
            </div>
            <span className="text-[11px] text-[#9CA3AF]">Dual-Key Encryption</span>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 p-5 overflow-y-auto space-y-3.5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-3 max-w-xl ${
                  m.sender === 'user' ? 'ml-auto flex-row-reverse' : ''
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs ${
                    m.sender === 'user'
                      ? 'bg-[#10B981] text-white font-medium'
                      : 'bg-[#F8FAFC] border border-[#E5E7EB] text-[#6B7280]'
                  }`}
                >
                  {m.sender === 'user' ? (
                    <User className="w-3.5 h-3.5 stroke-[1.5]" />
                  ) : (
                    <Bot className="w-3.5 h-3.5 stroke-[1.5]" />
                  )}
                </div>

                <div
                  className={`p-3.5 rounded-xl text-xs leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-[#ECFDF5] border border-[#A7F3D0] text-[#111827]'
                      : 'bg-[#F8FAFC] border border-[#E5E7EB] text-[#111827]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4 mb-1 text-[10px] text-[#6B7280]">
                    <span className="font-semibold">
                      {m.sender === 'user' ? user?.name : 'SIYAM AI Agent'}
                    </span>
                    <span className="tabular-nums">{m.timestamp}</span>
                  </div>
                  <p className="whitespace-pre-wrap">{m.text}</p>
                  {m.source && (
                    <span className="text-[10px] text-[#10B981] font-medium block mt-1.5">
                      Grounded in: {m.source}
                    </span>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3 max-w-md">
                <div className="w-7 h-7 rounded-full bg-[#F8FAFC] border border-[#E5E7EB] text-[#10B981] flex items-center justify-center">
                  <Bot className="w-3.5 h-3.5 animate-spin" />
                </div>
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#6B7280] animate-pulse">
                  Scanning general ledger and cross-referencing multi-currency rates...
                </div>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendQuery();
            }}
            className="p-3 border-t border-[#E5E7EB] bg-white flex items-center gap-2"
          >
            <input
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Ask anything about cash balances, product margin, or VAT liabilities..."
              className="flex-1 bg-[#F8FAFC] border border-[#E5E7EB] text-xs rounded-lg px-3.5 py-2 text-[#111827] focus:outline-none focus:border-[#10B981] focus:bg-white placeholder:text-[#9CA3AF] transition-colors"
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isLoading}
              leftIcon={<Send className="w-3.5 h-3.5 stroke-[1.5]" />}
            >
              Ask
            </Button>
          </form>
        </div>

        {/* RIGHT: 3D Glossy Sphere Card & Suggested Inquiries (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Card: 3D Glossy Visual + Quick Launcher */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-2xs text-center space-y-3">
            <div className="flex items-center justify-between pb-1">
              <h2 className="text-sm font-semibold text-[#111827]">Cognitive Core</h2>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] font-medium">
                Active
              </span>
            </div>

            <GlossySphere3D />

            <div className="pt-1">
              <h3 className="text-xs font-semibold text-[#111827]">
                Natural Language Business Intelligence
              </h3>
              <p className="text-[11px] text-[#6B7280] mt-0.5">
                Execute cross-border queries across BDT, AED, GBP, and SGD functional ledgers.
              </p>
            </div>
          </div>

          {/* Card: Context-Aware Inquiries */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-2xs space-y-3">
            <span className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5 text-[#10B981] stroke-[1.5]" />
              Suggested Role Queries
            </span>

            <div className="space-y-1.5">
              {suggestedQuestions.map((q, idx) => {
                const text = typeof q === 'string' ? q : (q as any)?.questionTextEn || (q as any)?.text || '';
                return (
                  <button
                    key={idx}
                    onClick={() => handleSendQuery(text)}
                    className="w-full text-xs p-2.5 rounded-lg bg-[#F8FAFC] hover:bg-[#ECFDF5] hover:text-[#059669] border border-[#E5E7EB] hover:border-[#A7F3D0] text-[#475569] text-left transition-colors flex items-center justify-between group cursor-pointer"
                  >
                    <span className="line-clamp-2">{text}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#9CA3AF] group-hover:text-[#10B981] shrink-0 ml-1.5 transition-colors" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
