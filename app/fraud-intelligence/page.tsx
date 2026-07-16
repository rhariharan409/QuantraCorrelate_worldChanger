'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import useSWR from 'swr';
import {
  ShieldAlert,
  ShieldCheck,
  Activity,
  Layers,
  FileText,
  PieChart as ChartIcon,
  Globe,
  Play,
  Pause,
  Filter,
  RefreshCw,
  TrendingUp,
  MapPin,
  DollarSign,
  Maximize2,
  Minimize2,
  ChevronRight,
  User,
  Smartphone,
  Info,
  Server,
} from 'lucide-react';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

import dynamicImport from 'next/dynamic';
const MapComponent = dynamicImport(() => import('./MapComponent'), { ssr: false });

// Country Lat/Lng definitions for curved flow mapping
const countryCoords: Record<string, { lat: number; lng: number }> = {
  'India': { lat: 19.0760, lng: 72.8777 },
  'Singapore': { lat: 1.3521, lng: 103.8198 },
  'United States': { lat: 40.7128, lng: -74.0060 },
  'Canada': { lat: 43.6532, lng: -79.3832 },
  'Brazil': { lat: -23.5505, lng: -46.6333 },
  'Germany': { lat: 50.1109, lng: 8.6821 },
  'France': { lat: 48.8566, lng: 2.3522 },
  'Japan': { lat: 35.6762, lng: 139.6503 },
  'Australia': { lat: -33.8688, lng: 151.2093 },
  'South Korea': { lat: 37.5665, lng: 126.9780 },
  'UAE': { lat: 25.2048, lng: 55.2708 },
  'Saudi Arabia': { lat: 24.7136, lng: 46.6753 },
  'South Africa': { lat: -26.2041, lng: 28.0473 },
  'Nigeria': { lat: 6.5244, lng: 3.3792 },
  'United Kingdom': { lat: 51.5074, lng: -0.1278 },
  'Italy': { lat: 45.4642, lng: 9.1900 },
  'Spain': { lat: 40.4168, lng: -3.7038 },
  'Mexico': { lat: 19.4326, lng: -99.1332 },
  'Malaysia': { lat: 3.1390, lng: 101.6869 },
  'Thailand': { lat: 13.7563, lng: 100.5018 }
};

export default function GlobalFraudIntelligence() {
  const [timeline, setTimeline] = useState<'last_hour' | 'today' | '7days' | '30days' | '90days'>('today');
  
  // Filter variables
  const [filterCountry, setFilterCountry] = useState('');
  const [filterDecision, setFilterDecision] = useState('');
  const [filterType, setFilterType] = useState('');
  const [minRisk, setMinRisk] = useState(0);

  // Playback mode state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackTime, setPlaybackTime] = useState(0);

  // UI state overlays
  const [selectedPopup, setSelectedPopup] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);

  // Fetch threat logs
  const filterParams = new URLSearchParams({
    timeline,
    country: filterCountry,
    decision: filterDecision,
    fraud_type: filterType,
    min_risk: minRisk.toString(),
  });

  const { data: threatData, mutate } = useSWR(
    `/api/fraud?${filterParams.toString()}`,
    fetcher,
    { refreshInterval: 5000 }
  );

  // Live attacks tick simulator
  useEffect(() => {
    const attackTicker = setInterval(async () => {
      try {
        const res = await fetch('/api/fraud', { method: 'POST' });
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            const attack = json.data;
            // Push notification
            const message = `${attack.decision === 'block' ? 'Blocked' : 'Step-up'} $${attack.transaction_amount.toLocaleString()} in ${attack.city}, ${attack.country}`;
            setNotifications((prev) => [
              { id: Date.now(), text: message, decision: attack.decision },
              ...prev.slice(0, 4),
            ]);
            mutate();
          }
        }
      } catch (err) {
        console.error(err);
      }
    }, 4000);
    return () => clearInterval(attackTicker);
  }, [mutate]);

  // Handle Playback timeline progress
  useEffect(() => {
    let playInterval: any;
    if (isPlaying) {
      playInterval = setInterval(() => {
        setPlaybackTime((prev) => {
          if (prev >= 100) return 0;
          return prev + 2;
        });
      }, 300);
    }
    return () => clearInterval(playInterval);
  }, [isPlaying]);

  // Filter and sort events based on playback if playing
  const displayedEvents = useMemo(() => {
    const events = threatData?.data || [];
    if (!isPlaying) return events;
    // Map timeline from old to new
    const sorted = [...events].sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    const limit = Math.ceil((playbackTime / 100) * sorted.length);
    return sorted.slice(0, limit);
  }, [threatData?.data, isPlaying, playbackTime]);

  // Analytics Metrics calculations
  const stats = useMemo(() => {
    const total = displayedEvents.length;
    const allowed = displayedEvents.filter((e: any) => e.decision === 'allow').length;
    const stepUp = displayedEvents.filter((e: any) => e.decision === 'step_up').length;
    const blocked = displayedEvents.filter((e: any) => e.decision === 'block').length;
    
    const sumRisk = displayedEvents.reduce((acc: number, e: any) => acc + e.risk_score, 0);
    const avgRisk = total > 0 ? Math.floor(sumRisk / total) : 0;

    const sumConf = displayedEvents.reduce((acc: number, e: any) => acc + e.confidence, 0);
    const avgConf = total > 0 ? Math.floor(sumConf / total) : 0;

    const moneyProtected = displayedEvents
      .filter((e: any) => e.decision === 'block')
      .reduce((acc: number, e: any) => acc + e.transaction_amount, 0);

    // Calculate top countries
    const countryCounts: Record<string, number> = {};
    displayedEvents.forEach((e: any) => {
      countryCounts[e.country] = (countryCounts[e.country] || 0) + 1;
    });
    const topCountries = Object.entries(countryCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    // Calculate top cities
    const cityCounts: Record<string, number> = {};
    displayedEvents.forEach((e: any) => {
      cityCounts[e.city] = (cityCounts[e.city] || 0) + 1;
    });
    const topCities = Object.entries(cityCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return {
      total,
      allowed,
      stepUp,
      blocked,
      avgRisk,
      avgConf,
      moneyProtected,
      topCountries,
      topCities,
    };
  }, [displayedEvents]);

  // Generate curved money paths
  const moneyFlows = useMemo(() => {
    const flows: any[] = [];
    const highRisk = displayedEvents.filter((e: any) => e.risk_score > 60).slice(0, 15);
    
    highRisk.forEach((event: any, idx: number) => {
      const start = countryCoords[event.country];
      // Target is always another financial hub to show exit routes
      const targets = ['United States', 'Singapore', 'UAE', 'United Kingdom', 'Japan'];
      const targetCountry = targets[idx % targets.length];
      const end = countryCoords[targetCountry];

      if (start && end && event.country !== targetCountry) {
        flows.push({
          id: `flow-${idx}-${event.transaction_id}`,
          start,
          end,
          amount: event.transaction_amount,
          risk: event.risk_score,
        });
      }
    });
    return flows;
  }, [displayedEvents]);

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
          <a
            href="/"
            className="px-4 py-2 text-xs rounded-full font-bold transition-all flex items-center gap-1.5 text-slate-300 hover:text-white hover:bg-white/5"
          >
            <Activity className="w-3.5 h-3.5" /> Overview
          </a>
          <span className="px-4 py-2 text-xs bg-gradient-to-r from-[#00C896] to-[#00B8A0] text-white rounded-full font-bold flex items-center gap-1.5 shadow-[0_0_15px_rgba(0,200,150,0.3)]">
            <Globe className="w-3.5 h-3.5" /> Global Map
          </span>
        </nav>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-bold bg-[#00C896]/15 text-[#3DD6D0] border border-[#00C896]/30 uppercase tracking-widest font-mono">
            <Server className="w-3 h-3" /> Live Connected
          </span>
        </div>
      </header>

      {/* Floating Notifications */}
      <div className="fixed bottom-6 right-6 z-55 flex flex-col gap-2 max-w-sm w-full no-print">
        {notifications.map((n) => (
          <div
            key={n.id}
            className="glass-panel p-4 flex items-center gap-3 animate-slideIn backdrop-blur-md"
          >
            <div className={`p-1.5 rounded-full ${n.decision === 'block' ? 'bg-[#FF5C6C]/15 text-[#FF5C6C]' : 'bg-[#F59E0B]/15 text-[#F5A623]'}`}>
              <ShieldAlert className="w-4 h-4" />
            </div>
            <p className="text-xs text-slate-350 font-bold">{n.text}</p>
          </div>
        ))}
      </div>

      <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto space-y-6">
        
        {/* Navigation & Controls toolbar */}
        <div className="glass-panel p-5 flex flex-wrap justify-between items-center gap-4 shadow-xl">
          <div className="flex gap-2">
            {(['last_hour', 'today', '7days', '30days', '90days'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTimeline(t)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors uppercase tracking-wider font-mono ${
                  timeline === t
                    ? 'bg-[#00C896] text-white border-transparent'
                    : 'bg-white/5 text-slate-300 border-white/5 hover:bg-white/10'
                }`}
              >
                {t.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div className="flex gap-3 items-center">
            {/* Playback Mode */}
            <button
              onClick={() => {
                setIsPlaying(!isPlaying);
                if (!isPlaying) setPlaybackTime(0);
              }}
              className={`px-4 py-2 text-xs font-bold rounded-lg border flex items-center gap-2 uppercase tracking-wider transition-colors ${
                isPlaying ? 'bg-[#FF5C6C] text-white border-transparent' : 'bg-white/5 text-slate-300 border-white/5 hover:bg-white/10'
              }`}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isPlaying ? 'Pause Simulation' : 'Run Playback'}
            </button>

            <button
              onClick={() => {
                setFilterCountry('');
                setFilterDecision('');
                setFilterType('');
                setMinRisk(0);
                mutate();
              }}
              className="p-2 bg-white/5 border border-white/5 hover:bg-white/10 rounded-lg text-slate-300 transition-colors"
              title="Reset Filters"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Playback status slider */}
        {isPlaying && (
          <div className="glass-panel p-4 shadow-xl space-y-2">
            <div className="flex justify-between text-xs text-slate-400">
              <span>Playback Timeline Progress</span>
              <span className="font-mono font-bold text-[#3DD6D0]">{playbackTime}%</span>
            </div>
            <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
              <div className="bg-[#22D3EE] h-1.5" style={{ width: `${playbackTime}%` }}></div>
            </div>
          </div>
        )}

        {/* Intelligence Filters section */}
        <div className="glass-panel p-5 shadow-xl grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 font-mono uppercase tracking-wider">Target Country</label>
            <select
              value={filterCountry}
              onChange={(e) => setFilterCountry(e.target.value)}
              className="glass-input px-3 py-2 text-xs w-full focus:outline-none"
            >
              <option value="">All Countries</option>
              {Object.keys(countryCoords).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 font-mono uppercase tracking-wider">Decision</label>
            <select
              value={filterDecision}
              onChange={(e) => setFilterDecision(e.target.value)}
              className="glass-input px-3 py-2 text-xs w-full focus:outline-none"
            >
              <option value="">All Decisions</option>
              <option value="allow">Allow</option>
              <option value="step_up">Step-up</option>
              <option value="block">Block</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 font-mono uppercase tracking-wider">Threat Modality</label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="glass-input px-3 py-2 text-xs w-full focus:outline-none"
            >
              <option value="">All Threat Types</option>
              <option value="Account Takeover (ATO)">Account Takeover</option>
              <option value="Synthetic Identity Fraud">Synthetic Identity</option>
              <option value="Phishing Injection">Phishing Injection</option>
              <option value="Credential Stuffing">Credential Stuffing</option>
              <option value="Card Not Present (CNP)">Card Not Present</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 font-mono uppercase tracking-wider">Minimum Risk: {minRisk}</label>
            <input
              type="range"
              min="0"
              max="90"
              value={minRisk}
              onChange={(e) => setMinRisk(parseInt(e.target.value))}
              className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#2563EB] mt-2"
            />
          </div>
        </div>

        {/* Main Display Map & Stats Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Map Viewer */}
          <div className="lg:col-span-3 glass-panel overflow-hidden shadow-2xl h-[550px] relative select-none">
            <MapComponent
              events={displayedEvents}
              moneyFlows={moneyFlows}
              onSelectPopup={(e) => setSelectedPopup(e)}
              filterCountry={filterCountry}
              setFilterCountry={setFilterCountry}
            />

            {/* Marker details popup overlay */}
            {selectedPopup && (
              <div className="absolute top-4 left-4 bg-[#181A1F]/90 border border-white/5 p-4 rounded-2xl shadow-2xl text-xs max-w-sm space-y-2.5 z-50 backdrop-blur-md">
                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                  <h4 className="font-bold text-white uppercase tracking-wide font-sans">Threat Vector Details</h4>
                  <button
                    onClick={() => setSelectedPopup(null)}
                    className="text-slate-450 hover:text-white text-xs font-semibold"
                  >
                    Close
                  </button>
                </div>

                <div className="space-y-1.5 text-slate-300 font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-450">Customer Name:</span>
                    <span className="font-bold text-white font-sans">{selectedPopup.customer_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-455">Location:</span>
                    <span className="font-sans">{selectedPopup.city}, {selectedPopup.country}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-455">Target Institution:</span>
                    <span className="font-sans">{selectedPopup.bank}</span>
                  </div>
                  <div className="flex justify-between border-t border-white/5 pt-1.5">
                    <span className="text-slate-450">Amount:</span>
                    <span className="font-bold text-[#3DD6D0]">
                      ${selectedPopup.transaction_amount?.toLocaleString()} {selectedPopup.currency}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-450">Risk / Confidence:</span>
                    <span className="font-semibold">
                      {selectedPopup.risk_score} / {selectedPopup.confidence}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-450">Action Code:</span>
                    <span className="uppercase font-bold text-[#FF5C6C]">{selectedPopup.decision}</span>
                  </div>
                  <div className="flex justify-between border-t border-white/5 pt-1.5">
                    <span className="text-slate-450">Threat Type:</span>
                    <span className="text-[#00C896] font-semibold font-sans">{selectedPopup.fraud_type}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Side Panel */}
          <div className="space-y-6">
            {/* Stat Counters */}
            <div className="glass-panel p-5 shadow-xl space-y-4">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-sans border-b border-white/5 pb-2">
                Operational Metrics
              </h3>
              
              <div className="space-y-3.5 text-xs text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Logged Incidents:</span>
                  <span className="font-bold font-mono text-white">{stats.total}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#00C896] font-semibold">Allowed Transactions:</span>
                  <span className="font-bold font-mono text-[#00C896]">{stats.allowed}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#F5A623] font-semibold">Verification Step-ups:</span>
                  <span className="font-bold font-mono text-[#F5A623]">{stats.stepUp}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#FF5C6C] font-semibold">Blocked Fraud attempts:</span>
                  <span className="font-bold font-mono text-[#FF5C6C]">{stats.blocked}</span>
                </div>
                <div className="flex justify-between border-t border-white/5 pt-2">
                  <span className="text-slate-400 font-semibold">Money Protected:</span>
                  <span className="font-mono font-bold text-[#00C896]">${stats.moneyProtected.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Mean Risk Rating:</span>
                  <span className="font-mono text-white">{stats.avgRisk}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Mean Confidence:</span>
                  <span className="font-mono text-[#00C896]">{stats.avgConf}%</span>
                </div>
              </div>
            </div>

            {/* Geographical Hotspots lists */}
            <div className="glass-panel p-5 shadow-xl space-y-4">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-sans border-b border-white/5 pb-2">
                Top Country Threat Clusters
              </h3>
              <div className="space-y-2 text-xs">
                {stats.topCountries.length === 0 ? (
                  <p className="text-slate-400 text-center">No telemetry clusters analyzed.</p>
                ) : (
                  stats.topCountries.map(([country, count]) => (
                    <div key={country} className="flex justify-between items-center text-slate-300">
                      <span className="font-semibold">{country}</span>
                      <span className="font-mono bg-white/5 px-2 py-0.5 border border-white/5 rounded font-bold">
                        {count} hits
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="glass-panel p-5 shadow-xl space-y-4">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-sans border-b border-white/5 pb-2">
                Top City Target Vectors
              </h3>
              <div className="space-y-2 text-xs">
                {stats.topCities.length === 0 ? (
                  <p className="text-slate-400 text-center">No city data available.</p>
                ) : (
                  stats.topCities.map(([city, count]) => (
                    <div key={city} className="flex justify-between items-center text-slate-300">
                      <span className="font-semibold">{city}</span>
                      <span className="font-mono bg-white/5 px-2 py-0.5 border border-white/5 rounded font-bold">
                        {count} hits
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
