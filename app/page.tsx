'use client';

import React, { useState, useEffect, useRef } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import {
  ShieldAlert,
  ShieldCheck,
  Activity,
  GitBranch,
  FileText,
  PieChart as ChartIcon,
  ChevronLeft,
  ChevronRight,
  Download,
  CheckCircle,
  XCircle,
  Clock,
  User,
  Smartphone,
  MapPin,
  TrendingUp,
  Info,
  Server,
  Network,
  Users,
  Search,
} from 'lucide-react';

import {
  fetchDashboardSummary,
  fetchRecentDecisions,
  fetchAuditLogs,
  fetchAnalyticsData,
  fetchSessionInvestigation,
  fetchMuleNetwork,
  submitCustomerFeedback,
  DecisionRecord,
} from '@/lib/api';

// Recharts imports
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

// React Flow imports
import ReactFlow, { Background, Controls } from 'reactflow';
import 'reactflow/dist/style.css';

export default function SOCDashboard() {
  const { mutate } = useSWRConfig();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'risk' | 'investigate' | 'audit' | 'analytics'>('dashboard');

  // SWR queries with 5-second automatic refresh intervals
  const { data: summary, isLoading: summaryLoading } = useSWR(
    'dashboard_summary',
    fetchDashboardSummary,
    { refreshInterval: 5000 }
  );

  const { data: recent, isLoading: recentLoading } = useSWR(
    'recent_decisions',
    () => fetchRecentDecisions(1, 20),
    { refreshInterval: 5000 }
  );

  const { data: analytics, isLoading: analyticsLoading } = useSWR(
    'analytics_data',
    fetchAnalyticsData,
    { refreshInterval: 5000 }
  );

  // Auto-simulation trigger (runs every 5 seconds to simulate production environment activity)
  useEffect(() => {
    const simulator = setInterval(async () => {
      try {
        const res = await fetch('/api/dashboard/simulate', { method: 'POST' });
        if (res.ok) {
          mutate('dashboard_summary');
          mutate('recent_decisions');
          mutate('analytics_data');
        }
      } catch (err) {
        console.error('Simulation tick failed:', err);
      }
    }, 5000);
    return () => clearInterval(simulator);
  }, [mutate]);

  // Autocomplete / Search suggestion state
  const [sessionInput, setSessionInput] = useState('');
  const [sessionSuggestions, setSessionSuggestions] = useState<string[]>([]);
  const [showSessionDropdown, setShowSessionDropdown] = useState(false);
  const sessionRef = useRef<HTMLDivElement>(null);

  const [muleInput, setMuleInput] = useState('');
  const [muleSuggestions, setMuleSuggestions] = useState<any[]>([]);
  const [showMuleDropdown, setShowMuleDropdown] = useState(false);
  const muleRef = useRef<HTMLDivElement>(null);

  // Investigation states
  const [sessionDetail, setSessionDetail] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackStatus, setFeedbackStatus] = useState('');

  // Mule network states
  const [muleGraph, setMuleGraph] = useState<any>(null);
  const [loadingMule, setLoadingMule] = useState(false);
  const [muleError, setMuleError] = useState('');
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [hoveredEdge, setHoveredEdge] = useState<any>(null);

  // Audit Logs filtering
  const [auditUserId, setAuditUserId] = useState('');
  const [auditAction, setAuditAction] = useState<'allow' | 'step_up' | 'block' | ''>('');
  const [auditPage, setAuditPage] = useState(1);
  const { data: audit, isLoading: auditLoading } = useSWR(
    ['audit_logs', auditPage, auditUserId, auditAction],
    () => fetchAuditLogs({ page: auditPage, limit: 10, user_id: auditUserId, action: auditAction })
  );

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (sessionRef.current && !sessionRef.current.contains(event.target as Node)) {
        setShowSessionDropdown(false);
      }
      if (muleRef.current && !muleRef.current.contains(event.target as Node)) {
        setShowMuleDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Update suggestions dynamically as user types
  useEffect(() => {
    if (!sessionInput) {
      setSessionSuggestions([]);
      return;
    }
    if (recent?.decisions) {
      const filtered = recent.decisions
        .map((d) => d.session_id)
        .filter((sid): sid is string => !!sid && sid.toLowerCase().includes(sessionInput.toLowerCase()))
        .slice(0, 5);
      setSessionSuggestions(filtered);
    }
  }, [sessionInput, recent]);

  // Fetch users for mule search autocomplete
  useEffect(() => {
    if (!muleInput) {
      setMuleSuggestions([]);
      return;
    }
    const delayDebounce = setTimeout(async () => {
      try {
        const res = await fetch(`/api/users?q=${muleInput}&limit=5`);
        const json = await res.json();
        if (json.success) {
          setMuleSuggestions(json.data);
        }
      } catch (err) {
        console.error(err);
      }
    }, 200);
    return () => clearTimeout(delayDebounce);
  }, [muleInput]);

  const handleSearchSession = async (sid?: string) => {
    const term = sid || sessionInput;
    if (!term) return;
    setSessionInput(term);
    setShowSessionDropdown(false);
    setLoadingDetail(true);
    setDetailError('');
    setSessionDetail(null);
    setFeedbackStatus('');
    try {
      const details = await fetchSessionInvestigation(term);
      setSessionDetail(details);
    } catch (e) {
      setDetailError('Session profile parameters not resolved.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleMuleTrace = async (uid?: string) => {
    const term = uid || muleInput;
    if (!term) return;
    setMuleInput(term);
    setShowMuleDropdown(false);
    setLoadingMule(true);
    setMuleError('');
    setMuleGraph(null);
    setSelectedNode(null);
    setHoveredEdge(null);
    try {
      const graph = await fetchMuleNetwork(term);
      setMuleGraph(graph);
    } catch (e: any) {
      setMuleError('User graph not found in offline databases.');
    } finally {
      setLoadingMule(false);
    }
  };

  const handleFeedback = async (confirmed: boolean) => {
    if (!sessionDetail?.decision?.id) return;
    setSubmittingFeedback(true);
    setFeedbackStatus('');
    try {
      const res = await submitCustomerFeedback(sessionDetail.decision.id, confirmed);
      if (res.success) {
        setFeedbackStatus(`Decision flagged as ${confirmed ? 'Legitimate' : 'Fraud'}`);
        mutate('dashboard_summary');
        mutate('recent_decisions');
        handleSearchSession(sessionDetail.decision.session_id);
      } else {
        setFeedbackStatus('Feedback submission failed.');
      }
    } catch (e) {
      setFeedbackStatus('Error submitting feedback.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  // CSV Export utility
  const handleExportCSV = () => {
    if (!audit?.data || audit.data.length === 0) return;
    const headers = ['ID', 'User ID', 'Session ID', 'Risk Score', 'Confidence Score', 'Action', 'Reasoning', 'Timestamp'];
    const rows = audit.data.map(dec => [
      dec.id,
      dec.user_id,
      dec.session_id || 'N/A',
      dec.risk_score,
      dec.confidence_score,
      dec.action,
      `"${(dec.reasoning || '').replace(/"/g, '""')}"`,
      dec.created_at,
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `sentinelfuse-audit-${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Calculate dynamic stats from graph nodes/edges
  const getGraphStats = () => {
    if (!muleGraph) return null;
    const nodes = muleGraph.nodes || [];
    const edges = muleGraph.edges || [];
    
    const connectedCount = nodes.length - 1;
    const suspiciousCount = nodes.filter((n: any) => n.data?.risk_score > 50).length;
    const muleCount = nodes.filter((n: any) => n.data?.is_mule).length;
    const shellCount = nodes.filter((n: any) => n.data?.is_shell).length;
    const offshoreCount = nodes.filter((n: any) => n.data?.is_offshore).length;

    const amounts = edges.map((e: any) => e.data?.amount || 0);
    const largestTransfer = amounts.length > 0 ? Math.max(...amounts) : 0;
    const avgTransfer = amounts.length > 0 ? Math.floor(amounts.reduce((a: number, b: number) => a + b, 0) / amounts.length) : 0;
    
    const uniqueCountries = Array.from(new Set(nodes.map((n: any) => n.data?.country).filter(Boolean)));
    const totalFlow = amounts.reduce((a: number, b: number) => a + b, 0);

    return {
      connectedCount,
      suspiciousCount,
      muleCount,
      shellCount,
      offshoreCount,
      largestTransfer,
      avgTransfer,
      countriesCount: uniqueCountries.length,
      totalFlow,
      fraudProbability: muleGraph.muleDetected ? 98 : 12,
      communityCount: Math.max(1, Math.floor(nodes.length / 4)),
    };
  };

  const graphStats = getGraphStats();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Main Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur sticky top-0 z-50 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-650 rounded-lg text-white shadow-lg shadow-indigo-600/30">
            <ShieldAlert className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">SentinelFuse Command Center</h1>
            <p className="text-xs text-indigo-400 font-mono">FINSPARK 2026 // SOC AUDIT INTERFACE</p>
          </div>
        </div>

        <nav className="flex items-center flex-wrap gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-4 py-1.5 text-xs rounded-md font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'dashboard' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" /> Overview
          </button>
          <button
            onClick={() => setActiveTab('risk')}
            className={`px-4 py-1.5 text-xs rounded-md font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'risk' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" /> Risk Explorer
          </button>
          <button
            onClick={() => setActiveTab('investigate')}
            className={`px-4 py-1.5 text-xs rounded-md font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'investigate' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" /> Money Flow Tracer
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-4 py-1.5 text-xs rounded-md font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'audit' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Audit Logs
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-4 py-1.5 text-xs rounded-md font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'analytics' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ChartIcon className="w-3.5 h-3.5" /> Analytics
          </button>
        </nav>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Server className="w-3.5 h-3.5" /> SentinelFuse Core Online
          </span>
        </div>
      </header>

      {/* Main Panel Content */}
      <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto space-y-6">
        
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Summary Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg relative overflow-hidden">
                <p className="text-xs text-slate-400 font-medium uppercase font-mono">Sessions Scanned</p>
                {summaryLoading ? (
                  <div className="h-9 w-24 bg-slate-850 rounded animate-pulse mt-2"></div>
                ) : (
                  <p className="text-3xl font-extrabold mt-1">{summary?.total_sessions || 0}</p>
                )}
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg">
                <p className="text-xs text-emerald-400 font-medium uppercase font-mono">Allowed Logs</p>
                {summaryLoading ? (
                  <div className="h-9 w-24 bg-slate-850 rounded animate-pulse mt-2"></div>
                ) : (
                  <p className="text-3xl font-extrabold text-emerald-400 mt-1">{summary?.allow_count || 0}</p>
                )}
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg">
                <p className="text-xs text-amber-400 font-medium uppercase font-mono">Step-up Challenges</p>
                {summaryLoading ? (
                  <div className="h-9 w-24 bg-slate-850 rounded animate-pulse mt-2"></div>
                ) : (
                  <p className="text-3xl font-extrabold text-amber-400 mt-1">{summary?.step_up_count || 0}</p>
                )}
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg">
                <p className="text-xs text-rose-400 font-medium uppercase font-mono">Blocks In Force</p>
                {summaryLoading ? (
                  <div className="h-9 w-24 bg-slate-850 rounded animate-pulse mt-2"></div>
                ) : (
                  <p className="text-3xl font-extrabold text-rose-400 mt-1">{summary?.blocked_count || 0}</p>
                )}
              </div>
            </div>

            {/* Performance Indicators */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg">
                <h3 className="text-sm font-semibold uppercase font-mono text-slate-400 mb-2">Confirmed Fraud Incidents</h3>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold text-rose-500">
                    {summaryLoading ? '...' : `${summary?.fraud_rate || 0}%`}
                  </span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full mt-4 overflow-hidden">
                  <div className="bg-rose-500 h-2" style={{ width: `${summary?.fraud_rate || 0}%` }}></div>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg">
                <h3 className="text-sm font-semibold uppercase font-mono text-slate-400 mb-2">False Positives (Verified Legit)</h3>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold text-amber-500">
                    {summaryLoading ? '...' : `${summary?.false_positive_rate || 0}%`}
                  </span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full mt-4 overflow-hidden">
                  <div className="bg-amber-500 h-2" style={{ width: `${summary?.false_positive_rate || 0}%` }}></div>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg">
                <h3 className="text-sm font-semibold uppercase font-mono text-slate-400 mb-2">Decision Confidence</h3>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold text-indigo-400">
                    {summaryLoading ? '...' : `${summary?.average_confidence || 0}%`}
                  </span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full mt-4 overflow-hidden">
                  <div className="bg-indigo-500 h-2" style={{ width: `${summary?.average_confidence || 0}%` }}></div>
                </div>
              </div>
            </div>

            {/* Recent Decisions Table */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
              <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-900/40">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-indigo-400" /> Monitored Transaction Feeds (Live Autorefresh)
                </h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-950 border-b border-slate-800 text-[10px] font-bold font-mono uppercase text-slate-400">
                      <th className="p-4">User ID</th>
                      <th className="p-4">Session ID</th>
                      <th className="p-4">Risk Score</th>
                      <th className="p-4">AI Confidence</th>
                      <th className="p-4">Action</th>
                      <th className="p-4">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-xs">
                    {recentLoading ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-500 animate-pulse">
                          Fetching determinations...
                        </td>
                      </tr>
                    ) : recent?.decisions?.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-500">
                          No transaction records evaluated.
                        </td>
                      </tr>
                    ) : (
                      recent?.decisions.map((dec) => (
                        <tr
                          key={dec.id}
                          onClick={() => {
                            if (dec.session_id) {
                              setSessionInput(dec.session_id);
                              setActiveTab('risk');
                              handleSearchSession(dec.session_id);
                            }
                          }}
                          className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                        >
                          <td className="p-4 font-bold text-slate-200">{dec.user_id}</td>
                          <td className="p-4 font-mono text-slate-400">{dec.session_id}</td>
                          <td className="p-4 font-mono font-bold text-white">
                            <span className={`px-2 py-0.5 rounded ${dec.risk_score > 70 ? 'text-rose-400 bg-rose-500/10' : dec.risk_score > 30 ? 'text-amber-400 bg-amber-500/10' : 'text-emerald-400 bg-emerald-500/10'}`}>
                              {dec.risk_score}
                            </span>
                          </td>
                          <td className="p-4 font-mono text-slate-400">{dec.confidence_score}%</td>
                          <td className="p-4">
                            <span
                              className={`px-2.5 py-0.5 rounded text-[10px] font-bold border uppercase ${
                                dec.action === 'allow'
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                  : dec.action === 'block'
                                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                                  : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              }`}
                            >
                              {dec.action}
                            </span>
                          </td>
                          <td className="p-4 text-slate-500">{new Date(dec.created_at).toLocaleString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: RISK ANALYSIS EXPLORER */}
        {activeTab === 'risk' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg space-y-4">
              <h2 className="text-lg font-bold text-white">Advanced Risk Analyzer</h2>
              
              <div className="flex gap-3 max-w-xl relative" ref={sessionRef}>
                <input
                  type="text"
                  placeholder="Type session_id (e.g. sess_usr_001_0)..."
                  value={sessionInput}
                  onChange={(e) => {
                    setSessionInput(e.target.value);
                    setShowSessionDropdown(true);
                  }}
                  onFocus={() => setShowSessionDropdown(true)}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 flex-1"
                />
                
                {/* Autocomplete dropdown */}
                {showSessionDropdown && sessionSuggestions.length > 0 && (
                  <div className="absolute top-12 left-0 right-0 bg-slate-900 border border-slate-800 rounded-lg shadow-xl z-55 overflow-hidden">
                    {sessionSuggestions.map((sig) => (
                      <div
                        key={sig}
                        onClick={() => handleSearchSession(sig)}
                        className="px-4 py-2 text-xs hover:bg-slate-800 cursor-pointer text-slate-350 font-mono"
                      >
                        {sig}
                      </div>
                    ))}
                  </div>
                )}
                
                <button
                  onClick={() => handleSearchSession()}
                  disabled={loadingDetail}
                  className="px-6 py-2.5 bg-indigo-650 hover:bg-indigo-655 disabled:bg-slate-850 rounded-lg text-white font-medium transition-colors"
                >
                  {loadingDetail ? 'Inspecting...' : 'Investigate'}
                </button>
              </div>
              {detailError && <p className="text-xs text-rose-400 font-medium">{detailError}</p>}
            </div>

            {sessionDetail && sessionDetail.decision && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
                <div className="lg:col-span-2 space-y-6">
                  {/* Detailed summary */}
                  <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg space-y-6">
                    
                    {/* User profile details */}
                    {sessionDetail.user && (
                      <div className="p-4 bg-indigo-950/20 border border-indigo-900/30 rounded-lg space-y-3">
                        <h4 className="text-xs font-bold font-mono text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5" /> Customer Account File
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                          <div>
                            <span className="text-slate-400">Name:</span>
                            <p className="font-bold text-slate-200 mt-0.5">{sessionDetail.user.full_name}</p>
                          </div>
                          <div>
                            <span className="text-slate-400">Account Type:</span>
                            <p className="font-bold text-slate-200 mt-0.5">{sessionDetail.user.account_type}</p>
                          </div>
                          <div>
                            <span className="text-slate-400">Ledger Balance:</span>
                            <p className="font-mono font-bold text-emerald-400 mt-0.5">
                              ${sessionDetail.user.account_balance?.toLocaleString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-mono">User ID</span>
                        <p className="text-lg font-extrabold text-white">{sessionDetail.decision.user_id}</p>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-mono">Session ID</span>
                        <p className="text-sm font-mono text-indigo-400">{sessionDetail.decision.session_id}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div className="p-4 bg-slate-950 rounded-lg border border-slate-800 text-center">
                        <div className="text-xs text-slate-400 font-mono">Risk Level</div>
                        <div className="text-3xl font-extrabold mt-1 text-white">{sessionDetail.decision.risk_score}</div>
                      </div>
                      <div className="p-4 bg-slate-950 rounded-lg border border-slate-800 text-center">
                        <div className="text-xs text-slate-400 font-mono">Confidence</div>
                        <div className="text-3xl font-extrabold mt-1 text-indigo-400">{sessionDetail.decision.confidence_score}%</div>
                      </div>
                      <div className="p-4 bg-slate-950 rounded-lg border border-slate-800 text-center flex flex-col items-center justify-center">
                        <div className="text-xs text-slate-400 mb-1 font-mono">Determination</div>
                        <span
                          className={`px-3 py-0.5 text-xs font-bold rounded-full border uppercase ${
                            sessionDetail.decision.action === 'allow'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : sessionDetail.decision.action === 'block'
                              ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                              : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          }`}
                        >
                          {sessionDetail.decision.action}
                        </span>
                      </div>
                    </div>

                    {/* AI reasoning and customer notification */}
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <h3 className="text-xs font-bold text-white uppercase font-mono">AI Reasoning Summary</h3>
                        <div className="p-4 bg-slate-950 border border-slate-800 rounded-lg text-slate-350 leading-relaxed text-sm">
                          {sessionDetail.decision.reasoning}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-xs font-bold text-white uppercase font-mono">Alert Notification Text</h3>
                        <div className="p-4 bg-slate-950 border border-slate-800 rounded-lg text-indigo-300 leading-relaxed text-sm font-mono italic">
                          "{sessionDetail.decision.customer_facing_message}"
                        </div>
                      </div>
                    </div>

                    {/* Manual Override Actions */}
                    <div className="border-t border-slate-800 pt-4 space-y-3">
                      <h3 className="text-xs font-bold text-white uppercase font-mono">Override Action Controls</h3>
                      <div className="flex gap-4">
                        <button
                          onClick={() => handleFeedback(true)}
                          disabled={submittingFeedback}
                          className="flex-1 py-3 bg-emerald-600/10 border border-emerald-500/30 hover:bg-emerald-600/20 text-emerald-400 font-bold rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                          <CheckCircle className="w-4 h-4" /> Confirm Legitimate (Decay Risk Weight)
                        </button>
                        <button
                          onClick={() => handleFeedback(false)}
                          disabled={submittingFeedback}
                          className="flex-1 py-3 bg-rose-600/10 border border-rose-500/30 hover:bg-rose-600/20 text-rose-400 font-bold rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                          <XCircle className="w-4 h-4" /> Flag Fraud Threat (Increase Risk Weight)
                        </button>
                      </div>
                      {feedbackStatus && (
                        <p className="text-xs text-center font-bold text-indigo-400">{feedbackStatus}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Telemetry and baseline verification details */}
                <div className="space-y-6">
                  {sessionDetail.telemetry && (
                    <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg space-y-4">
                      <h3 className="text-sm font-bold text-white uppercase font-mono border-b border-slate-850 pb-2 flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-indigo-400" /> Device Telemetry
                      </h3>
                      <div className="space-y-3 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Device ID:</span>
                          <span className="font-mono text-slate-200">{sessionDetail.telemetry.device_id}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">IP Location:</span>
                          <span className="text-slate-200">{sessionDetail.telemetry.location}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">IP Address:</span>
                          <span className="font-mono text-slate-200">{sessionDetail.telemetry.ip_address}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Device Anomaly:</span>
                          <span className={`font-bold ${sessionDetail.telemetry.is_new_device ? 'text-rose-400' : 'text-emerald-400'}`}>
                            {sessionDetail.telemetry.is_new_device ? 'YES' : 'NO'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {sessionDetail.transaction && (
                    <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg space-y-4">
                      <h3 className="text-sm font-bold text-white uppercase font-mono border-b border-slate-850 pb-2 flex items-center gap-1.5">
                        <TrendingUp className="w-4 h-4 text-indigo-400" /> Transaction details
                      </h3>
                      <div className="space-y-3 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Amount requested:</span>
                          <span className="font-mono font-bold text-white">${sessionDetail.transaction.amount}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Beneficiary:</span>
                          <span className="font-mono text-slate-200">{sessionDetail.transaction.beneficiary_id}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Beneficiary Verification:</span>
                          <span className={`font-bold ${sessionDetail.transaction.is_new_beneficiary ? 'text-rose-450' : 'text-emerald-400'}`}>
                            {sessionDetail.transaction.is_new_beneficiary ? 'New Beneficiary' : 'Authorized'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: MONEY MULE TRACE */}
        {activeTab === 'investigate' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg">
              <h2 className="text-lg font-bold text-white mb-2">Money Flow Tracer</h2>
              <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                Trace complex transational network nodes. Highlight suspect chains, shell companies, and offshore hops.
              </p>
              
              <div className="flex gap-3 max-w-xl relative" ref={muleRef}>
                <input
                  type="text"
                  placeholder="Enter User ID (e.g. usr_001)..."
                  value={muleInput}
                  onChange={(e) => {
                    setMuleInput(e.target.value);
                    setShowMuleDropdown(true);
                  }}
                  onFocus={() => setShowMuleDropdown(true)}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-slate-200 placeholder-slate-650 focus:outline-none focus:border-indigo-500 flex-1 font-mono"
                />

                {/* Autocomplete suggestions */}
                {showMuleDropdown && muleSuggestions.length > 0 && (
                  <div className="absolute top-12 left-0 right-0 bg-slate-905 border border-slate-800 rounded-lg shadow-xl z-55 overflow-hidden max-h-60 overflow-y-auto">
                    {muleSuggestions.map((m) => (
                      <div
                        key={m.user_id}
                        onClick={() => handleMuleTrace(m.user_id)}
                        className="px-4 py-2 text-xs hover:bg-slate-800 cursor-pointer text-slate-200 flex justify-between"
                      >
                        <span className="font-bold font-mono">{m.user_id}</span>
                        <span className="text-slate-400">{m.full_name}</span>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  onClick={() => handleMuleTrace()}
                  disabled={loadingMule}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-550 disabled:bg-slate-850 rounded-lg text-white font-medium transition-colors"
                >
                  {loadingMule ? 'Mapping...' : 'Trace'}
                </button>
              </div>
              {muleError && <p className="text-xs text-rose-400 font-medium mt-2">{muleError}</p>}
            </div>

            {muleGraph && (
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 animate-fadeIn">
                {/* Visual Graph View */}
                <div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl p-4 h-[550px] relative">
                  <ReactFlow
                    nodes={muleGraph.nodes}
                    edges={muleGraph.edges}
                    onNodeClick={(evt, node) => setSelectedNode(node.data)}
                    onEdgeMouseEnter={(evt, edge) => setHoveredEdge(edge.data)}
                    onEdgeMouseLeave={() => setHoveredEdge(null)}
                    fitView
                  >
                    <Background color="#334155" gap={16} />
                    <Controls />
                  </ReactFlow>

                  {/* Suspicious warning status overlay */}
                  {muleGraph.muleDetected && (
                    <div className="absolute top-4 right-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] px-3 py-1.5 rounded font-mono font-bold uppercase animate-pulse">
                      Flagged Fraud Route
                    </div>
                  )}

                  {/* Graph layout indication badge */}
                  {muleGraph.layout && (
                    <div className="absolute top-4 left-4 bg-slate-950/80 border border-slate-850 text-indigo-400 text-[10px] px-2.5 py-1 rounded font-mono">
                      Layout: {muleGraph.layout.toUpperCase()}
                    </div>
                  )}

                  {/* Hover edge tooltip */}
                  {hoveredEdge && (
                    <div className="absolute bottom-4 left-4 bg-slate-950 border border-slate-855 p-3 rounded-lg shadow-xl text-xs max-w-xs space-y-1 z-50">
                      <p className="font-bold text-white border-b border-slate-800 pb-1 mb-1">Transaction Details</p>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                        <span className="text-slate-400">Amount:</span>
                        <span className="font-mono text-rose-400">${hoveredEdge.amount?.toLocaleString()}</span>
                        <span className="text-slate-400">Transfer ID:</span>
                        <span className="font-mono text-slate-300">{hoveredEdge.transfer_id}</span>
                        <span className="text-slate-400">Bank:</span>
                        <span className="text-slate-350">{hoveredEdge.bank}</span>
                        <span className="text-slate-400">Location:</span>
                        <span className="text-slate-350">{hoveredEdge.country}</span>
                        <span className="text-slate-400">Type:</span>
                        <span className="text-slate-350">{hoveredEdge.type}</span>
                        <span className="text-slate-400">Time:</span>
                        <span className="text-slate-400">{hoveredEdge.time}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Graph stats and Node detail sidebar */}
                <div className="space-y-6">
                  {/* Selected Node Drawer */}
                  {selectedNode ? (
                    <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg space-y-4">
                      <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                        <h3 className="text-xs font-bold text-indigo-400 font-mono uppercase tracking-wider">Node Details</h3>
                        <button onClick={() => setSelectedNode(null)} className="text-slate-500 hover:text-slate-300 text-xs">Close</button>
                      </div>
                      <div className="space-y-2.5 text-xs">
                        <div>
                          <span className="text-slate-400 block">Account Holder / Entity:</span>
                          <span className="text-white font-bold">{selectedNode.account_holder}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Account ID:</span>
                          <span className="text-slate-200 font-mono">{selectedNode.account_id}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <span className="text-slate-400 block">Country:</span>
                            <span className="text-slate-200">{selectedNode.country}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Bank:</span>
                            <span className="text-slate-200">{selectedNode.bank}</span>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <span className="text-slate-400 block">Risk Score:</span>
                            <span className={`font-bold ${selectedNode.risk_score > 70 ? 'text-rose-400' : 'text-emerald-400'}`}>{selectedNode.risk_score}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Relationship:</span>
                            <span className="text-slate-350">{selectedNode.relationship}</span>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 border-t border-slate-805 pt-2">
                          <div>
                            <span className="text-slate-400 block">Incoming:</span>
                            <span className="text-emerald-400 font-mono">${selectedNode.incoming_amount?.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Outgoing:</span>
                            <span className="text-rose-450 font-mono">${selectedNode.outgoing_amount?.toLocaleString()}</span>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-2">
                          {selectedNode.is_mule && <span className="bg-rose-500/10 text-rose-450 border border-rose-500/25 px-1.5 py-0.5 rounded text-[9px] font-bold">MULE ACCOUNT</span>}
                          {selectedNode.is_shell && <span className="bg-purple-500/10 text-purple-400 border border-purple-500/25 px-1.5 py-0.5 rounded text-[9px] font-bold">SHELL COMPANY</span>}
                          {selectedNode.is_offshore && <span className="bg-amber-500/10 text-amber-400 border border-amber-500/25 px-1.5 py-0.5 rounded text-[9px] font-bold">OFFSHORE ENTITY</span>}
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Graph Stats Summary Card */
                    graphStats && (
                      <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg space-y-4">
                        <h3 className="text-xs font-bold text-white font-mono uppercase tracking-wider border-b border-slate-800 pb-2">Network Statistics</h3>
                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between">
                            <span className="text-slate-400">Total Hops:</span>
                            <span className="font-bold text-slate-200">{graphStats.connectedCount}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Suspicious Nodes:</span>
                            <span className="font-bold text-amber-400">{graphStats.suspiciousCount}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Flagged Mules:</span>
                            <span className="font-bold text-rose-400">{graphStats.muleCount}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Shell Corporate:</span>
                            <span className="font-bold text-purple-450">{graphStats.shellCount}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Offshore Hops:</span>
                            <span className="font-bold text-slate-200">{graphStats.offshoreCount}</span>
                          </div>
                          <div className="flex justify-between border-t border-slate-850 pt-2">
                            <span className="text-slate-400">Largest Wire:</span>
                            <span className="font-mono font-bold text-white">${graphStats.largestTransfer.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Avg Wire:</span>
                            <span className="font-mono text-slate-300">${graphStats.avgTransfer.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Total Flow:</span>
                            <span className="font-mono text-indigo-400">${graphStats.totalFlow.toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: AUDIT COMPLIANCE LOGS */}
        {activeTab === 'audit' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl shadow-lg flex flex-wrap gap-4 items-end animate-fadeIn">
              <div className="space-y-1.5 flex-1 min-w-[200px]">
                <label className="text-xs font-bold text-slate-400 font-mono uppercase">User ID filter</label>
                <input
                  type="text"
                  placeholder="Enter User ID..."
                  value={auditUserId}
                  onChange={(e) => setAuditUserId(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 w-full"
                />
              </div>

              <div className="space-y-1.5 min-w-[150px]">
                <label className="text-xs font-bold text-slate-400 font-mono uppercase">Action Type</label>
                <select
                  value={auditAction}
                  onChange={(e: any) => setAuditAction(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 w-full"
                >
                  <option value="">All Actions</option>
                  <option value="allow">Allow</option>
                  <option value="step_up">Step-up</option>
                  <option value="block">Block</option>
                </select>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleExportCSV}
                  className="px-5 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-white text-sm font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" /> Export CSV
                </button>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-950 border-b border-slate-800 text-[10px] font-bold font-mono uppercase text-slate-400">
                      <th className="p-4">User ID</th>
                      <th className="p-4">Session ID</th>
                      <th className="p-4">Risk Score</th>
                      <th className="p-4">AI Confidence</th>
                      <th className="p-4">Action</th>
                      <th className="p-4">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50 text-xs">
                    {auditLoading ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-500">Loading audit records...</td>
                      </tr>
                    ) : !audit?.data || audit.data.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-500">No logs found matching filters.</td>
                      </tr>
                    ) : (
                      audit.data.map((log) => (
                        <tr
                          key={log.id}
                          onClick={() => {
                            if (log.session_id) {
                              setSessionInput(log.session_id);
                              setActiveTab('risk');
                              handleSearchSession(log.session_id);
                            }
                          }}
                          className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                        >
                          <td className="p-4 font-mono font-bold text-white">{log.user_id}</td>
                          <td className="p-4 font-mono text-slate-400">{log.session_id}</td>
                          <td className="p-4 font-mono font-semibold text-slate-200">{log.risk_score}</td>
                          <td className="p-4 font-mono text-slate-400">{log.confidence_score}%</td>
                          <td className="p-4">
                            <span
                              className={`px-2.5 py-0.5 rounded text-[10px] font-bold border uppercase ${
                                log.action === 'allow'
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                  : log.action === 'block'
                                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                                  : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              }`}
                            >
                              {log.action}
                            </span>
                          </td>
                          <td className="p-4 text-slate-500">{new Date(log.created_at).toLocaleString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="p-4 border-t border-slate-855 flex justify-between items-center bg-slate-900/50">
                <span className="text-xs text-slate-400">
                  Page {auditPage} of {audit?.pages || 1}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                    disabled={auditPage === 1}
                    className="p-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded-lg text-white"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setAuditPage((p) => Math.min(audit?.pages || 1, p + 1))}
                    disabled={auditPage === (audit?.pages || 1)}
                    className="p-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded-lg text-white"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: ANALYTICS & CHARTS */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
              
              {/* Risk Distribution Chart */}
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg space-y-4">
                <h3 className="text-sm font-bold text-white uppercase font-mono">Risk Decision Distribution</h3>
                <div className="h-64">
                  {analyticsLoading ? (
                    <div className="w-full h-full bg-slate-850 rounded animate-pulse"></div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics?.distribution || []}>
                        <XAxis dataKey="range" stroke="#94a3b8" fontSize={10} />
                        <YAxis stroke="#94a3b8" fontSize={10} />
                        <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }} />
                        <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]}>
                          {(analytics?.distribution || []).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={index === 0 ? '#10b981' : index === 1 ? '#f59e0b' : '#ef4444'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Engine Confidence Trend */}
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg space-y-4">
                <h3 className="text-sm font-bold text-white uppercase font-mono">Risk and Confidence Timeline</h3>
                <div className="h-64">
                  {analyticsLoading ? (
                    <div className="w-full h-full bg-slate-850 rounded animate-pulse"></div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analytics?.trends || []}>
                        <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} />
                        <YAxis stroke="#94a3b8" fontSize={10} />
                        <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }} />
                        <Area type="monotone" dataKey="avg_confidence" stroke="#6366f1" fillOpacity={0.1} fill="#6366f1" name="Avg Confidence %" />
                        <Area type="monotone" dataKey="avg_risk" stroke="#ef4444" fillOpacity={0.05} fill="#ef4444" name="Avg Risk %" />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Fraud and False Positive Rate Trend */}
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-lg space-y-4 col-span-2">
                <h3 className="text-sm font-bold text-white uppercase font-mono">Fraud & False Positive Trends (%)</h3>
                <div className="h-72">
                  {analyticsLoading ? (
                    <div className="w-full h-full bg-slate-850 rounded animate-pulse"></div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analytics?.trends || []}>
                        <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} />
                        <YAxis stroke="#94a3b8" fontSize={10} />
                        <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }} />
                        <Legend wrapperStyle={{ fontSize: '10px' }} />
                        <Area type="monotone" dataKey="fraud_rate" stroke="#ef4444" fillOpacity={0.08} fill="#ef4444" name="Confirmed Fraud" />
                        <Area type="monotone" dataKey="false_positive_rate" stroke="#f59e0b" fillOpacity={0.08} fill="#f59e0b" name="False Positives" />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
