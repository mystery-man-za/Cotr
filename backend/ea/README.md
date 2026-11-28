# MetaTrader 5 AI Copilot & MCP Bridge EA (v2.20)

This Expert Advisor (`AIMT5Bridge.mq5`) bridges MetaTrader 5 to this local web application and external AI models via the Model Context Protocol (MCP) and low-latency REST/WebSocket endpoints.

## 🚀 What's New in v2.20
- **On-Demand Tick Movement Pulling**: Command the EA to stream high-resolution tick records (time, bid, ask, last, tick_volume, flags) on demand for any symbol.
- **Dynamic Multi-Symbol Chart History**: Fetch past OHLCV candlestick history for any symbol and timeframe (M1 to D1) without manual chart switching.
- **Deep Broker Symbol Specifications**: Inspect contract size, tick value, digits, margin requirements, swap long/short, stop level, and freeze levels.
- **Closed Deal & Trade History**: Query historical closed trading deals and performance metrics directly from the MT5 terminal.
- **Integrated Knowledge Base & Auto-Detect**: Real-time integration with symbol classification, ADR, session volatility, economic news, and pattern recognition.

---

## 🚀 Quick Setup Instructions

### 1. Whitelist Bridge URL in MetaTrader 5 (CRITICAL)
Because MetaTrader 5 blocks outgoing HTTP connections by default, you **must allow WebRequest**:
1. Open **MetaTrader 5**.
2. Go to top menu: **Tools** -> **Options** (or press `Ctrl + O`).
3. Select the **Expert Advisors** tab.
4. Check **"Allow WebRequest for listed URL"**.
5. Click the green `+` icon and add:
   - `http://127.0.0.1:3000`
   - *(Optional fallback)* `http://127.0.0.1:7777`
6. Also check **"Allow Algo Trading"**.
7. Click **OK**.

### 2. Copy the Expert Advisor into MT5
1. In MetaTrader 5, click **File** -> **Open Data Folder**.
2. Navigate to: `MQL5` -> `Experts`.
3. Copy `AIMT5Bridge.mq5` into this folder.
4. Return to MT5, press `Ctrl + N` to open the **Navigator** panel.
5. Right-click on **Expert Advisors** and click **Refresh**.
6. Double-click or drag `AIMT5Bridge` onto any active chart (e.g. `EURUSD`, `XAUUSD`).

### 3. Configure Input Parameters
In the EA properties dialog:
- **InpBridgeUrl**: `http://127.0.0.1:3000` (or `http://127.0.0.1:7777`)
- **InpApiKey**: `mt5_bridge_secret_key`
- **InpTimerIntervalMs**: `500` (500ms sync loop for sub-second AI reaction)
- **InpMagicNumber**: `889900`
- **InpEnableTrailing**: `true` (dynamic trailing stop engine)
- **InpSymbolsToTrack**: `EURUSD,GBPUSD,USDJPY,XAUUSD,BTCUSD`

Ensure the **"Allow Algo Trading"** button in the MT5 top toolbar is **Green** (active).
You will see the EA initialization message and successful connection in the **Experts** tab at the bottom of MT5!

---

## 🤖 Model Context Protocol (MCP) Capabilities for AI
When the EA is running, external AI agents (such as Claude Desktop, Cursor, OpenAI Agents, Gemini, or custom scripts) can connect to the MCP server endpoint to:
- `mt5_fetch_tick_movement`: Retrieve granular tick movement and speed metrics for any symbol on demand.
- `mt5_auto_detect_symbol`: Auto-detect symbol asset classification, ADR, pip mechanics, optimal timeframes, and best strategies.
- `mt5_get_symbol_news`: Get real-time online financial news, sentiment scores, and event volatility impact.
- `mt5_get_economic_calendar`: Check high-impact economic calendar events (CPI, FOMC, NFP) and risk countdowns.
- `mt5_detect_patterns`: Scan candles for candlestick patterns (Engulfing, Hammers, Doji) and indicator divergences.
- `mt5_fetch_symbol_specification`: Pull broker trading parameters (contract size, tick value, margin requirement, swap rates).
- `mt5_fetch_closed_deals`: Pull closed deal records and executed trade history from MT5 account logs.
- `mt5_get_account_info`: Retrieve live balance, equity, margin, leverage.
- `mt5_get_current_chart`: Retrieve active chart symbol, timeframe, spread, and broker contract specs.
- `mt5_get_all_symbols`: Retrieve all symbols transmitted by the EA with live quotes.
- `mt5_get_market_data`: Receive live bid, ask, spread, high, low.
- `mt5_get_open_positions`: Inspect all open tickets, PnL, floating points.
- `mt5_execute_trade`: Open BUY or SELL orders with lot sizes, stop loss, and take profit.
- `mt5_modify_position`: Dynamically adjust SL/TP.
- `mt5_close_position`: Close full or partial position lots.
- `mt5_close_all`: Instant liquidation or symbol-specific panic close.
- `mt5_configure_risk_guard`: Manage global drawdown protection, trailing stop distance, and lot caps.
- `mt5_backtest_strategy`: Run backtests across candles with equity curve, win rate, and profit factor.
