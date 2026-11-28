import { Router } from 'express';
import { tradeStore } from '../services/tradeStore.js';
import { MCP_TOOLS, executeMcpTool, handleMcpJsonRpc } from '../services/mcpServer.js';
import { broadcast } from '../services/websocketServer.js';
import fs from 'fs';
import path from 'path';

export const apiRouter = Router();

// Full state snapshot
apiRouter.get('/state', (req, res) => {
  res.json(tradeStore.getState());
});

// Enqueue order command from UI or API
apiRouter.post('/commands', (req, res) => {
  const { action, symbol, orderType, volume, sl, tp, ticket, magic, comment, source } = req.body;

  const result = tradeStore.enqueueCommand({
    action: action || 'EXECUTE_TRADE',
    symbol,
    orderType,
    volume,
    sl,
    tp,
    ticket,
    magic,
    comment,
    source: source || 'MANUAL_UI',
  });

  if (!result.success) {
    return res.status(400).json(result);
  }

  broadcast({
    type: 'command:queued',
    payload: tradeStore.getState().commandQueue[0],
  });

  res.json(result);
});

// Update risk guard parameters
apiRouter.post('/risk', (req, res) => {
  const updates = req.body;
  tradeStore.updateRiskGuard(updates);

  broadcast({
    type: 'risk:updated',
    payload: tradeStore.getRiskGuard(),
  });

  res.json({
    status: 'ok',
    riskGuard: tradeStore.getRiskGuard(),
  });
});

// Toggle emergency kill switch
apiRouter.post('/kill-switch', (req, res) => {
  const { active } = req.body;
  tradeStore.triggerKillSwitch(Boolean(active));

  broadcast({
    type: 'risk:kill_switch',
    payload: { active: Boolean(active) },
  });

  res.json({
    status: 'ok',
    emergencyKillSwitch: tradeStore.getRiskGuard().emergencyKillSwitch,
  });
});

// Active SSE clients for MCP protocol
const mcpSseClients = new Map<string, any>();

// MCP SSE Transport
apiRouter.get('/mcp/sse', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sessionId = `mcp-session-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  mcpSseClients.set(sessionId, res);

  // Send endpoint event with session URI per MCP specification
  res.write(`event: endpoint\ndata: /api/mcp/messages?sessionId=${sessionId}\n\n`);

  req.on('close', () => {
    mcpSseClients.delete(sessionId);
  });
});

// MCP Messages handler for SSE session
apiRouter.post('/mcp/messages', async (req, res) => {
  const sessionId = req.query.sessionId as string;
  const sseClient = mcpSseClients.get(sessionId);

  try {
    const rpcResponse = await handleMcpJsonRpc(req.body);
    if (sseClient) {
      sseClient.write(`event: message\ndata: ${JSON.stringify(rpcResponse)}\n\n`);
      res.status(202).json({ status: 'accepted' });
    } else {
      res.json(rpcResponse);
    }
  } catch (err: any) {
    const errPayload = {
      jsonrpc: '2.0',
      id: req.body?.id || null,
      error: { code: -32603, message: err?.message || 'Internal RPC error' },
    };
    if (sseClient) {
      sseClient.write(`event: message\ndata: ${JSON.stringify(errPayload)}\n\n`);
      res.status(202).json({ status: 'accepted' });
    } else {
      res.status(500).json(errPayload);
    }
  }
});

// MCP JSON-RPC 2.0 Direct POST Handler
apiRouter.post('/mcp', async (req, res) => {
  try {
    const rpcResponse = await handleMcpJsonRpc(req.body);
    res.json(rpcResponse);
  } catch (err: any) {
    res.status(500).json({
      jsonrpc: '2.0',
      id: req.body?.id || null,
      error: { code: -32603, message: err?.message || 'Internal RPC error' },
    });
  }
});

// MCP Tool List
apiRouter.get('/mcp/tools', (req, res) => {
  res.json({
    tools: MCP_TOOLS,
  });
});

// Execute specific MCP tool directly via REST
apiRouter.post('/mcp/tools/:name', async (req, res) => {
  const { name } = req.params;
  try {
    const result = await executeMcpTool(name, req.body);
    res.json({
      success: true,
      result,
    });
  } catch (err: any) {
    res.status(400).json({
      success: false,
      error: err?.message || String(err),
    });
  }
});

// Get MQL5 source code text
apiRouter.get('/ea/code', (req, res) => {
  try {
    const eaPath = path.resolve(process.cwd(), 'backend/ea/AIMT5Bridge.mq5');
    if (fs.existsSync(eaPath)) {
      const code = fs.readFileSync(eaPath, 'utf-8');
      return res.json({ code });
    }
    res.status(404).json({ error: 'EA source file not found' });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Download MQL5 file directly
apiRouter.get('/ea/download', (req, res) => {
  const eaPath = path.resolve(process.cwd(), 'backend/ea/AIMT5Bridge.mq5');
  if (fs.existsSync(eaPath)) {
    res.setHeader('Content-Disposition', 'attachment; filename="AIMT5Bridge.mq5"');
    res.setHeader('Content-Type', 'text/plain');
    fs.createReadStream(eaPath).pipe(res);
  } else {
    res.status(404).send('File not found');
  }
});

// Get database analytics & statistics
apiRouter.get('/database/analytics', async (req, res) => {
  try {
    const { dbGetAnalytics } = await import('../database/db.js');
    const analytics = await dbGetAnalytics();
    res.json(analytics);
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Query orders history from SQLite database
apiRouter.get('/database/orders', async (req, res) => {
  try {
    const limit = Number(req.query.limit) || 100;
    const { dbGetOrders } = await import('../database/db.js');
    const orders = await dbGetOrders(limit);
    res.json({ orders });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Explicitly prune database & purge unexecuted orders older than 24 hours
apiRouter.post('/database/prune', async (req, res) => {
  try {
    tradeStore.pruneStaleOrders();
    const { dbPruneDatabase } = await import('../database/db.js');
    const result = await dbPruneDatabase();
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Query candles history from SQLite database
apiRouter.get('/database/candles', async (req, res) => {
  try {
    const symbol = (req.query.symbol as string) || 'EURUSD';
    const timeframe = (req.query.timeframe as string) || 'M1';
    const limit = Number(req.query.limit) || 100;
    const { dbGetCandles } = await import('../database/db.js');
    const candles = await dbGetCandles(symbol, timeframe, limit);
    res.json({ symbol, timeframe, count: candles.length, candles });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Query ticks history from SQLite database
apiRouter.get('/database/ticks', async (req, res) => {
  try {
    const symbol = req.query.symbol as string;
    const limit = Number(req.query.limit) || 100;
    const { dbGetTicksHistory } = await import('../database/db.js');
    const ticks = await dbGetTicksHistory(symbol, limit);
    res.json({ count: ticks.length, ticks });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Query account history snapshots from SQLite database
apiRouter.get('/database/account-history', async (req, res) => {
  try {
    const limit = Number(req.query.limit) || 100;
    const { dbGetAccountHistory } = await import('../database/db.js');
    const history = await dbGetAccountHistory(limit);
    res.json({ count: history.length, history });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Simulate synthetic candles for strategy backtesting without waiting for live ticks
apiRouter.post('/candles/simulate', async (req, res) => {
  try {
    const { symbol, timeframe, count, basePrice } = req.body;
    const result = await tradeStore.seedCandles(
      symbol || 'EURUSD',
      timeframe || 'M1',
      Number(count) || 60,
      Number(basePrice) || 1.085
    );
    broadcast({
      type: 'ea:sync',
      payload: {
        chartHistory: result.candles,
      },
    });
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Request historical candles from EA on demand
apiRouter.post('/candles/request', (req, res) => {
  try {
    const { symbol, timeframe, count } = req.body;
    if (!symbol) return res.status(400).json({ error: 'Missing symbol' });
    const result = tradeStore.requestHistoryFromEA(
      symbol,
      timeframe || 'M1',
      Number(count) || 100
    );
    res.json({ success: true, result });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Download raw SQLite database file
apiRouter.get('/database/download', (req, res) => {
  const dbPath = path.resolve(process.cwd(), 'data/mt5_bridge.sqlite');
  if (fs.existsSync(dbPath)) {
    res.setHeader('Content-Disposition', 'attachment; filename="mt5_bridge.sqlite"');
    res.setHeader('Content-Type', 'application/x-sqlite3');
    fs.createReadStream(dbPath).pipe(res);
  } else {
    res.status(404).json({ error: 'Database file has not been initialized yet' });
  }
});

// Trigger a live tick update for testing
apiRouter.post('/simulate-tick', (req, res) => {
  const { symbol, bid, ask } = req.body;
  if (!symbol) return res.status(400).json({ error: 'Missing symbol' });

  const current = tradeStore.getTicks().find((t) => t.symbol === symbol);
  const newBid = bid || (current ? current.bid * (1 + (Math.random() - 0.5) * 0.001) : 1.085);
  const newAsk = ask || newBid + 0.00015;

  tradeStore.updateTick({
    symbol,
    bid: Number(newBid.toFixed(5)),
    ask: Number(newAsk.toFixed(5)),
    last: Number(newBid.toFixed(5)),
    spread: 15,
    volume: 500,
    time: Math.floor(Date.now() / 1000),
  });

  broadcast({
    type: 'tick',
    payload: tradeStore.getTicks().find((t) => t.symbol === symbol),
  });

  res.json({ success: true, tick: tradeStore.getTicks().find((t) => t.symbol === symbol) });
});

// ==========================================
// Strategies Knowledge Base Endpoints
// ==========================================

// Get all strategies
apiRouter.get('/strategies', async (req, res) => {
  try {
    const symbol = req.query.symbol as string;
    const { dbGetStrategies } = await import('../database/db.js');
    const strategies = await dbGetStrategies(symbol);
    res.json({ strategies });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Get strategy by ID
apiRouter.get('/strategies/:id', async (req, res) => {
  try {
    const { dbGetStrategyById } = await import('../database/db.js');
    const strategy = await dbGetStrategyById(req.params.id);
    if (!strategy) return res.status(404).json({ error: 'Strategy not found' });
    res.json(strategy);
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Create or update strategy
apiRouter.post('/strategies', async (req, res) => {
  try {
    const { id, name, description, type, symbol, timeframe, parameters, status, tags, author, notes } = req.body;
    if (!name || !symbol) {
      return res.status(400).json({ error: 'Strategy name and symbol are required' });
    }

    const stratId = id || `strat-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const strategyData = {
      id: stratId,
      name,
      description: description || '',
      type: type || 'RSI_REVERSAL',
      symbol: (symbol || 'EURUSD').toUpperCase(),
      timeframe: (timeframe || 'M1').toUpperCase(),
      parameters: parameters || {},
      status: status || 'active',
      tags: tags || [],
      author: author || 'User',
      notes: notes || '',
      createdAt: req.body.createdAt || Date.now(),
      updatedAt: Date.now(),
    };

    const { dbSaveStrategy } = await import('../database/db.js');
    await dbSaveStrategy(strategyData);

    tradeStore.addLog(
      'info',
      'Strategy Saved',
      `Saved strategy "${name}" [${strategyData.type}] for ${strategyData.symbol} ${strategyData.timeframe}`,
      'STRATEGY_ENGINE'
    );

    res.json({ success: true, strategy: strategyData });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Delete strategy
apiRouter.delete('/strategies/:id', async (req, res) => {
  try {
    const { dbDeleteStrategy } = await import('../database/db.js');
    await dbDeleteStrategy(req.params.id);
    res.json({ success: true, message: `Strategy ${req.params.id} deleted` });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Run backtest for strategy
apiRouter.post('/strategies/:id/backtest', async (req, res) => {
  try {
    const { dbGetStrategyById, dbGetCandles, dbSaveBacktestResult } = await import('../database/db.js');
    const { runStrategyBacktest } = await import('../services/strategyEngine.js');

    const strategy = await dbGetStrategyById(req.params.id);
    if (!strategy) return res.status(404).json({ error: 'Strategy not found' });

    // Allow overriding test parameters or candle limits in request body
    const candleCount = Number(req.body.candleLimit) || 300;
    const initialDeposit = Number(req.body.initialDeposit) || 10000;

    // Pull historical candles from SQLite (collected from MT5 EA)
    let candles = await dbGetCandles(strategy.symbol, strategy.timeframe, candleCount);

    // If local DB doesn't have enough candles, fall back to currently active chart history or generate synthetic candles
    if (candles.length < 20) {
      const liveHistory = tradeStore.getChartHistory();
      if (liveHistory && liveHistory.length >= 20) {
        candles = liveHistory;
      } else {
        // Generate realistic test bars so backtesting always works immediately
        const { dbInsertCandles } = await import('../database/db.js');
        const synthCandles = [];
        let price = strategy.symbol.includes('JPY') ? 154.5 : strategy.symbol.includes('XAU') ? 2650.0 : 1.085;
        const now = Math.floor(Date.now() / 1000);
        for (let i = 100; i >= 0; i--) {
          const t = now - i * 60;
          const open = price;
          const delta = (Math.random() - 0.49) * (price * 0.0008);
          const close = open + delta;
          const high = Math.max(open, close) + Math.random() * (price * 0.0004);
          const low = Math.min(open, close) - Math.random() * (price * 0.0004);
          const vol = Math.floor(50 + Math.random() * 200);
          synthCandles.push({
            time: t,
            timeIso: new Date(t * 1000).toISOString(),
            open: Number(open.toFixed(5)),
            high: Number(high.toFixed(5)),
            low: Number(low.toFixed(5)),
            close: Number(close.toFixed(5)),
            volume: vol,
          });
          price = close;
        }
        await dbInsertCandles(strategy.symbol, strategy.timeframe, synthCandles);
        candles = synthCandles;
      }
    }

    const result = runStrategyBacktest(strategy, candles, initialDeposit);
    await dbSaveBacktestResult(result);

    tradeStore.addLog(
      'trade',
      'Strategy Backtest Completed',
      `Backtested "${strategy.name}" on ${strategy.symbol} (${candles.length} bars). Net Profit: $${result.netProfit}, Win Rate: ${result.winRatePct}%, Trades: ${result.totalTrades}`,
      'STRATEGY_ENGINE'
    );

    res.json({ success: true, result });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// ==========================================
// Observations Knowledge Base Endpoints
// ==========================================

// Get observations
apiRouter.get('/observations', async (req, res) => {
  try {
    const category = req.query.category as string;
    const { dbGetObservations } = await import('../database/db.js');
    const observations = await dbGetObservations(category);
    res.json({ observations });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Create observation
apiRouter.post('/observations', async (req, res) => {
  try {
    const { title, content, symbol, timeframe, strategyId, category, tags, metrics } = req.body;
    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }

    const obsId = req.body.id || `obs-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const observation = {
      id: obsId,
      title,
      content,
      symbol: symbol || null,
      timeframe: timeframe || null,
      strategyId: strategyId || null,
      category: category || 'market_insight',
      tags: tags || [],
      metrics: metrics || {},
      createdAt: req.body.createdAt || Date.now(),
      updatedAt: Date.now(),
    };

    const { dbSaveObservation } = await import('../database/db.js');
    await dbSaveObservation(observation);

    tradeStore.addLog(
      'info',
      'Observation Recorded',
      `Added observation "${title}" in category [${observation.category}]`,
      'KNOWLEDGE_BASE'
    );

    res.json({ success: true, observation });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Delete observation
apiRouter.delete('/observations/:id', async (req, res) => {
  try {
    const { dbDeleteObservation } = await import('../database/db.js');
    await dbDeleteObservation(req.params.id);
    res.json({ success: true, message: `Observation ${req.params.id} deleted` });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Get backtest results history
apiRouter.get('/backtests', async (req, res) => {
  try {
    const strategyId = req.query.strategyId as string;
    const limit = Number(req.query.limit) || 50;
    const { dbGetBacktestResults } = await import('../database/db.js');
    const results = await dbGetBacktestResults(strategyId, limit);
    res.json({ results });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Get single backtest result
apiRouter.get('/backtests/:id', async (req, res) => {
  try {
    const { dbGetBacktestById } = await import('../database/db.js');
    const result = await dbGetBacktestById(req.params.id);
    if (!result) return res.status(404).json({ error: 'Backtest not found' });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// ==========================================
// KNOWLEDGEBASE & AUTO-DETECT ENDPOINTS
// ==========================================

// Auto-detect symbol profile, mechanics, ADR, and strategy suitability
apiRouter.get('/knowledge/auto-detect/:symbol', async (req, res) => {
  try {
    const symbol = req.params.symbol;
    const { autoDetectSymbol } = await import('../knowledgebase/core/auto-detect.js');
    const allSymbols = tradeStore.getAllSymbols();
    const symbolInfo = allSymbols.find(
      (s) => s.symbol.toUpperCase() === symbol.toUpperCase()
    ) || (tradeStore.getCurrentChart()?.symbol.toUpperCase() === symbol.toUpperCase() ? tradeStore.getCurrentChart() : null);

    const candles = tradeStore.getChartHistory();
    const ticks = tradeStore.getTicks();

    const profile = autoDetectSymbol(symbol, symbolInfo as any, candles, ticks);
    res.json({ success: true, profile });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Detect all candlestick, indicator, and shape patterns on candles
apiRouter.get('/knowledge/patterns', async (req, res) => {
  try {
    const symbol = (req.query.symbol as string) || tradeStore.getCurrentChart()?.symbol || 'EURUSD';
    const timeframe = (req.query.timeframe as string) || tradeStore.getCurrentChart()?.timeframe || 'M1';
    const { detectAllPatterns } = await import('../knowledgebase/patterns/index.js');
    const candles = tradeStore.getChartHistory();

    const patternResult = detectAllPatterns(candles, symbol, timeframe);
    res.json({ success: true, ...patternResult });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Real-time comprehensive indicators
apiRouter.get('/knowledge/indicators', async (req, res) => {
  try {
    const symbol = (req.query.symbol as string) || tradeStore.getCurrentChart()?.symbol || 'EURUSD';
    const timeframe = (req.query.timeframe as string) || tradeStore.getCurrentChart()?.timeframe || 'M1';
    const { calculateIndicators } = await import('../knowledgebase/indicators/index.js');
    const candles = tradeStore.getChartHistory();

    const indicators = calculateIndicators(candles, symbol, timeframe);
    res.json({ success: true, indicators });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Knowledgebase telemetry & stats
apiRouter.get('/knowledge/stats', async (req, res) => {
  try {
    const { getAiKnowledge } = await import('../knowledgebase/knowledge.js');
    res.json({ success: true, knowledge: getAiKnowledge() });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Update knowledgebase from telemetry
apiRouter.post('/knowledge/telemetry', async (req, res) => {
  try {
    const { symbol, telemetry } = req.body;
    const { updateKnowledgeBaseFromTelemetry } = await import('../knowledgebase/knowledge.js');
    const result = updateKnowledgeBaseFromTelemetry(symbol || 'EURUSD', telemetry || []);
    res.json({ success: true, result });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// ==========================================
// ONLINE NEWS & MACROECONOMIC EVENTS
// ==========================================

// Get live financial & crypto market news
apiRouter.get('/news', async (req, res) => {
  try {
    const symbol = req.query.symbol as string;
    const { fetchMarketNews } = await import('../knowledgebase/news/newsEngine.js');
    const news = await fetchMarketNews(symbol);
    res.json({ success: true, news, count: news.length });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Get economic calendar and high-impact event alerts
apiRouter.get('/news/calendar', async (req, res) => {
  try {
    const symbol = req.query.symbol as string;
    const { getUpcomingEconomicEvents } = await import('../knowledgebase/news/economicCalendar.js');
    const calendar = getUpcomingEconomicEvents(symbol);
    res.json({ success: true, ...calendar });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Analyze news impact and trading recommendations for a specific symbol
apiRouter.get('/news/impact/:symbol', async (req, res) => {
  try {
    const symbol = req.params.symbol;
    const { analyzeSymbolNewsImpact } = await import('../knowledgebase/news/symbolImpact.js');
    const impact = await analyzeSymbolNewsImpact(symbol);
    res.json({ success: true, impact });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// ==========================================
// ON-DEMAND EA PULL ENDPOINTS
// ==========================================

// Command EA to pull granular tick movement
apiRouter.post('/ea/fetch-ticks', (req, res) => {
  try {
    const { symbol, count } = req.body;
    const targetSymbol = symbol || tradeStore.getCurrentChart()?.symbol || 'EURUSD';
    const numCount = Number(count) || 100;
    const cmdResult = tradeStore.requestTicksFromEA(targetSymbol, numCount);

    broadcast({
      type: 'command:queued',
      payload: tradeStore.getState().commandQueue[0],
    });

    res.json({
      success: true,
      message: `Dispatched FETCH_TICKS for ${targetSymbol} (${numCount} ticks) to MT5 EA`,
      commandId: cmdResult.commandId,
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Command EA to pull chart history for any timeframe/symbol
apiRouter.post('/ea/fetch-history', (req, res) => {
  try {
    const { symbol, timeframe, count } = req.body;
    const targetSymbol = symbol || tradeStore.getCurrentChart()?.symbol || 'EURUSD';
    const targetTf = timeframe || 'M1';
    const numCount = Number(count) || 100;
    const cmdResult = tradeStore.requestHistoryFromEA(targetSymbol, targetTf, numCount);

    broadcast({
      type: 'command:queued',
      payload: tradeStore.getState().commandQueue[0],
    });

    res.json({
      success: true,
      message: `Dispatched FETCH_HISTORY for ${targetSymbol} [${targetTf}] (${numCount} bars) to MT5 EA`,
      commandId: cmdResult.commandId,
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Command EA to pull broker symbol specification
apiRouter.post('/ea/fetch-spec', (req, res) => {
  try {
    const { symbol } = req.body;
    const targetSymbol = symbol || tradeStore.getCurrentChart()?.symbol || 'EURUSD';
    const cmdResult = tradeStore.requestSymbolSpecFromEA(targetSymbol);

    broadcast({
      type: 'command:queued',
      payload: tradeStore.getState().commandQueue[0],
    });

    res.json({
      success: true,
      message: `Dispatched FETCH_SYMBOL_SPEC for ${targetSymbol} to MT5 EA`,
      commandId: cmdResult.commandId,
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Command EA to pull closed deal history
apiRouter.post('/ea/fetch-deals', (req, res) => {
  try {
    const { days } = req.body;
    const numDays = Number(days) || 7;
    const cmdResult = tradeStore.requestDealHistoryFromEA(numDays);

    broadcast({
      type: 'command:queued',
      payload: tradeStore.getState().commandQueue[0],
    });

    res.json({
      success: true,
      message: `Dispatched FETCH_DEAL_HISTORY (past ${numDays} days) to MT5 EA`,
      commandId: cmdResult.commandId,
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message });
  }
});

// Get cached tick movement data
apiRouter.get('/ea/ticks/:symbol', (req, res) => {
  const symbol = req.params.symbol;
  const ticks = tradeStore.getTickMovements(symbol);
  res.json({ symbol, count: ticks.length, ticks });
});

// Get cached broker symbol specification
apiRouter.get('/ea/spec/:symbol', (req, res) => {
  const symbol = req.params.symbol;
  const spec = tradeStore.getSymbolSpec(symbol);
  res.json({ symbol, spec });
});

// Get cached closed deals
apiRouter.get('/ea/deals', (req, res) => {
  const deals = tradeStore.getClosedDeals();
  res.json({ count: deals.length, deals });
});
