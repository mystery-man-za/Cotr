import { AppState, MCPToolDefinition, RiskGuardConfig, TradeCommand } from '../types';

export const api = {
  async getState(): Promise<AppState> {
    const res = await fetch('/api/state');
    if (!res.ok) throw new Error('Failed to fetch state');
    return res.json();
  },

  async sendCommand(command: {
    action: TradeCommand['action'];
    symbol?: string;
    orderType?: TradeCommand['orderType'];
    volume?: number;
    price?: number;
    sl?: number;
    tp?: number;
    ticket?: number;
    magic?: number;
    comment?: string;
    source?: TradeCommand['source'];
  }): Promise<{ success: boolean; commandId?: string; error?: string }> {
    const res = await fetch('/api/commands', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(command),
    });
    return res.json();
  },

  async updateRisk(risk: Partial<RiskGuardConfig>): Promise<{ status: string; riskGuard: RiskGuardConfig }> {
    const res = await fetch('/api/risk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(risk),
    });
    return res.json();
  },

  async toggleKillSwitch(active: boolean): Promise<{ status: string; emergencyKillSwitch: boolean }> {
    const res = await fetch('/api/kill-switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active }),
    });
    return res.json();
  },

  async getMcpTools(): Promise<{ tools: MCPToolDefinition[] }> {
    const res = await fetch('/api/mcp/tools');
    return res.json();
  },

  async executeMcpTool(name: string, args: Record<string, any>): Promise<{ success: boolean; result?: any; error?: string }> {
    const res = await fetch(`/api/mcp/tools/${name}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    return res.json();
  },

  async callMcpJsonRpc(body: any): Promise<any> {
    const res = await fetch('/api/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.json();
  },

  async getEaCode(): Promise<{ code: string }> {
    const res = await fetch('/api/ea/code');
    return res.json();
  },

  async checkBridgeHealth(url = '/health'): Promise<{ ok: boolean; data?: any; latencyMs: number }> {
    const start = performance.now();
    try {
      const res = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(2000) });
      const latencyMs = Math.round(performance.now() - start);
      if (res.ok) {
        const data = await res.json();
        return { ok: true, data, latencyMs };
      }
      return { ok: false, latencyMs };
    } catch {
      return { ok: false, latencyMs: Math.round(performance.now() - start) };
    }
  },

  async simulateTick(symbol: string, bid?: number, ask?: number) {
    const res = await fetch('/api/simulate-tick', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbol, bid, ask }),
    });
    return res.json();
  },

  async getDatabaseAnalytics(): Promise<any> {
    const res = await fetch('/api/database/analytics');
    if (!res.ok) throw new Error('Failed to fetch database analytics');
    return res.json();
  },

  async getDatabaseOrders(limit = 100): Promise<{ orders: any[] }> {
    const res = await fetch(`/api/database/orders?limit=${limit}`);
    if (!res.ok) throw new Error('Failed to fetch database orders');
    return res.json();
  },

  async pruneDatabase(): Promise<{ success: boolean; purgedUnexecutedOrders: number; message: string }> {
    const res = await fetch('/api/database/prune', { method: 'POST' });
    if (!res.ok) throw new Error('Failed to prune database');
    return res.json();
  },

  // Strategies Knowledge Base
  async getStrategies(symbol?: string): Promise<{ strategies: any[] }> {
    const url = symbol ? `/api/strategies?symbol=${encodeURIComponent(symbol)}` : '/api/strategies';
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch strategies');
    return res.json();
  },

  async saveStrategy(strategy: any): Promise<{ success: boolean; strategy: any }> {
    const res = await fetch('/api/strategies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(strategy),
    });
    if (!res.ok) throw new Error('Failed to save strategy');
    return res.json();
  },

  async deleteStrategy(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`/api/strategies/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete strategy');
    return res.json();
  },

  async runBacktest(strategyId: string, options?: { candleLimit?: number; initialDeposit?: number }): Promise<{ success: boolean; result: any }> {
    const res = await fetch(`/api/strategies/${encodeURIComponent(strategyId)}/backtest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options || {}),
    });
    if (!res.ok) throw new Error('Failed to run backtest');
    return res.json();
  },

  // Observations Knowledge Base
  async getObservations(category?: string): Promise<{ observations: any[] }> {
    const url = category && category !== 'all' ? `/api/observations?category=${encodeURIComponent(category)}` : '/api/observations';
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch observations');
    return res.json();
  },

  async saveObservation(obs: any): Promise<{ success: boolean; observation: any }> {
    const res = await fetch('/api/observations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(obs),
    });
    if (!res.ok) throw new Error('Failed to save observation');
    return res.json();
  },

  async deleteObservation(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`/api/observations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete observation');
    return res.json();
  },

  // Backtest Results
  async getBacktestHistory(strategyId?: string): Promise<{ results: any[] }> {
    const url = strategyId ? `/api/backtests?strategyId=${encodeURIComponent(strategyId)}` : '/api/backtests';
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch backtests');
    return res.json();
  },

  // Auto-Detect & Knowledge Intelligence
  async getAutoDetectProfile(symbol: string): Promise<{ success: boolean; profile: any }> {
    const res = await fetch(`/api/knowledge/auto-detect/${encodeURIComponent(symbol)}`);
    if (!res.ok) throw new Error('Failed to auto-detect symbol profile');
    return res.json();
  },

  async getPatterns(symbol?: string, timeframe?: string): Promise<any> {
    const params = new URLSearchParams();
    if (symbol) params.set('symbol', symbol);
    if (timeframe) params.set('timeframe', timeframe);
    const res = await fetch(`/api/knowledge/patterns?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch patterns');
    return res.json();
  },

  async getComprehensiveIndicators(symbol?: string, timeframe?: string): Promise<any> {
    const params = new URLSearchParams();
    if (symbol) params.set('symbol', symbol);
    if (timeframe) params.set('timeframe', timeframe);
    const res = await fetch(`/api/knowledge/indicators?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch indicators');
    return res.json();
  },

  async getKnowledgeStats(): Promise<{ success: boolean; knowledge: any }> {
    const res = await fetch('/api/knowledge/stats');
    if (!res.ok) throw new Error('Failed to fetch knowledgebase stats');
    return res.json();
  },

  // Online News & Macroeconomic Events
  async getNews(symbol?: string): Promise<{ success: boolean; news: any[]; count: number }> {
    const url = symbol ? `/api/news?symbol=${encodeURIComponent(symbol)}` : '/api/news';
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch market news');
    return res.json();
  },

  async getEconomicCalendar(symbol?: string): Promise<{ success: boolean; events: any[]; activeAlerts: string[] }> {
    const url = symbol ? `/api/news/calendar?symbol=${encodeURIComponent(symbol)}` : '/api/news/calendar';
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch economic calendar');
    return res.json();
  },

  async getNewsImpact(symbol: string): Promise<{ success: boolean; impact: any }> {
    const res = await fetch(`/api/news/impact/${encodeURIComponent(symbol)}`);
    if (!res.ok) throw new Error('Failed to fetch symbol news impact');
    return res.json();
  },

  // On-Demand EA Pull Commands
  async fetchTicksFromEA(symbol: string, count = 100): Promise<{ success: boolean; message: string; commandId: string }> {
    const res = await fetch('/api/ea/fetch-ticks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbol, count }),
    });
    return res.json();
  },

  async fetchHistoryFromEA(symbol: string, timeframe = 'M1', count = 100): Promise<{ success: boolean; message: string; commandId: string }> {
    const res = await fetch('/api/ea/fetch-history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbol, timeframe, count }),
    });
    return res.json();
  },

  async fetchSpecFromEA(symbol: string): Promise<{ success: boolean; message: string; commandId: string }> {
    const res = await fetch('/api/ea/fetch-spec', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbol }),
    });
    return res.json();
  },

  async fetchDealsFromEA(days = 7): Promise<{ success: boolean; message: string; commandId: string }> {
    const res = await fetch('/api/ea/fetch-deals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ days }),
    });
    return res.json();
  },

  async getCachedTicks(symbol: string): Promise<{ symbol: string; count: number; ticks: any[] }> {
    const res = await fetch(`/api/ea/ticks/${encodeURIComponent(symbol)}`);
    return res.json();
  },

  async getCachedSpec(symbol: string): Promise<{ symbol: string; spec: any }> {
    const res = await fetch(`/api/ea/spec/${encodeURIComponent(symbol)}`);
    return res.json();
  },

  async getCachedDeals(): Promise<{ count: number; deals: any[] }> {
    const res = await fetch('/api/ea/deals');
    return res.json();
  },
};
