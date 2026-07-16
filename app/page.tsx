'use client';

import React, { useState, useEffect, useRef } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { jsPDF } from 'jspdf';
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
  TrendingUp,
  Server,
  Layers,
  HelpCircle,
  Globe,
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
  Cell,
  Legend,
} from 'recharts';

// React Flow imports
import dynamicImport from 'next/dynamic';
const ReactFlow = dynamicImport(() => import('reactflow').then((mod) => mod.default), { ssr: false });
const Controls = dynamicImport(() => import('reactflow').then((mod) => mod.Controls), { ssr: false });
const Background = dynamicImport(() => import('reactflow').then((mod) => mod.Background), { ssr: false });
import 'reactflow/dist/style.css';

export default function SOCDashboard() {
  const { mutate } = useSWRConfig();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'risk' | 'investigate' | 'audit' | 'analytics'>('dashboard');

  // SWR live queries with 5-second automatic refresh intervals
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

  // Report generation states
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportData, setReportData] = useState<any>(null);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const handleGenerateReport = async (sid: string) => {
    setGeneratingPdf(true);
    try {
      const details = await fetchSessionInvestigation(sid);
      setReportData(details);
      setShowReportModal(true);
    } catch (e) {
      alert('Could not compile report parameters: ' + e);
    } finally {
      setGeneratingPdf(false);
    }
  };

  // Client-side A4 jsPDF PDF Report compiler
  const handleDownloadPdf = (data: any) => {
    if (!data) return;
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const primaryColor = [17, 24, 39]; // Navy
    const accentColor = [37, 99, 235]; // Blue
    const successColor = [22, 163, 74]; // Green
    const dangerColor = [220, 38, 38]; // Red

    // PAGE 1: COVER PAGE
    doc.setFillColor(17, 24, 39);
    doc.rect(0, 0, 210, 297, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(28);
    doc.text('QUANTRA CORRELATE VAULT', 20, 80);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(14);
    doc.text('QUANTRA CORRELATE SECURITY DIVISION', 20, 95);

    doc.setFillColor(37, 99, 235);
    doc.rect(20, 102, 170, 2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('FRAUD INVESTIGATION REPORT', 20, 125);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(156, 163, 175);
    doc.text(`REPORT ID: RPT-${data.decision?.id?.slice(0, 8).toUpperCase() || 'GEN'}`, 20, 160);
    doc.text(`DATE GENERATED: ${new Date().toLocaleDateString()}`, 20, 168);
    doc.text(`INVESTIGATOR: Lead SOC Forensic Auditor`, 20, 176);
    doc.text(`ORGANIZATION: Quantra Correlate Intelligence`, 20, 184);
    doc.text(`CLASSIFICATION: CLASSIFIED // STRICTLY CONFIDENTIAL`, 20, 192);

    doc.setFillColor(17, 24, 39);
    doc.setDrawColor(37, 99, 235);
    doc.rect(20, 220, 170, 30);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.text('LEGAL NOTIFICATION:', 25, 228);
    doc.setFont('helvetica', 'italic');
    doc.text('This document contains privileged bank audit data protected under regulatory mandate.', 25, 236);
    doc.text('Unauthorized distribution will lead to immediate prosecution.', 25, 242);

    // Footer - Page 1
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text('Page 1 of 3  |  QUANTRA CORRELATE PLATFORM', 20, 285);

    // PAGE 2: EXECUTIVE SUMMARY & PROFILE
    doc.addPage();
    doc.setTextColor(17, 24, 39);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('1. EXECUTIVE SUMMARY', 20, 25);
    doc.rect(20, 28, 170, 0.5, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('This forensic audit report details the threat assessment parameters detected for the session.', 20, 38);

    // Stats Grid
    doc.setFillColor(243, 244, 246);
    doc.rect(20, 45, 170, 32, 'F');
    doc.setTextColor(17, 24, 39);
    doc.setFont('helvetica', 'bold');
    doc.text('ASSESSMENT SUMMARY', 25, 52);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`Target User: ${data.decision?.user_id || 'N/A'}`, 25, 60);
    doc.text(`Session ID: ${data.decision?.session_id || 'N/A'}`, 25, 66);
    doc.text(`Decision Action: ${data.decision?.action?.toUpperCase() || 'N/A'}`, 25, 72);
    doc.text(`Assessed Risk Score: ${data.decision?.risk_score || 0} / 100`, 110, 60);
    doc.text(`AI Engine Confidence: ${data.decision?.confidence_score || 0}%`, 110, 66);
    doc.text(`Evaluation Timestamp: ${new Date(data.decision?.created_at).toLocaleString()}`, 110, 72);

    // Customer Profile
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('2. CUSTOMER ACCOUNT FILE', 20, 92);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`Account Holder: ${data.user?.full_name || 'N/A'}`, 20, 102);
    doc.text(`Account Type: ${data.user?.account_type || 'N/A'}`, 20, 108);
    doc.text(`Ledger Balance: $${data.user?.account_balance?.toLocaleString() || 'N/A'}`, 20, 114);
    doc.text(`Email: ${data.user?.email || 'N/A'}`, 110, 102);
    doc.text(`Phone: ${data.user?.phone || 'N/A'}`, 110, 108);
    doc.text(`Branch: Central Clearing Office`, 110, 114);

    // Device & Location Telemetry
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('3. DEVICE & LOCATION TELEMETRY', 20, 134);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`Device Signature: ${data.telemetry?.device_id || 'N/A'}`, 20, 144);
    doc.text(`IP Address: ${data.telemetry?.ip_address || 'N/A'}`, 20, 150);
    doc.text(`IP Location: ${data.telemetry?.location || 'N/A'}`, 20, 156);
    doc.text(`Device Flag: ${data.telemetry?.is_new_device ? 'NEW DEVICE DETECTED' : 'AUTHORIZED DEVICE'}`, 110, 144);
    doc.text(`Location Flag: ${data.telemetry?.is_new_location ? 'NEW LOCATION DETECTED' : 'AUTHORIZED LOCATION'}`, 110, 150);

    // AI Fraud Analysis
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('4. RISK MODALITY & REASONING SUMMARY', 20, 176);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const reasoningText = doc.splitTextToSize(data.decision?.reasoning || 'No analysis logs recorded.', 170);
    doc.text(reasoningText, 20, 186);

    // Footer - Page 2
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text('Page 2 of 3  |  QUANTRA CORRELATE PLATFORM', 20, 285);

    // PAGE 3: COMPLIANCE STANDARDS & SIGNATURES
    doc.addPage();
    doc.setTextColor(17, 24, 39);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('5. COMPLIANCE & REGULATORY ALIGNMENT', 20, 25);
    doc.rect(20, 28, 170, 0.5, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('This investigation conforms to global financial auditing guidelines:', 20, 38);

    doc.setFillColor(249, 250, 251);
    doc.rect(20, 45, 170, 40, 'F');
    doc.setFont('helvetica', 'bold');
    doc.text('COMPLIANCE FRAMEWORKS AUDITED', 25, 52);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('- PCI DSS v4.0 Requirement 10: Log Monitoring and Core Forensic Trails', 25, 60);
    doc.text('- ISO 27001 Annex A.12: Security of Operations and Threat Logging', 25, 66);
    doc.text('- SOC 2 Trust Services Criteria: Confidentiality, Integrity, and Audit Control', 25, 72);
    doc.text('- RBI Payment System Directions: Real-time fraud detection validation', 25, 78);

    // Signatures
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('6. AUTHORIZATION & SIGN-OFF', 20, 110);
    doc.rect(20, 113, 170, 0.2, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('This document has been digitally compiled and requires official analyst authorization.', 20, 122);

    doc.line(20, 160, 75, 160);
    doc.text('LEAD SOC AUDITOR', 20, 165);
    doc.setFont('helvetica', 'italic');
    doc.text('Authorized Signee', 20, 170);

    doc.setFont('helvetica', 'normal');
    doc.line(115, 160, 170, 160);
    doc.text('CHIEF COMPLIANCE OFFICER', 115, 165);
    doc.setFont('helvetica', 'italic');
    doc.text('Authorized Signee', 115, 170);

    // Footer - Page 3
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text('Page 3 of 3  |  QUANTRA CORRELATE PLATFORM', 20, 285);

    doc.save(`quantracorrelate-investigation-${data.decision?.id?.slice(0, 8) || 'report'}.pdf`);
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
    <div className="min-h-screen bg-[#181A1F] text-white flex flex-col font-sans antialiased relative">
      {/* Dynamic Animated Blurred Blobs Background */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-[20%] left-[20%] w-[60%] h-[60%] rounded-full bg-[#00C896]/5 blur-[150px] animate-blob-1" />
        <div className="absolute bottom-[20%] right-[20%] w-[50%] h-[50%] rounded-full bg-[#3DD6D0]/5 blur-[150px] animate-blob-2" />
      </div>

      {/* Floating Glass Navbar Header */}
      <header className="glass-panel mx-auto max-w-7xl w-[95%] px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4 mt-6 z-50">
        <div className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt="Quantra Correlate Logo"
            className="w-10 h-10 md:w-12 md:h-12 lg:w-[56px] lg:h-[56px] object-contain hover:scale-105 transition-transform duration-[250ms] ease-in-out"
          />
          <div>
            <h1 className="text-md font-bold tracking-tight text-white font-sans uppercase">Quantra Correlate</h1>
            <p className="text-[9px] text-slate-400 font-mono tracking-widest uppercase">AI-Powered Financial Fraud Correlation Platform</p>
          </div>
        </div>

        <nav className="flex items-center gap-1 bg-white/5 p-1 rounded-full border border-white/5">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-4 py-2 text-xs rounded-full font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'dashboard' ? 'bg-gradient-to-r from-[#00C896] to-[#00B8A0] text-white shadow-[0_0_15px_rgba(0,200,150,0.3)]' : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Activity className="w-3.5 h-3.5" /> Overview
          </button>
          <button
            onClick={() => setActiveTab('risk')}
            className={`px-4 py-2 text-xs rounded-full font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'risk' ? 'bg-gradient-to-r from-[#00C896] to-[#00B8A0] text-white shadow-[0_0_15px_rgba(0,200,150,0.3)]' : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" /> Risk Explorer
          </button>
          <button
            onClick={() => setActiveTab('investigate')}
            className={`px-4 py-2 text-xs rounded-full font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'investigate' ? 'bg-gradient-to-r from-[#00C896] to-[#00B8A0] text-white shadow-[0_0_15px_rgba(0,200,150,0.3)]' : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Layers className="w-3.5 h-3.5" /> Money Flow Tracer
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-4 py-2 text-xs rounded-full font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'audit' ? 'bg-gradient-to-r from-[#00C896] to-[#00B8A0] text-white shadow-[0_0_15px_rgba(0,200,150,0.3)]' : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Audit Logs
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-4 py-2 text-xs rounded-full font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'analytics' ? 'bg-gradient-to-r from-[#00C896] to-[#00B8A0] text-white shadow-[0_0_15px_rgba(0,200,150,0.3)]' : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <ChartIcon className="w-3.5 h-3.5" /> Analytics
          </button>
          <a
            href="/fraud-intelligence"
            className="px-4 py-2 text-xs rounded-full font-bold transition-all flex items-center gap-1.5 text-slate-300 hover:text-white hover:bg-white/5"
          >
            <Globe className="w-3.5 h-3.5" /> Global Map
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-bold bg-[#00C896]/15 text-[#3DD6D0] border border-[#00C896]/30 uppercase tracking-widest font-mono">
            <Server className="w-3 h-3" /> Core Secured
          </span>
        </div>
      </header>

      {/* Main Panel Content */}
      <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto space-y-6">
        
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Summary Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
              <div className="glass-panel p-6 shadow-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-[#00C896]/10 rounded-full blur-2xl group-hover:bg-[#00C896]/20 transition-all" />
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Sessions Scanned</p>
                {summaryLoading ? (
                  <div className="h-9 w-24 bg-white/5 rounded animate-pulse mt-2"></div>
                ) : (
                  <p className="text-3xl font-bold mt-2 text-white font-mono tracking-tight">{summary?.total_sessions || 0}</p>
                )}
              </div>

              <div className="glass-panel p-6 shadow-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-[#16A34A]/10 rounded-full blur-2xl group-hover:bg-[#16A34A]/20 transition-all" />
                <p className="text-[10px] text-[#00C896] font-bold uppercase tracking-wider">Allowed Logs</p>
                {summaryLoading ? (
                  <div className="h-9 w-24 bg-white/5 rounded animate-pulse mt-2"></div>
                ) : (
                  <p className="text-3xl font-bold text-[#00C896] mt-2 font-mono tracking-tight">{summary?.allow_count || 0}</p>
                )}
              </div>

              <div className="glass-panel p-6 shadow-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-[#F59E0B]/10 rounded-full blur-2xl group-hover:bg-[#F59E0B]/20 transition-all" />
                <p className="text-[10px] text-[#F5A623] font-bold uppercase tracking-wider">Step-up Challenges</p>
                {summaryLoading ? (
                  <div className="h-9 w-24 bg-white/5 rounded animate-pulse mt-2"></div>
                ) : (
                  <p className="text-3xl font-bold text-[#F5A623] mt-2 font-mono tracking-tight">{summary?.step_up_count || 0}</p>
                )}
              </div>

              <div className="glass-panel p-6 shadow-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-[#FF5C6C]/10 rounded-full blur-2xl group-hover:bg-[#FF5C6C]/20 transition-all" />
                <p className="text-[10px] text-[#FF5C6C] font-bold uppercase tracking-wider">Blocks In Force</p>
                {summaryLoading ? (
                  <div className="h-9 w-24 bg-white/5 rounded animate-pulse mt-2"></div>
                ) : (
                  <p className="text-3xl font-bold text-[#FF5C6C] mt-2 font-mono tracking-tight">{summary?.blocked_count || 0}</p>
                )}
              </div>
            </div>

            {/* Performance Indicators */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="glass-panel p-6 shadow-xl">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">Confirmed Fraud Rate</h3>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold text-[#FF5C6C] font-mono">
                    {summaryLoading ? '...' : `${summary?.fraud_rate || 0}%`}
                  </span>
                </div>
                <div className="w-full bg-white/5 h-2 rounded-full mt-5 overflow-hidden border border-white/5">
                  <div className="bg-gradient-to-r from-[#EF4444] to-[#7C3AED] h-full" style={{ width: `${summary?.fraud_rate || 0}%` }}></div>
                </div>
              </div>

              <div className="glass-panel p-6 shadow-xl">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">False Positive Rate</h3>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold text-[#F5A623] font-mono">
                    {summaryLoading ? '...' : `${summary?.false_positive_rate || 0}%`}
                  </span>
                </div>
                <div className="w-full bg-white/5 h-2 rounded-full mt-5 overflow-hidden border border-white/5">
                  <div className="bg-gradient-to-r from-[#F59E0B] to-[#22D3EE] h-full" style={{ width: `${summary?.false_positive_rate || 0}%` }}></div>
                </div>
              </div>

              <div className="glass-panel p-6 shadow-xl">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">Decision Confidence</h3>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold text-[#00C896] font-mono">
                    {summaryLoading ? '...' : `${summary?.average_confidence || 0}%`}
                  </span>
                </div>
                <div className="w-full bg-white/5 h-2 rounded-full mt-5 overflow-hidden border border-white/5">
                  <div className="bg-gradient-to-r from-[#00C896] to-[#00B8A0] h-full" style={{ width: `${summary?.average_confidence || 0}%` }}></div>
                </div>
              </div>
            </div>

            {/* Recent Decisions Table */}
            <div className="glass-panel overflow-hidden shadow-2xl">
              <div className="p-5 border-b border-white/5 flex justify-between items-center bg-white/5">
                <h3 className="text-xs font-bold text-white flex items-center gap-2 uppercase tracking-wider font-sans">
                  <Clock className="w-4 h-4 text-[#00C896]" /> Monitored Transaction Feeds
                </h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-white/5 border-b border-white/5 text-[10px] font-bold text-slate-300 font-mono uppercase tracking-wider">
                      <th className="p-4">User ID</th>
                      <th className="p-4">Session ID</th>
                      <th className="p-4">Risk Score</th>
                      <th className="p-4">AI Confidence</th>
                      <th className="p-4">Action</th>
                      <th className="p-4">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-xs text-slate-300">
                    {recentLoading ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400 animate-pulse">
                          Fetching determinations...
                        </td>
                      </tr>
                    ) : recent?.decisions?.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400">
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
                          className="hover:bg-white/5 cursor-pointer transition-colors"
                        >
                          <td className="p-4 font-bold text-white">{dec.user_id}</td>
                          <td className="p-4 font-mono text-slate-400">{dec.session_id}</td>
                          <td className="p-4 font-mono font-bold">
                            <span className={`px-2.5 py-0.5 rounded-full ${dec.risk_score > 70 ? 'text-[#FF5C6C] bg-[#FF5C6C]/15' : dec.risk_score > 30 ? 'text-[#F5A623] bg-[#F5A623]/15' : 'text-[#00C896] bg-[#00C896]/15'}`}>
                              {dec.risk_score}
                            </span>
                          </td>
                          <td className="p-4 font-mono text-slate-450">{dec.confidence_score}%</td>
                          <td className="p-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${
                                dec.action === 'allow'
                                  ? 'bg-[#00C896]/15 text-[#00C896] border-[#00C896]/30'
                                  : dec.action === 'block'
                                  ? 'bg-[#FF5C6C]/15 text-[#FF5C6C] border-[#FF5C6C]/30'
                                  : 'bg-[#F5A623]/15 text-[#F5A623] border-[#F5A623]/30'
                              }`}
                            >
                              {dec.action}
                            </span>
                          </td>
                          <td className="p-4 text-slate-450 font-mono">{new Date(dec.created_at).toLocaleString()}</td>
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
            <div className="glass-panel p-6 shadow-xl space-y-4">
              <h2 className="text-xs font-bold text-white uppercase tracking-wider font-sans">Advanced Risk Analyzer</h2>
              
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
                  className="glass-input px-4 py-2.5 text-sm w-full font-mono focus:outline-none"
                />
                
                {/* Autocomplete dropdown */}
                {showSessionDropdown && sessionSuggestions.length > 0 && (
                  <div className="absolute top-13 left-0 right-0 bg-[#181A1F]/90 border border-white/5 rounded-xl shadow-2xl z-50 overflow-hidden backdrop-blur-md">
                    {sessionSuggestions.map((sig) => (
                      <div
                        key={sig}
                        onClick={() => handleSearchSession(sig)}
                        className="px-4 py-2.5 text-xs hover:bg-white/10 cursor-pointer text-slate-350 font-mono border-b border-white/5"
                      >
                        {sig}
                      </div>
                    ))}
                  </div>
                )}
                
                <button
                  onClick={() => handleSearchSession()}
                  disabled={loadingDetail}
                  className="glass-btn-primary px-6 py-2.5 text-white font-bold text-xs uppercase tracking-wider shrink-0"
                >
                  {loadingDetail ? 'Inspecting...' : 'Investigate'}
                </button>
              </div>
              {detailError && <p className="text-xs text-[#FF5C6C] font-semibold">{detailError}</p>}
            </div>

            {sessionDetail && sessionDetail.decision && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
                <div className="lg:col-span-2 space-y-6">
                  {/* Detailed summary */}
                  <div className="glass-panel p-6 shadow-xl space-y-6">
                    
                    {/* User profile details */}
                    {sessionDetail.user && (
                      <div className="p-5 bg-white/5 border border-white/5 rounded-2xl space-y-3">
                        <h4 className="text-xs font-bold font-sans text-[#3DD6D0] uppercase tracking-wider flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5" /> Customer Account File
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-300">
                          <div>
                            <span className="text-slate-450 block">Name:</span>
                            <p className="font-bold text-white mt-0.5">{sessionDetail.user.full_name}</p>
                          </div>
                          <div>
                            <span className="text-slate-450 block">Account Type:</span>
                            <p className="font-semibold text-white mt-0.5">{sessionDetail.user.account_type}</p>
                          </div>
                          <div>
                            <span className="text-slate-450 block">Ledger Balance:</span>
                            <p className="font-mono font-bold text-[#00C896] mt-0.5">
                              ${sessionDetail.user.account_balance?.toLocaleString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between border-b border-white/5 pb-4">
                      <div>
                        <span className="text-[10px] text-slate-450 uppercase tracking-widest font-bold">User ID</span>
                        <p className="text-md font-bold text-white font-mono">{sessionDetail.decision.user_id}</p>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-455 uppercase tracking-widest font-bold">Session ID</span>
                        <p className="text-xs font-mono text-[#00C896]">{sessionDetail.decision.session_id}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div className="p-4 bg-white/5 rounded-2xl border border-white/5 text-center">
                        <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Risk Level</div>
                        <div className="text-3xl font-extrabold mt-1 text-white font-mono">{sessionDetail.decision.risk_score}</div>
                      </div>
                      <div className="p-4 bg-white/5 rounded-2xl border border-white/5 text-center">
                        <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Confidence</div>
                        <div className="text-3xl font-extrabold mt-1 text-[#00C896] font-mono">{sessionDetail.decision.confidence_score}%</div>
                      </div>
                      <div className="p-4 bg-white/5 rounded-2xl border border-white/5 text-center flex flex-col items-center justify-center">
                        <div className="text-[10px] text-slate-400 mb-1 uppercase font-bold tracking-wider">Verdict</div>
                        <span
                          className={`px-3 py-0.5 text-xs font-bold rounded-full border uppercase ${
                            sessionDetail.decision.action === 'allow'
                              ? 'bg-[#00C896]/15 text-[#00C896] border-[#00C896]/30'
                              : sessionDetail.decision.action === 'block'
                              ? 'bg-[#FF5C6C]/15 text-[#FF5C6C] border-[#FF5C6C]/30'
                              : 'bg-[#F5A623]/15 text-[#F5A623] border-[#F5A623]/30'
                          }`}
                        >
                          {sessionDetail.decision.action}
                        </span>
                      </div>
                    </div>

                    {/* AI reasoning and customer notification */}
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <h3 className="text-xs font-bold text-white uppercase tracking-wider font-sans">AI Reasoning Summary</h3>
                        <div className="p-4 bg-white/5 border border-white/5 rounded-2xl text-slate-300 leading-relaxed text-xs">
                          {sessionDetail.decision.reasoning}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="text-xs font-bold text-white uppercase tracking-wider font-sans">Alert Notification Text</h3>
                        <div className="p-4 bg-white/5 border border-white/5 rounded-2xl text-[#3DD6D0] leading-relaxed text-xs font-mono italic">
                          "{sessionDetail.decision.customer_facing_message}"
                        </div>
                      </div>
                    </div>

                    {/* Override Action Controls */}
                    <div className="border-t border-white/5 pt-4 space-y-3">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider font-sans">Override Action Controls</h3>
                      <div className="flex gap-4">
                        <button
                          onClick={() => handleFeedback(true)}
                          disabled={submittingFeedback}
                          className="flex-1 py-3 bg-[#00C896]/10 border border-[#10B981]/20 hover:bg-[#00C896]/20 text-[#00C896] font-bold text-xs uppercase tracking-wider rounded-2xl transition-colors flex items-center justify-center gap-2"
                        >
                          <CheckCircle className="w-4 h-4" /> Confirm Legitimate
                        </button>
                        <button
                          onClick={() => handleFeedback(false)}
                          disabled={submittingFeedback}
                          className="flex-1 py-3 bg-[#FF5C6C]/10 border border-[#EF4444]/20 hover:bg-[#FF5C6C]/20 text-[#FF5C6C] font-bold text-xs uppercase tracking-wider rounded-2xl transition-colors flex items-center justify-center gap-2"
                        >
                          <XCircle className="w-4 h-4" /> Flag Fraud Threat
                        </button>
                      </div>
                      {feedbackStatus && (
                        <p className="text-xs text-center font-bold text-[#00C896] font-mono">{feedbackStatus}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Telemetry and baseline details */}
                <div className="space-y-6">
                  {sessionDetail.telemetry && (
                    <div className="glass-panel p-6 shadow-xl space-y-4">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider font-sans border-b border-white/5 pb-2 flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-[#00C896]" /> Device Telemetry
                      </h3>
                      <div className="space-y-3 text-xs text-slate-300">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Device ID:</span>
                          <span className="font-mono text-white">{sessionDetail.telemetry.device_id}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">IP Location:</span>
                          <span className="text-white">{sessionDetail.telemetry.location}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">IP Address:</span>
                          <span className="font-mono text-white">{sessionDetail.telemetry.ip_address}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Device Anomaly:</span>
                          <span className={`font-bold ${sessionDetail.telemetry.is_new_device ? 'text-[#FF5C6C]' : 'text-[#00C896]'}`}>
                            {sessionDetail.telemetry.is_new_device ? 'YES' : 'NO'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {sessionDetail.transaction && (
                    <div className="glass-panel p-6 shadow-xl space-y-4">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider font-sans border-b border-white/5 pb-2 flex items-center gap-1.5">
                        <TrendingUp className="w-4 h-4 text-[#00C896]" /> Transaction Details
                      </h3>
                      <div className="space-y-3 text-xs text-slate-300">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Amount Requested:</span>
                          <span className="font-mono font-bold text-white">${sessionDetail.transaction.amount}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Beneficiary ID:</span>
                          <span className="font-mono text-white">{sessionDetail.transaction.beneficiary_id}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Status Verification:</span>
                          <span className={`font-bold ${sessionDetail.transaction.is_new_beneficiary ? 'text-[#FF5C6C]' : 'text-[#00C896]'}`}>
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
            <div className="glass-panel p-6 shadow-xl">
              <h2 className="text-xs font-bold text-white mb-2 uppercase tracking-wider font-sans">Money Flow Tracer</h2>
              <p className="text-xs text-slate-400 mb-4 leading-relaxed font-sans">
                Trace complex transactional networks. Highlight suspect chains, shell companies, and offshore hops.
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
                  className="glass-input px-4 py-2.5 text-sm w-full font-mono focus:outline-none"
                />

                {/* Autocomplete suggestions */}
                {showMuleDropdown && muleSuggestions.length > 0 && (
                  <div className="absolute top-13 left-0 right-0 bg-[#181A1F]/90 border border-white/5 rounded-xl shadow-2xl z-55 overflow-hidden max-h-60 overflow-y-auto backdrop-blur-md">
                    {muleSuggestions.map((m) => (
                      <div
                        key={m.user_id}
                        onClick={() => handleMuleTrace(m.user_id)}
                        className="px-4 py-2.5 text-xs hover:bg-white/10 cursor-pointer text-slate-300 flex justify-between border-b border-white/5"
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
                  className="glass-btn-primary px-6 py-2.5 text-white font-bold text-xs uppercase tracking-wider shrink-0"
                >
                  {loadingMule ? 'Mapping...' : 'Trace'}
                </button>
              </div>
              {muleError && <p className="text-xs text-[#FF5C6C] font-semibold mt-2">{muleError}</p>}
            </div>

            {muleGraph && (
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 animate-fadeIn">
                {/* Visual Graph View */}
                <div className="lg:col-span-3 glass-panel overflow-hidden shadow-xl p-4 h-[550px] relative">
                  <ReactFlow
                    key={muleInput}
                    nodes={muleGraph.nodes.map((node: any) => {
                      const isHighlighted = node.data?.risk_score > 50 || node.data?.is_mule;
                      return {
                        ...node,
                        style: {
                          ...node.style,
                          background: isHighlighted ? '#00C896' : 'rgba(38, 43, 54, 0.9)',
                          border: isHighlighted ? '1px solid #00C896' : '1px solid rgba(255, 255, 255, 0.08)',
                          color: isHighlighted ? '#181A1F' : '#F7F9FC',
                          fontWeight: 'bold',
                        }
                      };
                    })}
                    edges={muleGraph.edges.map((edge: any) => {
                      const isBlocked = edge.data?.risk > 70;
                      return {
                        ...edge,
                        style: {
                          ...edge.style,
                          stroke: isBlocked ? '#FF5C6C' : '#8C96A8',
                          strokeWidth: isBlocked ? 3 : 1.5,
                        }
                      };
                    })}
                    onNodeClick={(evt, node) => setSelectedNode(node.data)}
                    onEdgeMouseEnter={(evt, edge) => setHoveredEdge(edge.data)}
                    onEdgeMouseLeave={() => setHoveredEdge(null)}
                    fitView
                  >
                    <Background color="#3A404B" gap={16} />
                    <Controls />
                  </ReactFlow>

                  {/* Suspicious warning status overlay */}
                  {muleGraph.muleDetected && (
                    <div className="absolute top-4 right-4 bg-[#FF5C6C]/15 border border-[#EF4444]/30 text-[#FF5C6C] text-[10px] px-3 py-1.5 rounded-full font-mono font-bold uppercase">
                      Flagged Fraud Route
                    </div>
                  )}

                  {/* Graph layout indication badge */}
                  {muleGraph.layout && (
                    <div className="absolute top-4 left-4 bg-white/5 border border-white/5 text-white text-[10px] px-2.5 py-1 rounded-full font-mono">
                      Layout: {muleGraph.layout.toUpperCase()}
                    </div>
                  )}

                  {/* Hover edge tooltip */}
                  {hoveredEdge && (
                    <div className="absolute bottom-4 left-4 bg-[#181A1F]/90 border border-white/5 p-3 rounded-2xl shadow-2xl text-xs max-w-xs space-y-1 z-50 backdrop-blur-md">
                      <p className="font-bold text-white border-b border-white/5 pb-1 mb-1 font-sans">Transaction Details</p>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-slate-300 font-mono">
                        <span className="text-slate-450">Amount:</span>
                        <span className="text-[#FF5C6C] font-bold">${hoveredEdge.amount?.toLocaleString()}</span>
                        <span className="text-slate-450">Transfer ID:</span>
                        <span className="text-white">{hoveredEdge.transfer_id}</span>
                        <span className="text-slate-450">Bank:</span>
                        <span className="text-white font-sans">{hoveredEdge.bank}</span>
                        <span className="text-slate-450">Location:</span>
                        <span className="text-white font-sans">{hoveredEdge.country}</span>
                        <span className="text-slate-455">Type:</span>
                        <span className="text-white font-sans">{hoveredEdge.type}</span>
                        <span className="text-slate-455">Time:</span>
                        <span className="text-slate-400">{hoveredEdge.time}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Graph stats and Node detail sidebar */}
                <div className="space-y-6">
                  {/* Selected Node Details */}
                  {selectedNode ? (
                    <div className="glass-panel p-5 shadow-xl space-y-4">
                      <div className="flex justify-between items-center border-b border-white/5 pb-2">
                        <h3 className="text-xs font-bold text-[#3DD6D0] font-mono uppercase tracking-wider">Node Details</h3>
                        <button onClick={() => setSelectedNode(null)} className="text-slate-450 hover:text-white text-xs">Close</button>
                      </div>
                      <div className="space-y-2.5 text-xs text-slate-350">
                        <div>
                          <span className="text-slate-400 block">Account Holder / Entity:</span>
                          <span className="text-white font-bold">{selectedNode.account_holder}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Account ID:</span>
                          <span className="text-white font-mono">{selectedNode.account_id}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <span className="text-slate-400 block">Country:</span>
                            <span className="text-white">{selectedNode.country}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Bank:</span>
                            <span className="text-white">{selectedNode.bank}</span>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <span className="text-slate-400 block">Risk Score:</span>
                            <span className={`font-bold ${selectedNode.risk_score > 70 ? 'text-[#FF5C6C]' : 'text-[#00C896]'}`}>{selectedNode.risk_score}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Relationship:</span>
                            <span className="text-white">{selectedNode.relationship}</span>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 border-t border-white/5 pt-2 font-mono">
                          <div>
                            <span className="text-slate-400 block">Incoming:</span>
                            <span className="text-[#00C896] font-bold">${selectedNode.incoming_amount?.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Outgoing:</span>
                            <span className="text-[#FF5C6C] font-bold">${selectedNode.outgoing_amount?.toLocaleString()}</span>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-2">
                          {selectedNode.is_mule && <span className="bg-[#FF5C6C]/15 text-[#FF5C6C] border border-[#EF4444]/30 px-2 py-0.5 rounded-full text-[9px] font-bold">MULE ACCOUNT</span>}
                          {selectedNode.is_shell && <span className="bg-[#7C3AED]/15 text-[#7C3AED] border border-[#7C3AED]/30 px-2 py-0.5 rounded-full text-[9px] font-bold">SHELL COMPANY</span>}
                          {selectedNode.is_offshore && <span className="bg-[#F59E0B]/15 text-[#F5A623] border border-[#F59E0B]/30 px-2 py-0.5 rounded-full text-[9px] font-bold">OFFSHORE</span>}
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Graph Stats Summary Card */
                    graphStats && (
                      <div className="glass-panel p-5 shadow-xl space-y-4">
                        <h3 className="text-xs font-bold text-white font-mono uppercase tracking-wider border-b border-white/5 pb-2">Network Statistics</h3>
                        <div className="space-y-2.5 text-xs text-slate-300">
                          <div className="flex justify-between">
                            <span className="text-slate-400 font-sans">Total Hops:</span>
                            <span className="font-bold text-white">{graphStats.connectedCount}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400 font-sans">Suspicious Nodes:</span>
                            <span className="font-bold text-[#F5A623]">{graphStats.suspiciousCount}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400 font-sans">Flagged Mules:</span>
                            <span className="font-bold text-[#FF5C6C]">{graphStats.muleCount}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400 font-sans">Shell Entities:</span>
                            <span className="font-bold text-[#7C3AED]">{graphStats.shellCount}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400 font-sans">Offshore Hops:</span>
                            <span className="font-bold text-white">{graphStats.offshoreCount}</span>
                          </div>
                          <div className="flex justify-between border-t border-white/5 pt-2 font-mono">
                            <span className="text-slate-400 font-sans">Largest Wire:</span>
                            <span className="font-bold text-white">${graphStats.largestTransfer.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between font-mono">
                            <span className="text-slate-400 font-sans">Avg Wire:</span>
                            <span className="text-white">${graphStats.avgTransfer.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between font-mono">
                            <span className="text-slate-400 font-sans">Total Flow:</span>
                            <span className="font-bold text-[#00C896]">${graphStats.totalFlow.toLocaleString()}</span>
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
            <div className="glass-panel p-5 shadow-xl flex flex-wrap gap-4 items-end animate-fadeIn">
              <div className="space-y-1.5 flex-1 min-w-[200px]">
                <label className="text-[10px] font-bold text-slate-400 font-mono uppercase tracking-wider">User ID filter</label>
                <input
                  type="text"
                  placeholder="Enter User ID..."
                  value={auditUserId}
                  onChange={(e) => setAuditUserId(e.target.value)}
                  className="glass-input px-3 py-2 text-sm w-full font-mono focus:outline-none"
                />
              </div>

              <div className="space-y-1.5 min-w-[150px]">
                <label className="text-[10px] font-bold text-slate-400 font-mono uppercase tracking-wider">Action Type</label>
                <select
                  value={auditAction}
                  onChange={(e: any) => setAuditAction(e.target.value)}
                  className="glass-input px-3 py-2 text-sm w-full font-sans focus:outline-none"
                >
                  <option value="">All Actions</option>
                  <option value="allow">Allow</option>
                  <option value="step_up">Step-up</option>
                  <option value="block">Block</option>
                </select>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    if (auditUserId) {
                      const matchingSession = audit?.data?.find((d: any) => d.user_id === auditUserId)?.session_id;
                      if (matchingSession) handleGenerateReport(matchingSession);
                    } else if (audit?.data?.[0]?.session_id) {
                      handleGenerateReport(audit.data[0].session_id);
                    } else {
                      alert('Select a session log entry to compile details.');
                    }
                  }}
                  className="glass-btn-primary px-5 py-2 text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-all"
                >
                  <FileText className="w-4 h-4" /> Generate Report
                </button>
              </div>
            </div>

            <div className="glass-panel overflow-hidden shadow-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white/5 border-b border-white/5 text-[10px] font-bold text-slate-350 font-mono uppercase tracking-wider">
                      <th className="p-4">User ID</th>
                      <th className="p-4">Session ID</th>
                      <th className="p-4">Risk Score</th>
                      <th className="p-4">AI Confidence</th>
                      <th className="p-4">Action</th>
                      <th className="p-4">Timestamp</th>
                      <th className="p-4">Report</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-xs text-slate-300">
                    {auditLoading ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-400">Loading audit records...</td>
                      </tr>
                    ) : !audit?.data || audit.data.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-400">No logs found matching filters.</td>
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
                          className="hover:bg-white/5 cursor-pointer transition-colors"
                        >
                          <td className="p-4 font-mono font-bold text-white">{log.user_id}</td>
                          <td className="p-4 font-mono text-slate-400">{log.session_id}</td>
                          <td className="p-4 font-mono font-semibold text-white">{log.risk_score}</td>
                          <td className="p-4 font-mono text-slate-400">{log.confidence_score}%</td>
                          <td className="p-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${
                                log.action === 'allow'
                                  ? 'bg-[#00C896]/15 text-[#00C896] border-[#00C896]/30'
                                  : log.action === 'block'
                                  ? 'bg-[#FF5C6C]/15 text-[#FF5C6C] border-[#FF5C6C]/30'
                                  : 'bg-[#F5A623]/15 text-[#F5A623] border-[#F5A623]/30'
                              }`}
                            >
                              {log.action}
                            </span>
                          </td>
                          <td className="p-4 text-slate-400 font-mono">{new Date(log.created_at).toLocaleString()}</td>
                          <td className="p-4">
                            <button
                              onClick={(evt) => {
                                evt.stopPropagation();
                                if (log.session_id) {
                                  handleGenerateReport(log.session_id);
                                }
                              }}
                              className="glass-btn-primary px-3.5 py-1.5 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all"
                            >
                              Generate
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="p-4 border-t border-white/5 flex justify-between items-center bg-white/5">
                <span className="text-xs text-slate-450 font-mono">
                  Page {auditPage} of {audit?.pages || 1}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                    disabled={auditPage === 1}
                    className="p-2 bg-white/5 border border-white/5 hover:bg-white/15 disabled:opacity-40 rounded-lg text-white"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setAuditPage((p) => Math.min(audit?.pages || 1, p + 1))}
                    disabled={auditPage === (audit?.pages || 1)}
                    className="p-2 bg-white/5 border border-white/5 hover:bg-white/15 disabled:opacity-40 rounded-lg text-white"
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
              <div className="glass-panel p-6 shadow-xl space-y-4">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-sans">Risk Decision Distribution</h3>
                <div className="h-64 font-mono text-white">
                  {analyticsLoading ? (
                    <div className="w-full h-full bg-white/5 rounded-2xl animate-pulse"></div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics?.distribution || []}>
                        <XAxis dataKey="range" stroke="#94A3B8" fontSize={10} />
                        <YAxis stroke="#94A3B8" fontSize={10} />
                        <Tooltip contentStyle={{ background: '#2B313B', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', fontSize: '12px', color: '#fff' }} />
                        <Bar dataKey="count" fill="#00C896" radius={[4, 4, 0, 0]}>
                          {(analytics?.distribution || []).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={index === 0 ? '#00C896' : index === 1 ? '#F5A623' : '#FF5C6C'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Engine Confidence Trend */}
              <div className="glass-panel p-6 shadow-xl space-y-4">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-sans">Risk and Confidence Timeline</h3>
                <div className="h-64 font-mono text-white">
                  {analyticsLoading ? (
                    <div className="w-full h-full bg-white/5 rounded-2xl animate-pulse"></div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analytics?.trends || []}>
                        <XAxis dataKey="date" stroke="#94A3B8" fontSize={10} />
                        <YAxis stroke="#94A3B8" fontSize={10} />
                        <Tooltip contentStyle={{ background: '#2B313B', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', fontSize: '12px', color: '#fff' }} />
                        <Area type="monotone" dataKey="avg_confidence" stroke="#3DD6D0" fillOpacity={0.08} fill="#3DD6D0" name="Avg Confidence %" />
                        <Area type="monotone" dataKey="avg_risk" stroke="#FF5C6C" fillOpacity={0.08} fill="#FF5C6C" name="Avg Risk %" />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Fraud and False Positive Rate Trend */}
              <div className="glass-panel p-6 shadow-xl space-y-4 col-span-2">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-sans">Fraud & False Positive Trends (%)</h3>
                <div className="h-72 font-mono text-white">
                  {analyticsLoading ? (
                    <div className="w-full h-full bg-white/5 rounded-2xl animate-pulse"></div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analytics?.trends || []}>
                        <XAxis dataKey="date" stroke="#94A3B8" fontSize={10} />
                        <YAxis stroke="#94A3B8" fontSize={10} />
                        <Tooltip contentStyle={{ background: '#2B313B', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', fontSize: '12px', color: '#fff' }} />
                        <Legend wrapperStyle={{ fontSize: '10px' }} />
                        <Area type="monotone" dataKey="fraud_rate" stroke="#FF5C6C" fillOpacity={0.08} fill="#FF5C6C" name="Confirmed Fraud" />
                        <Area type="monotone" dataKey="false_positive_rate" stroke="#F5A623" fillOpacity={0.08} fill="#F5A623" name="False Positives" />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Global Forensic Report Modal */}
      {showReportModal && reportData && (
        <div className="fixed inset-0 z-50 bg-[#181A1F]/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto no-print">
          <div className="bg-[#181A1F] rounded-3xl border border-white/5 shadow-2xl max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden animate-fadeIn">
            {/* Header controls */}
            <div className="p-5 border-b border-white/5 flex items-center justify-between bg-white/5">
              <div className="flex items-center gap-2 text-white">
                <FileText className="w-5 h-5 text-[#00C896]" />
                <span className="font-bold text-sm uppercase tracking-wider font-sans">QuantraCorrelate Audit Bureau</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleDownloadPdf(reportData)}
                  className="glass-btn-primary px-4 py-2 text-white text-xs font-semibold uppercase tracking-wider rounded-xl transition-all"
                >
                  Download Investigation PDF
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-[#00C896] hover:bg-[#059669] text-white text-xs font-semibold uppercase tracking-wider rounded-xl transition-colors"
                >
                  Print Investigation Report
                </button>
                <button
                  onClick={() => {
                    setShowReportModal(false);
                    setReportData(null);
                  }}
                  className="glass-btn-secondary px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-xl transition-all"
                >
                  Close
                </button>
              </div>
            </div>

            {/* Print style overrides injection */}
            <style>{`
              @media print {
                body * {
                  visibility: hidden;
                }
                .print-report-container, .print-report-container * {
                  visibility: visible;
                }
                .print-report-container {
                  position: absolute;
                  left: 0;
                  top: 0;
                  width: 100%;
                  background: white !important;
                  color: black !important;
                  padding: 20mm !important;
                }
                .no-print {
                  display: none !important;
                }
              }
            `}</style>

            {/* Scrollable Report Content View */}
            <div className="flex-1 p-8 overflow-y-auto space-y-8 bg-white text-slate-900 print-report-container" id="printable-report-body">
              {/* PAGE 1: COVER PAGE */}
              <div className="min-h-[260mm] flex flex-col justify-between border-4 border-[#111827] p-8 rounded-xl bg-[#22262E] text-white">
                <div className="space-y-6">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-8 h-8 text-[#00C896]" />
                    <span className="text-xl font-bold tracking-wider">QuantraCorrelate SOC</span>
                  </div>
                  
                  <div className="h-0.5 bg-[#00C896] my-4"></div>

                  <div className="space-y-2">
                    <span className="text-xs uppercase tracking-widest text-slate-400 font-mono">Forensic Threat Directory</span>
                    <h1 className="text-4xl font-extrabold tracking-tight">FRAUD INVESTIGATION REPORT</h1>
                    <p className="text-sm text-slate-300">Automated session assessment and rules enforcement data audit.</p>
                  </div>
                </div>

                <div className="space-y-4 font-mono text-xs">
                  <div className="grid grid-cols-2 gap-y-2 border-t border-[#374151] pt-6 text-slate-300">
                    <div>REPORT ID:</div>
                    <div className="font-bold text-white uppercase">RPT-{reportData.decision?.id?.slice(0, 8) || 'GEN'}</div>
                    
                    <div>CLASSIFICATION:</div>
                    <div className="font-bold text-rose-500 uppercase">CLASSIFIED // STRICTLY CONFIDENTIAL</div>
                    
                    <div>GENERATED DATE:</div>
                    <div className="font-bold text-white">{new Date().toLocaleDateString()}</div>
                    
                    <div>INVESTIGATOR:</div>
                    <div className="font-bold text-white">Quantra Correlate Security Operations Unit</div>
                    
                    <div>TARGET USER:</div>
                    <div className="font-bold text-white">{reportData.decision?.user_id || 'N/A'}</div>
                  </div>
                </div>
              </div>

              {/* PAGE 2: EXECUTIVE SUMMARY & PROFILE */}
              <div className="space-y-6 pt-12 border-t border-slate-200">
                <div className="flex justify-between items-baseline border-b border-slate-900 pb-2">
                  <h2 className="text-lg font-bold text-[#00C896] uppercase tracking-wider">1. Executive Summary & Assessment</h2>
                  <span className="text-[10px] font-mono text-slate-400">Section 01</span>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <span className="font-bold text-[#111827]">DECISION CRITERIA</span>
                    <div className="space-y-1">
                      <p><span className="text-slate-500">Risk Score:</span> <span className="font-mono font-bold text-[#DC2626]">{reportData.decision?.risk_score} / 100</span></p>
                      <p><span className="text-slate-500">AI Confidence:</span> <span className="font-mono">{reportData.decision?.confidence_score}%</span></p>
                      <p><span className="text-slate-500">Enforcement Action:</span> <span className="font-bold uppercase text-[#DC2626]">{reportData.decision?.action}</span></p>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <span className="font-bold text-[#111827]">CUSTOMER RECORD</span>
                    <div className="space-y-1">
                      <p><span className="text-slate-500">Holder Name:</span> <span className="font-semibold">{reportData.user?.full_name}</span></p>
                      <p><span className="text-slate-500">Email Contact:</span> <span>{reportData.user?.email}</span></p>
                      <p><span className="text-slate-500">Ledger Balance:</span> <span className="font-mono text-emerald-700">${reportData.user?.account_balance?.toLocaleString()}</span></p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <span className="font-bold text-[#111827] uppercase">Device & Network Location Signature</span>
                  <div className="grid grid-cols-3 gap-2 p-3 border border-slate-200 rounded-lg text-[11px]">
                    <p><span className="text-slate-500">Device Signature:</span> <br/><span className="font-mono font-bold">{reportData.telemetry?.device_id}</span></p>
                    <p><span className="text-slate-500">Access IP:</span> <br/><span className="font-mono font-bold">{reportData.telemetry?.ip_address}</span></p>
                    <p><span className="text-slate-500">Location Name:</span> <br/><span className="font-bold">{reportData.telemetry?.location}</span></p>
                  </div>
                </div>
              </div>

              {/* PAGE 3: TRANSACTION AUDIT & AI LOGS */}
              <div className="space-y-6 pt-12 border-t border-slate-200">
                <div className="flex justify-between items-baseline border-b border-slate-900 pb-2">
                  <h2 className="text-lg font-bold text-[#00C896] uppercase tracking-wider">2. Transaction Details & AI Analysis</h2>
                  <span className="text-[10px] font-mono text-slate-400">Section 02</span>
                </div>

                <div className="overflow-hidden border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 font-mono font-semibold uppercase text-slate-500 text-[10px]">
                        <th className="p-3">Beneficiary</th>
                        <th className="p-3">Amount Requested</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Is New Bene</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-slate-100">
                        <td className="p-3 font-mono">{reportData.transaction?.beneficiary_id || 'N/A'}</td>
                        <td className="p-3 font-mono font-semibold text-rose-600">${reportData.transaction?.amount?.toLocaleString()}</td>
                        <td className="p-3 uppercase font-bold text-[#DC2626]">{reportData.decision?.action}</td>
                        <td className="p-3">{reportData.transaction?.is_new_beneficiary ? 'YES' : 'NO'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#111827] uppercase">AI Forensics Reasoning Transcript</span>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 leading-relaxed">
                    {reportData.decision?.reasoning}
                  </div>
                </div>
              </div>

              {/* PAGE 4: COMPLIANCE STANDARDS & SIGN-OFF */}
              <div className="space-y-6 pt-12 border-t border-slate-200">
                <div className="flex justify-between items-baseline border-b border-slate-900 pb-2">
                  <h2 className="text-lg font-bold text-[#00C896] uppercase tracking-wider">3. Compliance Standards & Authorizations</h2>
                  <span className="text-[10px] font-mono text-slate-400">Section 03</span>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 space-y-2.5">
                  <p className="font-bold text-[#111827]">Compliance & Certification Audit Verification:</p>
                  <p>- **PCI DSS v4.0 Requirement 10**: Log storage and network tracing trails successfully saved.</p>
                  <p>- **ISO 27001 Annex A.12**: Operation security and event response standards adhered to.</p>
                  <p>- **SOC 2 Trust Principles**: Confidentiality, integrity, and operational audit trails enforced.</p>
                </div>

                <div className="grid grid-cols-2 gap-8 pt-8 text-xs">
                  <div className="space-y-4">
                    <div className="h-0.2 bg-slate-900"></div>
                    <p className="font-bold uppercase">Lead SOC Forensic Investigator</p>
                    <p className="text-slate-400 italic">Signature Authority</p>
                  </div>
                  <div className="space-y-4">
                    <div className="h-0.2 bg-slate-900"></div>
                    <p className="font-bold uppercase">Chief Compliance Officer</p>
                    <p className="text-slate-400 italic">Signature Authority</p>
                  </div>
                </div>
              </div>

              {/* Page footer disclaimer */}
              <div className="border-t border-slate-200 pt-6 text-[10px] text-slate-400 text-center leading-relaxed">
                This report was automatically compiled by the Quantra Correlate Fraud Intelligence Platform. 
                This document is strictly confidential and prepared solely for authorized regulatory and compliance audit panels.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
