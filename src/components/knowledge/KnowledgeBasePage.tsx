import React, { useState, useEffect } from 'react';
import {
  Compass,
  TrendingUp,
  Play,
  Plus,
  BookOpen,
  FlaskConical,
  Award,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Edit,
  Eye,
  Activity,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  History,
  Tag,
  Shield,
  BarChart2,
  Search,
  Filter,
  Check,
  RefreshCw,
  Sliders,
  DollarSign,
  Calendar,
  Globe,
  Radio,
  Zap,
  Target,
  Clock,
  ExternalLink,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { api } from '../../services/api';
import {
  StrategyDefinition,
  Observation,
  BacktestResult,
  SymbolAutoDetectProfile,
  MarketNewsItem,
  EconomicEvent,
  SymbolNewsImpact,
  ComprehensivePatternResult,
  TickMovement,
} from '../../types';

export const KnowledgeBasePage: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<
    'auto-detect' | 'news' | 'patterns' | 'strategies' | 'backtests' | 'observations'
  >('auto-detect');

  // Core Data
  const [strategies, setStrategies] = useState<StrategyDefinition[]>([]);
  const [observations, setObservations] = useState<Observation[]>([]);
  const [backtests, setBacktests] = useState<BacktestResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Auto-Detect State
  const [selectedSymbol, setSelectedSymbol] = useState('EURUSD');
  const [autoDetectProfile, setAutoDetectProfile] = useState<SymbolAutoDetectProfile | null>(null);
  const [detectLoading, setDetectLoading] = useState(false);
  const [eaActionLoading, setEaActionLoading] = useState<string | null>(null);
  const [pulledTicks, setPulledTicks] = useState<TickMovement[]>([]);

  // News & Calendar State
  const [newsList, setNewsList] = useState<MarketNewsItem[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<EconomicEvent[]>([]);
  const [activeAlerts, setActiveAlerts] = useState<string[]>([]);
  const [newsImpact, setNewsImpact] = useState<SymbolNewsImpact | null>(null);
  const [newsLoading, setNewsLoading] = useState(false);

  // Pattern Recognition State
  const [patternResult, setPatternResult] = useState<ComprehensivePatternResult | null>(null);
  const [patternsLoading, setPatternsLoading] = useState(false);

  // Strategy & Backtest States
  const [selectedStrategy, setSelectedStrategy] = useState<StrategyDefinition | null>(null);
  const [activeBacktestResult, setActiveBacktestResult] = useState<BacktestResult | null>(null);
  const [strategySearch, setStrategySearch] = useState('');
  const [obsCategoryFilter, setObsCategoryFilter] = useState('all');
  const [showStrategyModal, setShowStrategyModal] = useState(false);
  const [showObsModal, setShowObsModal] = useState(false);
  const [backtestingStrategyId, setBacktestingStrategyId] = useState<string | null>(null);

  // Knowledge Telemetry Stats
  const [knowledgeStats, setKnowledgeStats] = useState<any>(null);

  // Strategy Form
  const [stratForm, setStratForm] = useState<{
    id?: string;
    name: string;
    description: string;
    type: StrategyDefinition['type'];
    symbol: string;
    timeframe: string;
    rsiOversold: number;
    rsiOverbought: number;
    fastEmaPeriod: number;
    slowEmaPeriod: number;
    stopLossPoints: number;
    takeProfitPoints: number;
    lotSize: number;
    maxHoldBars: number;
    tags: string;
    notes: string;
    status: 'active' | 'draft' | 'archived';
  }>({
    name: '',
    description: '',
    type: 'RSI_REVERSAL',
    symbol: 'EURUSD',
    timeframe: 'M1',
    rsiOversold: 30,
    rsiOverbought: 70,
    fastEmaPeriod: 9,
    slowEmaPeriod: 21,
    stopLossPoints: 300,
    takeProfitPoints: 600,
    lotSize: 0.1,
    maxHoldBars: 50,
    tags: 'RSI, Scalping',
    notes: '',
    status: 'active',
  });

  // Observation Form
  const [obsForm, setObsForm] = useState<{
    title: string;
    content: string;
    symbol: string;
    timeframe: string;
    category: Observation['category'];
    tags: string;
  }>({
    title: '',
    content: '',
    symbol: 'EURUSD',
    timeframe: 'M1',
    category: 'market_insight',
    tags: 'execution, spread',
  });

  useEffect(() => {
    loadInitialData();
    loadAutoDetect(selectedSymbol);
    loadNewsAndCalendar(selectedSymbol);
    loadPatterns(selectedSymbol);
  }, []);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [stratRes, obsRes, btRes, statsRes] = await Promise.all([
        api.getStrategies().catch(() => ({ strategies: [] })),
        api.getObservations().catch(() => ({ observations: [] })),
        api.getBacktestHistory().catch(() => ({ results: [] })),
        api.getKnowledgeStats().catch(() => ({ knowledge: null })),
      ]);
      setStrategies(stratRes.strategies || []);
      setObservations(obsRes.observations || []);
      setBacktests(btRes.results || []);
      setKnowledgeStats(statsRes.knowledge);
      if (btRes.results?.length > 0) {
        setActiveBacktestResult(btRes.results[0]);
      }
    } catch (err: any) {
      console.error('Error loading knowledge data:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadAutoDetect = async (sym: string) => {
    setDetectLoading(true);
    try {
      const res = await api.getAutoDetectProfile(sym);
      if (res.success && res.profile) {
        setAutoDetectProfile(res.profile);
      }
      // Also check cached ticks
      const tickRes = await api.getCachedTicks(sym).catch(() => ({ ticks: [] }));
      if (tickRes.ticks && tickRes.ticks.length > 0) {
        setPulledTicks(tickRes.ticks);
      }
    } catch (err: any) {
      console.error('Error in auto-detect:', err);
    } finally {
      setDetectLoading(false);
    }
  };

  const loadNewsAndCalendar = async (sym: string) => {
    setNewsLoading(true);
    try {
      const [newsRes, calRes, impactRes] = await Promise.all([
        api.getNews(sym).catch(() => ({ news: [] })),
        api.getEconomicCalendar(sym).catch(() => ({ events: [], activeAlerts: [] })),
        api.getNewsImpact(sym).catch(() => ({ impact: null })),
      ]);
      setNewsList(newsRes.news || []);
      setCalendarEvents(calRes.events || []);
      setActiveAlerts(calRes.activeAlerts || []);
      setNewsImpact(impactRes.impact);
    } catch (err: any) {
      console.error('Error loading news:', err);
    } finally {
      setNewsLoading(false);
    }
  };

  const loadPatterns = async (sym: string, tf = 'M1') => {
    setPatternsLoading(true);
    try {
      const res = await api.getPatterns(sym, tf);
      if (res.success) {
        setPatternResult(res);
      }
    } catch (err: any) {
      console.error('Error loading patterns:', err);
    } finally {
      setPatternsLoading(false);
    }
  };

  // EA On-Demand Actions
  const handlePullTicksFromEA = async () => {
    setEaActionLoading('ticks');
    try {
      const res = await api.fetchTicksFromEA(selectedSymbol, 100);
      showNotice(`EA Command Dispatched: ${res.message}`, 'success');
      // Wait a moment then fetch cached
      setTimeout(async () => {
        const t = await api.getCachedTicks(selectedSymbol);
        if (t.ticks) setPulledTicks(t.ticks);
        setEaActionLoading(null);
      }, 1500);
    } catch (err: any) {
      showNotice(`Failed to pull ticks: ${err.message}`, 'error');
      setEaActionLoading(null);
    }
  };

  const handlePullHistoryFromEA = async () => {
    setEaActionLoading('history');
    try {
      const res = await api.fetchHistoryFromEA(selectedSymbol, 'M1', 120);
      showNotice(`EA Command Dispatched: ${res.message}`, 'success');
      setTimeout(() => {
        setEaActionLoading(null);
        loadPatterns(selectedSymbol);
      }, 1500);
    } catch (err: any) {
      showNotice(`Failed to pull history: ${err.message}`, 'error');
      setEaActionLoading(null);
    }
  };

  const handlePullSpecFromEA = async () => {
    setEaActionLoading('spec');
    try {
      const res = await api.fetchSpecFromEA(selectedSymbol);
      showNotice(`EA Command Dispatched: ${res.message}`, 'success');
      setTimeout(async () => {
        await loadAutoDetect(selectedSymbol);
        setEaActionLoading(null);
      }, 1500);
    } catch (err: any) {
      showNotice(`Failed to pull spec: ${err.message}`, 'error');
      setEaActionLoading(null);
    }
  };

  const showNotice = (text: string, type: 'success' | 'error') => {
    setStatusMessage({ text, type });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  // Run Backtest
  const handleRunBacktest = async (strategy: StrategyDefinition) => {
    setBacktestingStrategyId(strategy.id);
    try {
      const res = await api.runBacktest(strategy.id, { candleLimit: 300, initialDeposit: 10000 });
      if (res.success && res.result) {
        setBacktests((prev) => [res.result, ...prev]);
        setActiveBacktestResult(res.result);
        setActiveSubTab('backtests');
        showNotice(`Backtest for "${strategy.name}" finished with win rate: ${res.result.winRatePct}%`, 'success');
      }
    } catch (err: any) {
      showNotice(`Backtest error: ${err.message}`, 'error');
    } finally {
      setBacktestingStrategyId(null);
    }
  };

  // Save Strategy
  const handleSaveStrategy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Partial<StrategyDefinition> = {
        id: stratForm.id,
        name: stratForm.name,
        description: stratForm.description,
        type: stratForm.type,
        symbol: stratForm.symbol,
        timeframe: stratForm.timeframe,
        status: stratForm.status,
        tags: stratForm.tags.split(',').map((t) => t.trim()).filter(Boolean),
        notes: stratForm.notes,
        parameters: {
          rsiOversold: Number(stratForm.rsiOversold),
          rsiOverbought: Number(stratForm.rsiOverbought),
          fastEmaPeriod: Number(stratForm.fastEmaPeriod),
          slowEmaPeriod: Number(stratForm.slowEmaPeriod),
          stopLossPoints: Number(stratForm.stopLossPoints),
          takeProfitPoints: Number(stratForm.takeProfitPoints),
          lotSize: Number(stratForm.lotSize),
          maxHoldBars: Number(stratForm.maxHoldBars),
        },
      };

      const res = await api.saveStrategy(payload);
      if (res.success) {
        showNotice(`Strategy "${stratForm.name}" saved to knowledge base`, 'success');
        setShowStrategyModal(false);
        loadInitialData();
      }
    } catch (err: any) {
      showNotice(`Error saving strategy: ${err.message}`, 'error');
    }
  };

  // Save Observation
  const handleSaveObservation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        title: obsForm.title,
        content: obsForm.content,
        symbol: obsForm.symbol,
        timeframe: obsForm.timeframe,
        category: obsForm.category,
        tags: obsForm.tags.split(',').map((t) => t.trim()).filter(Boolean),
      };
      const res = await api.saveObservation(payload);
      if (res.success) {
        showNotice(`Observation "${obsForm.title}" recorded`, 'success');
        setShowObsModal(false);
        loadInitialData();
      }
    } catch (err: any) {
      showNotice(`Error recording observation: ${err.message}`, 'error');
    }
  };

  const handleSelectSymbol = (sym: string) => {
    setSelectedSymbol(sym);
    loadAutoDetect(sym);
    loadNewsAndCalendar(sym);
    loadPatterns(sym);
  };

  const filteredStrategies = strategies.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(strategySearch.toLowerCase()) ||
      s.symbol.toLowerCase().includes(strategySearch.toLowerCase()) ||
      s.type.toLowerCase().includes(strategySearch.toLowerCase());
    return matchesSearch;
  });

  const filteredObservations = observations.filter((o) => {
    if (obsCategoryFilter === 'all') return true;
    return o.category === obsCategoryFilter;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner & Status */}
      {statusMessage && (
        <div
          className={`flex items-center gap-2 p-3.5 rounded-xl border text-sm font-medium transition-all ${
            statusMessage.type === 'success'
              ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800'
              : 'bg-rose-950/70 text-rose-300 border-rose-800'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-rose-400" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Header & Sub-Tab Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-cyan-950 border border-cyan-800 flex items-center justify-center text-cyan-400 shadow-sm">
                <BookOpen className="h-4 w-4" />
              </div>
              <h1 className="text-xl font-bold text-white tracking-tight">
                Quantitative Knowledge Base & Intelligence Hub
              </h1>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                /backend/knowledgebase
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Centralized repository of symbol auto-detection mechanics, online event news, candlestick & indicator patterns, algorithmic strategies, and backtest evaluations.
            </p>
          </div>

          {/* Quick Symbol Picker */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-mono">Active Symbol:</span>
            <div className="flex items-center gap-1.5 bg-slate-800/90 border border-slate-700 rounded-lg px-2.5 py-1">
              <select
                value={selectedSymbol}
                onChange={(e) => handleSelectSymbol(e.target.value)}
                className="bg-transparent text-white font-mono text-xs font-bold focus:outline-none cursor-pointer"
              >
                <option value="EURUSD" className="bg-slate-900 text-white">EURUSD</option>
                <option value="GBPUSD" className="bg-slate-900 text-white">GBPUSD</option>
                <option value="USDJPY" className="bg-slate-900 text-white">USDJPY</option>
                <option value="XAUUSD" className="bg-slate-900 text-white">XAUUSD (Gold)</option>
                <option value="BTCUSD" className="bg-slate-900 text-white">BTCUSD (Bitcoin)</option>
                <option value="US30" className="bg-slate-900 text-white">US30 (Dow Jones)</option>
                <option value="EURGBP" className="bg-slate-900 text-white">EURGBP</option>
                <option value="AUDUSD" className="bg-slate-900 text-white">AUDUSD</option>
              </select>
            </div>
            <button
              onClick={() => {
                loadAutoDetect(selectedSymbol);
                loadNewsAndCalendar(selectedSymbol);
                loadPatterns(selectedSymbol);
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
              title="Refresh Knowledge Data"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Sub-Tabs */}
        <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-slate-800/80">
          <button
            onClick={() => setActiveSubTab('auto-detect')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeSubTab === 'auto-detect'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Symbol Auto-Detect
          </button>

          <button
            onClick={() => setActiveSubTab('news')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all relative ${
              activeSubTab === 'news'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            Online News & Events
            {activeAlerts.length > 0 && (
              <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping absolute -top-0.5 -right-0.5" />
            )}
          </button>

          <button
            onClick={() => setActiveSubTab('patterns')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeSubTab === 'patterns'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            Pattern Recognition
          </button>

          <button
            onClick={() => setActiveSubTab('strategies')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeSubTab === 'strategies'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Strategies & Rules ({strategies.length})
          </button>

          <button
            onClick={() => setActiveSubTab('backtests')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeSubTab === 'backtests'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <BarChart2 className="h-3.5 w-3.5" />
            Backtest Evaluations ({backtests.length})
          </button>

          <button
            onClick={() => setActiveSubTab('observations')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeSubTab === 'observations'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            Telemetry & Observations ({observations.length})
          </button>
        </div>
      </div>

      {/* ==================================================== */}
      {/* SUBTAB 1: SYMBOL AUTO-DETECT & INTELLIGENCE */}
      {/* ==================================================== */}
      {activeSubTab === 'auto-detect' && (
        <div className="space-y-6">
          {/* Action Bar with EA Pull Buttons */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-mono">EA Remote Action:</span>
              <span className="text-xs font-bold text-white font-mono px-2 py-0.5 rounded bg-slate-800">
                {selectedSymbol}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handlePullTicksFromEA}
                disabled={eaActionLoading !== null}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors disabled:opacity-50"
              >
                <Zap className="h-3.5 w-3.5" />
                {eaActionLoading === 'ticks' ? 'Requesting Ticks...' : 'Pull Ticks from EA'}
              </button>

              <button
                onClick={handlePullHistoryFromEA}
                disabled={eaActionLoading !== null}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors disabled:opacity-50"
              >
                <History className="h-3.5 w-3.5" />
                {eaActionLoading === 'history' ? 'Requesting Bars...' : 'Pull Chart History'}
              </button>

              <button
                onClick={handlePullSpecFromEA}
                disabled={eaActionLoading !== null}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-colors disabled:opacity-50"
              >
                <Sliders className="h-3.5 w-3.5" />
                {eaActionLoading === 'spec' ? 'Pulling Specs...' : 'Fetch Broker Specs'}
              </button>
            </div>
          </div>

          {detectLoading ? (
            <div className="p-12 text-center text-slate-400 font-mono text-sm">
              <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-cyan-400" />
              Running auto-detection algorithms on {selectedSymbol}...
            </div>
          ) : autoDetectProfile ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column: Asset Mechanics & Volatility */}
              <div className="space-y-6">
                {/* Profile Card */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-white font-mono">{autoDetectProfile.cleanSymbol}</h2>
                      <p className="text-xs text-slate-400">{autoDetectProfile.displayName}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-cyan-950 text-cyan-300 border border-cyan-800">
                      {autoDetectProfile.assetClass.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-800">
                      <span className="text-[10px] text-slate-400 font-mono uppercase">Current Price</span>
                      <p className="text-base font-bold text-white font-mono mt-0.5">
                        {autoDetectProfile.currentPrice}
                      </p>
                    </div>

                    <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-800">
                      <span className="text-[10px] text-slate-400 font-mono uppercase">Spread (Pips)</span>
                      <p className="text-base font-bold text-emerald-400 font-mono mt-0.5">
                        {autoDetectProfile.spreadPips} pips
                      </p>
                    </div>

                    <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-800">
                      <span className="text-[10px] text-slate-400 font-mono uppercase">ATR (14 bars)</span>
                      <p className="text-base font-bold text-cyan-400 font-mono mt-0.5">
                        {autoDetectProfile.atr14Pips} pips
                      </p>
                    </div>

                    <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-800">
                      <span className="text-[10px] text-slate-400 font-mono uppercase">Average Daily Range</span>
                      <p className="text-base font-bold text-purple-400 font-mono mt-0.5">
                        {autoDetectProfile.adrPips} pips
                      </p>
                    </div>
                  </div>

                  {/* Volatility Meter */}
                  <div className="pt-2">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-slate-400 font-mono">Volatility Rating:</span>
                      <span
                        className={`font-bold font-mono px-2 py-0.5 rounded text-[11px] ${
                          autoDetectProfile.volatilityRating === 'HIGH' || autoDetectProfile.volatilityRating === 'EXTREME'
                            ? 'bg-rose-950 text-rose-300 border border-rose-800'
                            : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        }`}
                      >
                        {autoDetectProfile.volatilityRating}
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          autoDetectProfile.volatilityRating === 'EXTREME'
                            ? 'w-full bg-rose-500'
                            : autoDetectProfile.volatilityRating === 'HIGH'
                            ? 'w-3/4 bg-amber-500'
                            : autoDetectProfile.volatilityRating === 'NORMAL'
                            ? 'w-1/2 bg-cyan-500'
                            : 'w-1/4 bg-emerald-500'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Pip & Contract Sizing */}
                  <div className="border-t border-slate-800/80 pt-3 space-y-1.5 text-xs font-mono">
                    <div className="flex justify-between text-slate-400">
                      <span>Digits / Point:</span>
                      <span className="text-white font-semibold">{autoDetectProfile.digits} / {autoDetectProfile.point}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Standard Contract:</span>
                      <span className="text-white font-semibold">{autoDetectProfile.contractSize.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Spread/ATR Ratio:</span>
                      <span className="text-emerald-400 font-semibold">{autoDetectProfile.spreadToAtrRatio} (Ideal)</span>
                    </div>
                  </div>
                </div>

                {/* Optimal Timeframes */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Clock className="h-4 w-4 text-cyan-400" />
                    Optimal Trading Timeframes
                  </h3>

                  <div className="space-y-2 text-xs font-mono">
                    <div className="flex items-center justify-between bg-slate-800/50 p-2.5 rounded-lg border border-slate-800">
                      <span className="text-slate-400">Scalping / Fast Flow:</span>
                      <div className="flex gap-1.5">
                        {autoDetectProfile.optimalTimeframes.scalping.map((tf) => (
                          <span key={tf} className="px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800 font-bold">
                            {tf}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between bg-slate-800/50 p-2.5 rounded-lg border border-slate-800">
                      <span className="text-slate-400">Intraday / Day Trading:</span>
                      <div className="flex gap-1.5">
                        {autoDetectProfile.optimalTimeframes.dayTrading.map((tf) => (
                          <span key={tf} className="px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800 font-bold">
                            {tf}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between bg-slate-800/50 p-2.5 rounded-lg border border-slate-800">
                      <span className="text-slate-400">Swing / Multi-Day:</span>
                      <div className="flex gap-1.5">
                        {autoDetectProfile.optimalTimeframes.swingTrading.map((tf) => (
                          <span key={tf} className="px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800 font-bold">
                            {tf}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Middle Column: Recommended Strategy Archetypes */}
              <div className="space-y-6">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Target className="h-4 w-4 text-emerald-400" />
                    Recommended Strategy Archetypes
                  </h3>
                  <p className="text-xs text-slate-400">
                    Algorithms ranked by statistical alignment with {autoDetectProfile.cleanSymbol}'s volatility and cyclical behavior:
                  </p>

                  <div className="space-y-3">
                    {autoDetectProfile.recommendedStrategies.map((strat, i) => (
                      <div key={i} className="bg-slate-800/60 border border-slate-800 rounded-xl p-3.5 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm text-white">{strat.name}</span>
                          <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-950 text-emerald-400 border border-emerald-800">
                            {strat.suitabilityScore}% Fit
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">{strat.rationale}</p>
                        <div className="pt-1 flex items-center justify-between text-[11px] font-mono text-cyan-400">
                          <span>Type: {strat.strategyType}</span>
                          <button
                            onClick={() => {
                              setStratForm((prev) => ({
                                ...prev,
                                symbol: autoDetectProfile.cleanSymbol,
                                name: `${autoDetectProfile.cleanSymbol} ${strat.name}`,
                                type: strat.strategyType as any,
                              }));
                              setActiveSubTab('strategies');
                              setShowStrategyModal(true);
                            }}
                            className="hover:underline flex items-center gap-1 font-bold"
                          >
                            Configure Strategy <ChevronRight className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Sizing & Risk Parameters */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Shield className="h-4 w-4 text-cyan-400" />
                    Suggested Risk & Order Parameters
                  </h3>

                  <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                    <div className="bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
                      <span className="text-slate-400">Stop Loss Distance:</span>
                      <p className="text-sm font-bold text-rose-400 mt-0.5">
                        {autoDetectProfile.suggestedRiskParams.stopLossPoints} pts
                      </p>
                    </div>

                    <div className="bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
                      <span className="text-slate-400">Take Profit Target:</span>
                      <p className="text-sm font-bold text-emerald-400 mt-0.5">
                        {autoDetectProfile.suggestedRiskParams.takeProfitPoints} pts
                      </p>
                    </div>

                    <div className="bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
                      <span className="text-slate-400">Trailing Stop Buffer:</span>
                      <p className="text-sm font-bold text-cyan-400 mt-0.5">
                        {autoDetectProfile.suggestedRiskParams.trailingStopPoints} pts
                      </p>
                    </div>

                    <div className="bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
                      <span className="text-slate-400">Conservative Sizing:</span>
                      <p className="text-sm font-bold text-purple-400 mt-0.5">
                        {autoDetectProfile.suggestedRiskParams.lotSizeConservative} lots
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Session Windows & Execution Cautions */}
              <div className="space-y-6">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Globe className="h-4 w-4 text-blue-400" />
                    Market Session Activity
                  </h3>
                  <div className="p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-800/60 text-xs text-cyan-300 font-mono">
                    Peak Liquidity: {autoDetectProfile.bestSessionToTrade}
                  </div>

                  <div className="space-y-2.5">
                    {autoDetectProfile.sessionWindows.map((sw, idx) => (
                      <div key={idx} className="bg-slate-800/40 p-2.5 rounded-xl border border-slate-800 text-xs font-mono">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-200">{sw.session.replace('_', ' ')}</span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              sw.activityLevel === 'PEAK'
                                ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                                : sw.activityLevel === 'HIGH'
                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {sw.activityLevel}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400 block mt-1">{sw.gmtHours}</span>
                        <p className="text-[11px] text-slate-500 font-sans mt-1">{sw.typicalCharacteristics}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Execution Cautions */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-400" />
                    Execution Cautions
                  </h3>
                  <div className="space-y-2">
                    {autoDetectProfile.executionCautions.map((c, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-slate-300 bg-amber-950/20 p-2.5 rounded-lg border border-amber-900/40">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400 mt-1.5 flex-shrink-0" />
                        <span>{c}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* Granular Tick Movement Stream from EA */}
          {pulledTicks.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-cyan-400" />
                  <h3 className="text-sm font-bold text-white">
                    Granular Tick Movements from EA ({selectedSymbol})
                  </h3>
                  <span className="text-xs text-slate-400 font-mono">
                    {pulledTicks.length} ticks recorded
                  </span>
                </div>
                <button
                  onClick={() => setPulledTicks([])}
                  className="text-xs text-slate-400 hover:text-white font-mono"
                >
                  Clear Ticks
                </button>
              </div>

              <div className="overflow-x-auto max-h-64 border border-slate-800 rounded-xl">
                <table className="w-full text-xs font-mono text-left">
                  <thead className="bg-slate-800/80 text-slate-400 uppercase text-[10px] sticky top-0">
                    <tr>
                      <th className="py-2 px-3">Time</th>
                      <th className="py-2 px-3">Bid</th>
                      <th className="py-2 px-3">Ask</th>
                      <th className="py-2 px-3">Spread</th>
                      <th className="py-2 px-3">Last</th>
                      <th className="py-2 px-3">Volume</th>
                      <th className="py-2 px-3">Flags</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-300">
                    {pulledTicks.slice(-20).map((tk, idx) => {
                      const spreadPts = Math.round((tk.ask - tk.bid) * 10000);
                      return (
                        <tr key={idx} className="hover:bg-slate-800/40">
                          <td className="py-1.5 px-3 text-slate-400">{tk.timeIso || new Date(tk.time * 1000).toLocaleTimeString()}</td>
                          <td className="py-1.5 px-3 text-emerald-400 font-bold">{tk.bid}</td>
                          <td className="py-1.5 px-3 text-blue-400 font-bold">{tk.ask}</td>
                          <td className="py-1.5 px-3 text-cyan-400">{spreadPts} pts</td>
                          <td className="py-1.5 px-3">{tk.last > 0 ? tk.last : '-'}</td>
                          <td className="py-1.5 px-3 text-slate-400">{tk.volume}</td>
                          <td className="py-1.5 px-3 text-slate-500 text-[10px]">{tk.flags ?? '-'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================== */}
      {/* SUBTAB 2: ONLINE NEWS & MACROECONOMIC EVENTS */}
      {/* ==================================================== */}
      {activeSubTab === 'news' && (
        <div className="space-y-6">
          {/* Active High-Impact News Alerts */}
          {activeAlerts.length > 0 && (
            <div className="space-y-2">
              {activeAlerts.map((alert, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 p-4 rounded-2xl bg-rose-950/80 border border-rose-800 text-rose-200 text-sm font-bold shadow-lg animate-pulse"
                >
                  <AlertTriangle className="h-5 w-5 text-rose-400 flex-shrink-0" />
                  <span>{alert}</span>
                </div>
              ))}
            </div>
          )}

          {/* Sentiment Gauge & Impact Summary */}
          {newsImpact && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Globe className="h-5 w-5 text-cyan-400" />
                    <h2 className="text-lg font-bold text-white font-mono">
                      Macro & News Impact Analysis: {newsImpact.symbol}
                    </h2>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Live news sentiment aggregated across financial news feeds & central bank updates.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 font-mono uppercase block">Event Risk</span>
                    <span
                      className={`text-xs font-bold font-mono px-2.5 py-0.5 rounded-full ${
                        newsImpact.eventRiskLevel === 'CRITICAL' || newsImpact.eventRiskLevel === 'HIGH'
                          ? 'bg-rose-950 text-rose-300 border border-rose-800'
                          : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                      }`}
                    >
                      {newsImpact.eventRiskLevel} RISK
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 font-mono uppercase block">Net Sentiment</span>
                    <span
                      className={`text-sm font-bold font-mono ${
                        newsImpact.netSentimentScore > 0
                          ? 'text-emerald-400'
                          : newsImpact.netSentimentScore < 0
                          ? 'text-rose-400'
                          : 'text-slate-300'
                      }`}
                    >
                      {newsImpact.netSentimentScore > 0 ? `+${newsImpact.netSentimentScore}` : newsImpact.netSentimentScore} / 100
                    </span>
                  </div>
                </div>
              </div>

              {/* Trading Recommendation Bar */}
              <div className="bg-slate-800/70 border border-slate-700/80 rounded-xl p-3.5 flex items-start gap-3">
                <Target className="h-4 w-4 text-cyan-400 mt-0.5 flex-shrink-0" />
                <div className="text-xs text-slate-300">
                  <span className="font-bold text-cyan-300">Action Recommendation: </span>
                  {newsImpact.tradingRecommendation}
                </div>
              </div>
            </div>
          )}

          {/* Two Columns: Live News Articles & Economic Calendar */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Live Financial News Feed */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Radio className="h-4 w-4 text-cyan-400 animate-pulse" />
                  <h3 className="text-sm font-bold text-white">Live Online Market News</h3>
                </div>
                <span className="text-xs text-slate-400 font-mono">{newsList.length} articles</span>
              </div>

              {newsLoading ? (
                <div className="p-8 text-center text-slate-400 font-mono text-xs">
                  Fetching live news feeds...
                </div>
              ) : newsList.length === 0 ? (
                <div className="p-8 text-center text-slate-500 font-mono text-xs">
                  No direct news matches for this ticker. Showing macro overview.
                </div>
              ) : (
                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                  {newsList.map((item) => (
                    <div
                      key={item.id}
                      className="bg-slate-800/50 hover:bg-slate-800 border border-slate-800 rounded-xl p-3.5 space-y-2 transition-colors"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-slate-400">{item.source} • {new Date(item.publishedAt).toLocaleTimeString()}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.sentiment === 'BULLISH'
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                              : item.sentiment === 'BEARISH'
                              ? 'bg-rose-950 text-rose-400 border border-rose-800'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {item.sentiment}
                        </span>
                      </div>

                      <h4 className="text-xs font-bold text-slate-100 hover:text-cyan-300 leading-snug">
                        <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1">
                          {item.title}
                          <ExternalLink className="h-3 w-3 inline flex-shrink-0" />
                        </a>
                      </h4>

                      <p className="text-[11px] text-slate-400 leading-relaxed">{item.summary}</p>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {item.relevantSymbols.map((sym) => (
                          <span key={sym} className="px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 text-[10px] font-mono">
                            #{sym}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Macroeconomic Calendar */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-purple-400" />
                  <h3 className="text-sm font-bold text-white">Upcoming Macroeconomic Events</h3>
                </div>
                <span className="text-xs text-slate-400 font-mono">Tier-1 & Tier-2</span>
              </div>

              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {calendarEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="bg-slate-800/50 border border-slate-800 rounded-xl p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{evt.currency}</span>
                        <span className="text-slate-400">• {evt.country}</span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          evt.impact === 'HIGH'
                            ? 'bg-rose-950 text-rose-300 border border-rose-800'
                            : 'bg-amber-950 text-amber-300 border border-amber-800'
                        }`}
                      >
                        {evt.impact} IMPACT
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-slate-200">{evt.title}</h4>
                    <p className="text-[11px] text-slate-400">{evt.description}</p>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-[11px] font-mono">
                      <span className="text-slate-400">Time: {new Date(evt.scheduledTime).toLocaleDateString()} {new Date(evt.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      <span className="text-slate-300">Fcst: {evt.forecast || '-'} | Prev: {evt.previous || '-'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* SUBTAB 3: PATTERN RECOGNITION SUITE */}
      {/* ==================================================== */}
      {activeSubTab === 'patterns' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-cyan-400" />
                  <h2 className="text-lg font-bold text-white font-mono">
                    Multi-Model Pattern Recognition ({selectedSymbol})
                  </h2>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Automated scan across Candlestick reversals, RSI/MACD indicator divergences, and Donchian channel breakouts.
                </p>
              </div>

              {patternResult && (
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 font-mono uppercase block">Overall Pattern Bias</span>
                    <span
                      className={`text-xs font-bold font-mono px-3 py-1 rounded-full ${
                        patternResult.overallPatternBias === 'BULLISH'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : patternResult.overallPatternBias === 'BEARISH'
                          ? 'bg-rose-950 text-rose-400 border border-rose-800'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {patternResult.overallPatternBias}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {patternsLoading ? (
            <div className="p-12 text-center text-slate-400 font-mono text-sm">
              <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-cyan-400" />
              Scanning candlestick and indicator structures...
            </div>
          ) : patternResult ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Candlestick Patterns */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-cyan-400" />
                    Candlestick Patterns ({patternResult.candlestick.length})
                  </h3>
                </div>

                {patternResult.candlestick.length === 0 ? (
                  <p className="text-xs text-slate-500 font-mono py-4">No active reversal candles detected on recent bars.</p>
                ) : (
                  <div className="space-y-3">
                    {patternResult.candlestick.map((cp, i) => (
                      <div key={i} className="bg-slate-800/50 border border-slate-800 rounded-xl p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-white">{cp.name}</span>
                          <span
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                              cp.bias === 'BULLISH'
                                ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                                : 'bg-rose-950 text-rose-400 border border-rose-800'
                            }`}
                          >
                            {cp.bias} ({cp.confidence}%)
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">{cp.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Indicator Patterns & Divergences */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Sliders className="h-4 w-4 text-purple-400" />
                    Indicator Signals & Squeezes ({patternResult.indicator.length})
                  </h3>
                </div>

                {patternResult.indicator.length === 0 ? (
                  <p className="text-xs text-slate-500 font-mono py-4">Indicators currently maintaining neutral trajectory.</p>
                ) : (
                  <div className="space-y-3">
                    {patternResult.indicator.map((ip, i) => (
                      <div key={i} className="bg-slate-800/50 border border-slate-800 rounded-xl p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-white">{ip.name}</span>
                          <span
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                              ip.bias === 'BULLISH'
                                ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                                : ip.bias === 'BEARISH'
                                ? 'bg-rose-950 text-rose-400 border border-rose-800'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {ip.bias} ({ip.confidence}%)
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">{ip.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Chart Shape & Breakouts */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Target className="h-4 w-4 text-emerald-400" />
                    Shape Formations & Channels ({patternResult.shape.length})
                  </h3>
                </div>

                {patternResult.shape.length === 0 ? (
                  <p className="text-xs text-slate-500 font-mono py-4">Price oscillating inside standard baseline range.</p>
                ) : (
                  <div className="space-y-3">
                    {patternResult.shape.map((sp, i) => (
                      <div key={i} className="bg-slate-800/50 border border-slate-800 rounded-xl p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-white">{sp.name}</span>
                          <span
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                              sp.bias === 'BULLISH'
                                ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                                : 'bg-rose-950 text-rose-400 border border-rose-800'
                            }`}
                          >
                            {sp.bias}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">{sp.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* ==================================================== */}
      {/* SUBTAB 4: STRATEGIES & RULES */}
      {/* ==================================================== */}
      {activeSubTab === 'strategies' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={strategySearch}
                onChange={(e) => setStrategySearch(e.target.value)}
                placeholder="Search strategies by name, symbol, or type..."
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>

            <button
              onClick={() => {
                setStratForm({
                  name: '',
                  description: '',
                  type: 'RSI_REVERSAL',
                  symbol: selectedSymbol,
                  timeframe: 'M1',
                  rsiOversold: 30,
                  rsiOverbought: 70,
                  fastEmaPeriod: 9,
                  slowEmaPeriod: 21,
                  stopLossPoints: 300,
                  takeProfitPoints: 600,
                  lotSize: 0.1,
                  maxHoldBars: 50,
                  tags: 'Scalping',
                  notes: '',
                  status: 'active',
                });
                setShowStrategyModal(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs transition-colors shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Create Quantitative Strategy
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredStrategies.map((strat) => (
              <div
                key={strat.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 hover:border-slate-700 transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800 uppercase font-bold">
                      {strat.type.replace('_', ' ')}
                    </span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold">
                      {strat.symbol} • {strat.timeframe}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-white">{strat.name}</h3>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">{strat.description}</p>
                  </div>

                  {/* Parameters Grid */}
                  <div className="bg-slate-800/40 p-3 rounded-xl border border-slate-800/80 grid grid-cols-2 gap-2 text-xs font-mono">
                    <div className="text-slate-400">
                      <span>SL: </span>
                      <span className="text-rose-400 font-bold">{strat.parameters?.stopLossPoints || 300} pts</span>
                    </div>
                    <div className="text-slate-400">
                      <span>TP: </span>
                      <span className="text-emerald-400 font-bold">{strat.parameters?.takeProfitPoints || 600} pts</span>
                    </div>
                    <div className="text-slate-400">
                      <span>Lots: </span>
                      <span className="text-white font-bold">{strat.parameters?.lotSize || 0.1}</span>
                    </div>
                    <div className="text-slate-400">
                      <span>Hold: </span>
                      <span className="text-cyan-400 font-bold">{strat.parameters?.maxHoldBars || 50} bars</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                  <button
                    onClick={() => handleRunBacktest(strat)}
                    disabled={backtestingStrategyId === strat.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors disabled:opacity-50"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    {backtestingStrategyId === strat.id ? 'Evaluating...' : 'Run Backtest'}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setStratForm({
                          id: strat.id,
                          name: strat.name,
                          description: strat.description,
                          type: strat.type,
                          symbol: strat.symbol,
                          timeframe: strat.timeframe,
                          rsiOversold: strat.parameters.rsiOversold ?? 30,
                          rsiOverbought: strat.parameters.rsiOverbought ?? 70,
                          fastEmaPeriod: strat.parameters.fastEmaPeriod ?? 9,
                          slowEmaPeriod: strat.parameters.slowEmaPeriod ?? 21,
                          stopLossPoints: strat.parameters.stopLossPoints ?? 300,
                          takeProfitPoints: strat.parameters.takeProfitPoints ?? 600,
                          lotSize: strat.parameters.lotSize ?? 0.1,
                          maxHoldBars: strat.parameters.maxHoldBars ?? 50,
                          tags: strat.tags?.join(', ') || '',
                          notes: strat.notes || '',
                          status: strat.status as any,
                        });
                        setShowStrategyModal(true);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                      title="Edit Strategy"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={async () => {
                        if (confirm(`Delete strategy "${strat.name}"?`)) {
                          await api.deleteStrategy(strat.id);
                          loadInitialData();
                        }
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                      title="Delete Strategy"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* SUBTAB 5: BACKTEST EVALUATIONS */}
      {/* ==================================================== */}
      {activeSubTab === 'backtests' && (
        <div className="space-y-6">
          {activeBacktestResult ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-emerald-400" />
                    <h2 className="text-xl font-bold text-white font-mono">
                      Backtest Report: {activeBacktestResult.strategyName}
                    </h2>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 font-mono">
                    Symbol: {activeBacktestResult.symbol} • TF: {activeBacktestResult.timeframe} • Candles: {activeBacktestResult.candleCount} bars
                  </p>
                </div>

                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="text-slate-400">Net Profit:</span>
                  <span
                    className={`text-base font-bold ${
                      activeBacktestResult.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    ${activeBacktestResult.netProfit.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Metrics Bar */}
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-800 font-mono">
                  <span className="text-[10px] text-slate-400 uppercase">Win Rate</span>
                  <p className="text-base font-bold text-emerald-400 mt-0.5">{activeBacktestResult.winRatePct}%</p>
                </div>

                <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-800 font-mono">
                  <span className="text-[10px] text-slate-400 uppercase">Profit Factor</span>
                  <p className="text-base font-bold text-cyan-400 mt-0.5">{activeBacktestResult.profitFactor}</p>
                </div>

                <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-800 font-mono">
                  <span className="text-[10px] text-slate-400 uppercase">Total Trades</span>
                  <p className="text-base font-bold text-white mt-0.5">{activeBacktestResult.totalTrades}</p>
                </div>

                <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-800 font-mono">
                  <span className="text-[10px] text-slate-400 uppercase">Max Drawdown</span>
                  <p className="text-base font-bold text-rose-400 mt-0.5">{activeBacktestResult.maxDrawdownPct}%</p>
                </div>

                <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-800 font-mono">
                  <span className="text-[10px] text-slate-400 uppercase">Final Equity</span>
                  <p className="text-base font-bold text-white mt-0.5">${activeBacktestResult.finalEquity.toLocaleString()}</p>
                </div>

                <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-800 font-mono">
                  <span className="text-[10px] text-slate-400 uppercase">Win / Loss</span>
                  <p className="text-base font-bold text-slate-300 mt-0.5">
                    {activeBacktestResult.winningTrades} / {activeBacktestResult.losingTrades}
                  </p>
                </div>
              </div>

              {/* Equity Curve Visualizer */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-300 font-mono flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-cyan-400" />
                  Equity Curve Trajectory
                </h3>
                <div className="h-32 bg-slate-950/80 border border-slate-800 rounded-xl p-3 flex items-end gap-1 overflow-x-auto">
                  {activeBacktestResult.equityCurve.map((pt, i) => {
                    const minEq = activeBacktestResult.initialDeposit * 0.95;
                    const maxEq = Math.max(...activeBacktestResult.equityCurve.map((e) => e.equity), activeBacktestResult.initialDeposit * 1.05);
                    const range = maxEq - minEq || 1;
                    const hPct = Math.max(8, Math.min(100, ((pt.equity - minEq) / range) * 100));
                    const isProfit = pt.equity >= activeBacktestResult.initialDeposit;
                    return (
                      <div
                        key={i}
                        className="flex-1 min-w-[6px] rounded-t transition-all group relative cursor-pointer"
                        style={{ height: `${hPct}%` }}
                      >
                        <div
                          className={`w-full h-full rounded-t ${
                            isProfit ? 'bg-emerald-500 hover:bg-emerald-400' : 'bg-rose-500 hover:bg-rose-400'
                          }`}
                        />
                        <div className="opacity-0 group-hover:opacity-100 absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] px-2 py-1 rounded shadow-lg whitespace-nowrap pointer-events-none z-10 font-mono">
                          ${pt.equity.toFixed(2)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Simulated Trades Table */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-300 font-mono flex items-center gap-2">
                  <History className="h-4 w-4 text-slate-400" />
                  Simulated Trade Log ({activeBacktestResult.trades.length} trades)
                </h3>
                <div className="overflow-x-auto max-h-60 border border-slate-800 rounded-xl">
                  <table className="w-full text-xs font-mono text-left">
                    <thead className="bg-slate-800/80 text-slate-400 uppercase text-[10px] sticky top-0">
                      <tr>
                        <th className="py-2 px-3">Type</th>
                        <th className="py-2 px-3">Entry</th>
                        <th className="py-2 px-3">Exit</th>
                        <th className="py-2 px-3">Reason</th>
                        <th className="py-2 px-3">Points</th>
                        <th className="py-2 px-3">Profit USD</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-slate-300">
                      {activeBacktestResult.trades.map((t) => (
                        <tr key={t.id} className="hover:bg-slate-800/40">
                          <td className="py-2 px-3 font-bold">
                            <span className={t.type === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}>{t.type}</span>
                          </td>
                          <td className="py-2 px-3">{t.entryPrice}</td>
                          <td className="py-2 px-3">{t.exitPrice}</td>
                          <td className="py-2 px-3 text-[10px] text-slate-400">{t.exitReason}</td>
                          <td className="py-2 px-3">{t.profitPoints}</td>
                          <td
                            className={`py-2 px-3 font-bold ${
                              t.profitUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            ${t.profitUsd.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 font-mono text-sm">
              No backtest evaluations recorded yet. Run a backtest from the Strategies tab!
            </div>
          )}
        </div>
      )}

      {/* ==================================================== */}
      {/* SUBTAB 6: TELEMETRY & OBSERVATIONS */}
      {/* ==================================================== */}
      {activeSubTab === 'observations' && (
        <div className="space-y-6">
          {/* Telemetry Speed Metrics */}
          {knowledgeStats && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Radio className="h-4 w-4 text-cyan-400 animate-pulse" />
                  <h3 className="text-sm font-bold text-white">Market Telemetry & Velocity Engine</h3>
                </div>
                <span className="text-xs text-slate-400 font-mono">
                  {knowledgeStats.totalObservations} Telemetry Datapoints
                </span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono">
                <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 text-[10px] uppercase">Avg Velocity</span>
                  <p className="text-base font-bold text-cyan-400 mt-0.5">{knowledgeStats.globalAverageSpeed} pts/s</p>
                </div>
                <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 text-[10px] uppercase">Peak Velocity</span>
                  <p className="text-base font-bold text-rose-400 mt-0.5">{knowledgeStats.peakVelocityRegistered} pts/s</p>
                </div>
                <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 text-[10px] uppercase">Tracked Hours</span>
                  <p className="text-base font-bold text-emerald-400 mt-0.5">
                    {Object.keys(knowledgeStats.timeOfDayPatterns || {}).length} UTC windows
                  </p>
                </div>
                <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 text-[10px] uppercase">Last Updated</span>
                  <p className="text-xs font-bold text-slate-300 mt-1 truncate">
                    {new Date(knowledgeStats.lastUpdated).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Observations Action & Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-mono">Filter Category:</span>
              <select
                value={obsCategoryFilter}
                onChange={(e) => setObsCategoryFilter(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white font-mono focus:outline-none"
              >
                <option value="all">All Categories</option>
                <option value="market_insight">Market Insight</option>
                <option value="pattern">Pattern Discovery</option>
                <option value="execution_note">Execution Note</option>
                <option value="anomaly">Anomaly</option>
                <option value="research">Research</option>
              </select>
            </div>

            <button
              onClick={() => setShowObsModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs transition-colors shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Record Market Observation
            </button>
          </div>

          {/* Observations Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredObservations.map((obs) => (
              <div
                key={obs.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 hover:border-slate-700 transition-all flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800 uppercase font-bold">
                      {obs.category.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {new Date(obs.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-white">{obs.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{obs.content}</p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {obs.tags?.map((t) => (
                      <span key={t} className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-mono">
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800 flex justify-end">
                  <button
                    onClick={async () => {
                      if (confirm(`Delete observation "${obs.title}"?`)) {
                        await api.deleteObservation(obs.id);
                        loadInitialData();
                      }
                    }}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: CREATE / EDIT STRATEGY */}
      {/* ==================================================== */}
      {showStrategyModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Compass className="h-4 w-4 text-cyan-400" />
                {stratForm.id ? 'Edit Strategy' : 'New Quantitative Strategy'}
              </h3>
              <button
                onClick={() => setShowStrategyModal(false)}
                className="text-slate-400 hover:text-white font-mono text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveStrategy} className="space-y-4 text-xs font-mono">
              <div>
                <label className="text-slate-400 block mb-1">Strategy Name</label>
                <input
                  type="text"
                  required
                  value={stratForm.name}
                  onChange={(e) => setStratForm({ ...stratForm, name: e.target.value })}
                  placeholder="e.g. Dual EMA Trend Momentum"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Description</label>
                <textarea
                  value={stratForm.description}
                  onChange={(e) => setStratForm({ ...stratForm, description: e.target.value })}
                  placeholder="Summary of entry and exit rationale..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-cyan-500 h-16"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Algorithmic Type</label>
                  <select
                    value={stratForm.type}
                    onChange={(e) => setStratForm({ ...stratForm, type: e.target.value as any })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white focus:outline-none"
                  >
                    <option value="RSI_REVERSAL">RSI Reversal</option>
                    <option value="EMA_CROSSOVER">EMA Crossover</option>
                    <option value="MACD_MOMENTUM">MACD Momentum</option>
                    <option value="BOLLINGER_BREAKOUT">Bollinger Breakout</option>
                    <option value="MULTI_INDICATOR_CONSENSUS">Multi-Indicator Consensus</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Symbol</label>
                  <input
                    type="text"
                    required
                    value={stratForm.symbol}
                    onChange={(e) => setStratForm({ ...stratForm, symbol: e.target.value.toUpperCase() })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Timeframe</label>
                  <select
                    value={stratForm.timeframe}
                    onChange={(e) => setStratForm({ ...stratForm, timeframe: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white focus:outline-none"
                  >
                    <option value="M1">M1</option>
                    <option value="M5">M5</option>
                    <option value="M15">M15</option>
                    <option value="H1">H1</option>
                    <option value="H4">H4</option>
                    <option value="D1">D1</option>
                  </select>
                </div>
              </div>

              {/* Dynamic Parameter Fields */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-800/40 p-3 rounded-xl border border-slate-800">
                <div>
                  <label className="text-slate-400 block mb-1">Stop Loss (pts)</label>
                  <input
                    type="number"
                    value={stratForm.stopLossPoints}
                    onChange={(e) => setStratForm({ ...stratForm, stopLossPoints: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-rose-400 font-bold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Take Profit (pts)</label>
                  <input
                    type="number"
                    value={stratForm.takeProfitPoints}
                    onChange={(e) => setStratForm({ ...stratForm, takeProfitPoints: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-emerald-400 font-bold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Lot Size</label>
                  <input
                    type="number"
                    step="0.01"
                    value={stratForm.lotSize}
                    onChange={(e) => setStratForm({ ...stratForm, lotSize: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white font-bold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Max Hold Bars</label>
                  <input
                    type="number"
                    value={stratForm.maxHoldBars}
                    onChange={(e) => setStratForm({ ...stratForm, maxHoldBars: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-cyan-400 font-bold focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={stratForm.tags}
                  onChange={(e) => setStratForm({ ...stratForm, tags: e.target.value })}
                  placeholder="e.g. Trend, Gold, Scalping"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowStrategyModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-cyan-600 text-white font-bold hover:bg-cyan-500 shadow-sm"
                >
                  Save Strategy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: RECORD OBSERVATION */}
      {/* ==================================================== */}
      {showObsModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Radio className="h-4 w-4 text-cyan-400" />
                Record Market Observation
              </h3>
              <button
                onClick={() => setShowObsModal(false)}
                className="text-slate-400 hover:text-white font-mono text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveObservation} className="space-y-4 text-xs font-mono">
              <div>
                <label className="text-slate-400 block mb-1">Headline</label>
                <input
                  type="text"
                  required
                  value={obsForm.title}
                  onChange={(e) => setObsForm({ ...obsForm, title: e.target.value })}
                  placeholder="e.g. London Open EURUSD Liquidity Spike"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Detailed Findings & Notes</label>
                <textarea
                  required
                  value={obsForm.content}
                  onChange={(e) => setObsForm({ ...obsForm, content: e.target.value })}
                  placeholder="Observed price reaction, spread fluctuations, or order book dynamics..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-cyan-500 h-24"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Category</label>
                  <select
                    value={obsForm.category}
                    onChange={(e) => setObsForm({ ...obsForm, category: e.target.value as any })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white focus:outline-none"
                  >
                    <option value="market_insight">Market Insight</option>
                    <option value="pattern">Pattern</option>
                    <option value="execution_note">Execution Note</option>
                    <option value="anomaly">Anomaly</option>
                    <option value="research">Research</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Symbol</label>
                  <input
                    type="text"
                    value={obsForm.symbol}
                    onChange={(e) => setObsForm({ ...obsForm, symbol: e.target.value.toUpperCase() })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Timeframe</label>
                  <input
                    type="text"
                    value={obsForm.timeframe}
                    onChange={(e) => setObsForm({ ...obsForm, timeframe: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={obsForm.tags}
                  onChange={(e) => setObsForm({ ...obsForm, tags: e.target.value })}
                  placeholder="e.g. LondonOpen, HighSpread, NewsImpulse"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowObsModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 font-bold hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-cyan-600 text-white font-bold hover:bg-cyan-500 shadow-sm"
                >
                  Save Observation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
