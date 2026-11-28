export interface MCPToolDefinition {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, any>;
    required?: string[];
  };
}

export const MCP_TOOLS: MCPToolDefinition[] = [
  {
    name: 'mt5_get_account_info',
    description: 'Retrieve real-time MetaTrader 5 account metrics including balance, equity, margin, free margin, margin level percentage, leverage, currency, and total floating profit.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'mt5_get_market_data',
    description: 'Get real-time live tick and price quote data for a symbol or all tracked symbols (bid, ask, spread, 24h high, 24h low).',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: {
          type: 'string',
          description: 'Symbol ticker (e.g. EURUSD, GBPUSD, USDJPY, XAUUSD, BTCUSD). Leave empty or specify "ALL" to get all quotes.',
        },
      },
    },
  },
  {
    name: 'mt5_get_open_positions',
    description: 'Retrieve all currently open trading positions in MetaTrader 5 including ticket ID, symbol, type (BUY/SELL), volume, open price, current market price, stop loss, take profit, floating profit, and magic number.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: {
          type: 'string',
          description: 'Filter positions by symbol (optional).',
        },
      },
    },
  },
  {
    name: 'mt5_execute_trade',
    description: 'Asynchronously dispatch a trade execution order (BUY or SELL) to MetaTrader 5. Returns a command ID for asynchronous status tracking.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: {
          type: 'string',
          description: 'Symbol to trade (e.g. EURUSD, XAUUSD, BTCUSD)',
        },
        orderType: {
          type: 'string',
          enum: ['BUY', 'SELL', 'BUY_LIMIT', 'SELL_LIMIT', 'BUY_STOP', 'SELL_STOP'],
          description: 'Order execution type',
        },
        volume: {
          type: 'number',
          description: 'Lot volume (e.g. 0.01, 0.1, 1.0)',
        },
        price: {
          type: 'number',
          description: 'Execution price (for limit/stop orders, optional for market orders)',
        },
        sl: {
          type: 'number',
          description: 'Stop loss price level (optional)',
        },
        tp: {
          type: 'number',
          description: 'Take profit price level (optional)',
        },
        comment: {
          type: 'string',
          description: 'Trade comment or AI rationale',
        },
      },
      required: ['symbol', 'orderType', 'volume'],
    },
  },
  {
    name: 'mt5_modify_position',
    description: 'Modify the Stop Loss (SL) and/or Take Profit (TP) of an open MetaTrader 5 position.',
    inputSchema: {
      type: 'object',
      properties: {
        ticket: {
          type: 'number',
          description: 'Position ticket number to modify',
        },
        sl: {
          type: 'number',
          description: 'New Stop Loss price',
        },
        tp: {
          type: 'number',
          description: 'New Take Profit price',
        },
      },
      required: ['ticket'],
    },
  },
  {
    name: 'mt5_close_position',
    description: 'Close an open position in MetaTrader 5 entirely or partially by volume.',
    inputSchema: {
      type: 'object',
      properties: {
        ticket: {
          type: 'number',
          description: 'Position ticket number to close',
        },
        volume: {
          type: 'number',
          description: 'Volume to close (optional: closes full position if omitted)',
        },
      },
      required: ['ticket'],
    },
  },
  {
    name: 'mt5_close_all',
    description: 'Emergency liquidation: Close all open positions in MetaTrader 5, optionally filtered to a single symbol.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: {
          type: 'string',
          description: 'Symbol to close all positions for (optional: closes ALL symbols if omitted)',
        },
      },
    },
  },
  {
    name: 'mt5_fetch_tick_movement',
    description: 'Command the MetaTrader 5 Expert Advisor to retrieve high-resolution tick movement (bid, ask, last, volume, flags) on demand for a symbol.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: {
          type: 'string',
          description: 'Symbol ticker (e.g. EURUSD, XAUUSD, BTCUSD). Defaults to active chart.',
        },
        count: {
          type: 'number',
          description: 'Number of recent granular ticks to pull (default: 100)',
        },
      },
    },
  },
  {
    name: 'mt5_auto_detect_symbol',
    description: 'Auto-detect symbol asset classification, pip and point mechanics, Average Daily Range (ADR), volatility score, optimal trading timeframes, active session windows, and recommended strategy archetypes.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: {
          type: 'string',
          description: 'Symbol ticker (e.g. EURUSD, GBPJPY, XAUUSD, BTCUSD, US30)',
        },
      },
      required: ['symbol'],
    },
  },
  {
    name: 'mt5_get_symbol_news',
    description: 'Fetch real-time online financial and crypto market news for a symbol, including net sentiment score (-100 to +100), event risk rating, and actionable trading recommendation.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: {
          type: 'string',
          description: 'Symbol ticker (e.g. EURUSD, XAUUSD, BTCUSD). Leave empty for global macro news.',
        },
      },
    },
  },
  {
    name: 'mt5_get_economic_calendar',
    description: 'Retrieve upcoming macroeconomic event releases (CPI, Non-Farm Payrolls, FOMC, Central Bank rate decisions) with volatility impact ratings and active risk countdown alerts.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: {
          type: 'string',
          description: 'Filter events by currency or affected symbol (e.g. USD, EUR, XAUUSD)',
        },
      },
    },
  },
  {
    name: 'mt5_detect_patterns',
    description: 'Scan chart candles to identify candlestick patterns (Bullish/Bearish Engulfing, Hammers, Shooting Stars, Doji, Morning/Evening Star), indicator divergences, and chart shape levels.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: {
          type: 'string',
          description: 'Symbol ticker (optional, defaults to active chart)',
        },
        timeframe: {
          type: 'string',
          description: 'Timeframe (M1, M5, M15, H1)',
        },
      },
    },
  },
  {
    name: 'mt5_fetch_symbol_specification',
    description: 'Request complete broker trading specification (contract size, tick value, digits, margin requirements, swap long/short, freeze level, trade allowed) from MetaTrader 5.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: {
          type: 'string',
          description: 'Symbol ticker (e.g. EURUSD, XAUUSD)',
        },
      },
      required: ['symbol'],
    },
  },
  {
    name: 'mt5_fetch_closed_deals',
    description: 'Request past executed closed trading deals from MetaTrader 5 account history across a given day range.',
    inputSchema: {
      type: 'object',
      properties: {
        days: {
          type: 'number',
          description: 'Number of past days of deal history to query (default: 7)',
        },
      },
    },
  },
  {
    name: 'mt5_configure_risk_guard',
    description: 'Update Risk Guard automated safety parameters such as max drawdown threshold, trailing stops, max lots, and emergency kill switch.',
    inputSchema: {
      type: 'object',
      properties: {
        maxDrawdownPercent: {
          type: 'number',
          description: 'Maximum permitted account drawdown percentage before automated trading halt',
        },
        globalTakeProfitUSD: {
          type: 'number',
          description: 'Global daily profit target in account currency (0 to disable)',
        },
        globalStopLossUSD: {
          type: 'number',
          description: 'Global daily loss limit in account currency (0 to disable)',
        },
        trailingStopEnabled: {
          type: 'boolean',
          description: 'Toggle dynamic trailing stops engine',
        },
        trailingStopDistancePoints: {
          type: 'number',
          description: 'Trailing stop distance in points',
        },
        maxLotSizePerTrade: {
          type: 'number',
          description: 'Maximum allowable lot size per individual trade order',
        },
        emergencyKillSwitch: {
          type: 'boolean',
          description: 'When true, halts all new trading and immediately liquidates open positions',
        },
      },
    },
  },
  {
    name: 'mt5_get_execution_queue',
    description: 'Inspect the status of asynchronous orders dispatched to MetaTrader 5 (pending, dispatched, executed, failed, execution latencies).',
    inputSchema: {
      type: 'object',
      properties: {
        limit: {
          type: 'number',
          description: 'Maximum number of recent queue commands to return (default 10)',
        },
      },
    },
  },
  {
    name: 'mt5_get_current_chart',
    description: 'Retrieve real-time details of the active chart and symbol that the MT5 EA is attached to (symbol, timeframe, spread, bid, ask, digits, contract size, min/max lot sizes).',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'mt5_get_all_symbols',
    description: 'Retrieve all symbols that the MT5 EA is transmitting market quotes and broker specifications for.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'mt5_query_trade_history',
    description: 'Query historical trade orders from the persistent SQLite database, including order type, lots, execution prices, deal tickets, and broker latencies.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: {
          type: 'number',
          description: 'Maximum number of historical trade orders to return (default: 20)',
        },
      },
    },
  },
  {
    name: 'mt5_get_performance_analytics',
    description: 'Retrieve comprehensive performance analytics from the SQLite database: execution success rate, total orders, failed orders, and database metrics.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'mt5_get_chart_history',
    description: 'Retrieve historical candlestick data (OHLCV) received from the MT5 EA for the current chart or loaded in the SQLite database.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: { type: 'string', description: 'Symbol to query (default: current chart)' },
        timeframe: { type: 'string', description: 'Timeframe to query (default: current TF)' },
        limit: { type: 'number', description: 'Number of recent candles to retrieve (default: 60)' },
      },
    },
  },
  {
    name: 'mt5_get_technical_indicators',
    description: 'Compute comprehensive real-time technical indicators (RSI 14, EMA 9/21/50/200, SMA 20/50, MACD, Bollinger Bands, ATR 14, Stochastic, Volume Profile) and multi-indicator consensus signals.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: { type: 'string', description: 'Target symbol (default: active chart)' },
        timeframe: { type: 'string', description: 'Target timeframe (default: active TF)' },
      },
    },
  },
  {
    name: 'mt5_list_strategies',
    description: 'List quantitative trading strategies stored in the knowledge base, with their indicator parameters, timeframe, symbol, and status.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: { type: 'string', description: 'Filter by symbol (optional)' },
        status: { type: 'string', enum: ['all', 'active', 'draft', 'archived'], description: 'Filter by status (default: all)' },
      },
    },
  },
  {
    name: 'mt5_backtest_strategy',
    description: 'Run an algorithmic backtest of a strategy against stored historical MT5 candlestick data. Evaluates trades, win rate, net profit, maximum drawdown, and return equity curve.',
    inputSchema: {
      type: 'object',
      properties: {
        strategyId: { type: 'string', description: 'ID of strategy to test' },
        candleLimit: { type: 'number', description: 'Number of historical candles to run backtest across (default: 300)' },
        initialDeposit: { type: 'number', description: 'Initial deposit capital in USD (default: 10000)' },
      },
      required: ['strategyId'],
    },
  },
  {
    name: 'mt5_list_observations',
    description: 'Retrieve observations, market patterns, and research insights stored in the knowledge base.',
    inputSchema: {
      type: 'object',
      properties: {
        category: { type: 'string', enum: ['all', 'market_insight', 'pattern', 'execution_note', 'anomaly', 'research'], description: 'Filter by category (default: all)' },
      },
    },
  },
  {
    name: 'mt5_record_observation',
    description: 'Store a market observation, empirical pattern discovery, or execution insight in the persistent knowledge base.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Observation headline or pattern name' },
        content: { type: 'string', description: 'Detailed analysis or notes' },
        symbol: { type: 'string', description: 'Associated symbol (optional)' },
        category: { type: 'string', enum: ['market_insight', 'pattern', 'execution_note', 'anomaly', 'research'], description: 'Category' },
      },
      required: ['title', 'content'],
    },
  },
];
