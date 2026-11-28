import { CandleData, DetailedSymbolInfo, TickData } from '../../types/mt5.js';
import { mean, stdDev } from './common.js';

export type AssetClass =
  | 'FOREX_MAJOR'
  | 'FOREX_MINOR'
  | 'FOREX_EXOTIC'
  | 'PRECIOUS_METALS'
  | 'COMMODITY'
  | 'CRYPTO'
  | 'INDEX'
  | 'EQUITY'
  | 'OTHER';

export type VolatilityRating = 'ULTRA_LOW' | 'LOW' | 'NORMAL' | 'HIGH' | 'EXTREME';

export interface TradingSessionWindow {
  session: 'ASIAN' | 'LONDON' | 'NEW_YORK' | 'LONDON_NY_OVERLAP' | 'ROLLOVER';
  gmtHours: string;
  activityLevel: 'QUIET' | 'MODERATE' | 'HIGH' | 'PEAK';
  typicalCharacteristics: string;
}

export interface SymbolAutoDetectProfile {
  symbol: string;
  cleanSymbol: string;
  assetClass: AssetClass;
  displayName: string;
  baseCurrency: string;
  quoteCurrency: string;
  digits: number;
  point: number;
  pipSize: number;
  contractSize: number;
  
  // Volatility & Price Mechanics
  currentPrice: number;
  spreadPips: number;
  spreadToAtrRatio: number; // Low (< 0.05) is ideal for scalping
  atr14Pips: number;
  adrPips: number; // Average Daily Range
  volatilityRating: VolatilityRating;
  
  // Optimal Trading Profile
  optimalTimeframes: {
    scalping: string[];
    dayTrading: string[];
    swingTrading: string[];
  };
  recommendedStrategies: {
    strategyType: string;
    name: string;
    suitabilityScore: number; // 0 - 100
    rationale: string;
  }[];
  
  // Recommended Risk & Execution Parameters
  suggestedRiskParams: {
    stopLossPoints: number;
    takeProfitPoints: number;
    trailingStopPoints: number;
    trailingStepPoints: number;
    lotSizeConservative: number;
    maxRecommendedHoldBars: number;
  };

  // Session Behavior
  sessionWindows: TradingSessionWindow[];
  bestSessionToTrade: string;
  
  // Operational Warnings & Notes
  executionCautions: string[];
  analyzedAt: number;
}

/**
 * Auto-detect the asset class from symbol string
 */
export function detectAssetClass(rawSymbol: string): AssetClass {
  const sym = (rawSymbol || '').toUpperCase().trim();

  // Crypto
  if (
    sym.includes('BTC') ||
    sym.includes('ETH') ||
    sym.includes('SOL') ||
    sym.includes('XRP') ||
    sym.includes('BNB') ||
    sym.includes('ADA') ||
    sym.includes('DOGE') ||
    sym.includes('AVAX')
  ) {
    return 'CRYPTO';
  }

  // Precious Metals
  if (
    sym.startsWith('XAU') ||
    sym.startsWith('XAG') ||
    sym.startsWith('XPT') ||
    sym.startsWith('XPD') ||
    sym.includes('GOLD') ||
    sym.includes('SILVER')
  ) {
    return 'PRECIOUS_METALS';
  }

  // Commodity / Energy
  if (
    sym.includes('OIL') ||
    sym.includes('WTI') ||
    sym.includes('BRENT') ||
    sym.includes('NGAS') ||
    sym.includes('GAS') ||
    sym.includes('COPPER')
  ) {
    return 'COMMODITY';
  }

  // Indices
  if (
    sym.includes('US30') ||
    sym.includes('NAS100') ||
    sym.includes('USTEC') ||
    sym.includes('SPX500') ||
    sym.includes('US500') ||
    sym.includes('GER40') ||
    sym.includes('DAX') ||
    sym.includes('UK100') ||
    sym.includes('JPN225') ||
    sym.includes('HK50') ||
    sym.includes('WS30')
  ) {
    return 'INDEX';
  }

  // Forex Majors
  const majors = [
    'EURUSD',
    'GBPUSD',
    'USDJPY',
    'USDCHF',
    'AUDUSD',
    'USDCAD',
    'NZDUSD',
  ];
  for (const m of majors) {
    if (sym.includes(m)) return 'FOREX_MAJOR';
  }

  // Forex Minors / Crosses
  const minorCurrencies = ['EUR', 'GBP', 'JPY', 'CHF', 'AUD', 'CAD', 'NZD'];
  let matchCount = 0;
  for (const c of minorCurrencies) {
    if (sym.includes(c)) matchCount++;
  }
  if (matchCount >= 2) return 'FOREX_MINOR';

  // Forex Exotics
  const exoticCurrencies = [
    'ZAR',
    'TRY',
    'MXN',
    'SEK',
    'NOK',
    'PLN',
    'SGD',
    'HKD',
    'CNH',
    'HUF',
    'CZK',
    'THB',
  ];
  for (const e of exoticCurrencies) {
    if (sym.includes(e)) return 'FOREX_EXOTIC';
  }

  return 'OTHER';
}

/**
 * Auto-detect pip mechanics and point multipliers
 */
export function detectPipMechanics(
  symbol: string,
  assetClass: AssetClass,
  existingDigits?: number
): { digits: number; point: number; pipSize: number; pipMultiplier: number } {
  const sym = symbol.toUpperCase();

  if (assetClass === 'CRYPTO') {
    const digits = existingDigits !== undefined ? existingDigits : sym.includes('BTC') ? 2 : 2;
    const point = Math.pow(10, -digits);
    return { digits, point, pipSize: 1.0, pipMultiplier: 1.0 };
  }

  if (assetClass === 'PRECIOUS_METALS') {
    const digits = existingDigits !== undefined ? existingDigits : 2;
    const point = Math.pow(10, -digits);
    const pipSize = 0.1; // 10 cents for Gold
    return { digits, point, pipSize, pipMultiplier: 10 };
  }

  if (assetClass === 'INDEX') {
    const digits = existingDigits !== undefined ? existingDigits : 2;
    const point = Math.pow(10, -digits);
    return { digits, point, pipSize: 1.0, pipMultiplier: 1.0 };
  }

  if (sym.includes('JPY')) {
    const digits = existingDigits !== undefined ? existingDigits : 3;
    const point = Math.pow(10, -digits);
    return { digits, point, pipSize: 0.01, pipMultiplier: 100 };
  }

  // Standard Forex pairs
  const digits = existingDigits !== undefined ? existingDigits : 5;
  const point = Math.pow(10, -digits);
  return { digits, point, pipSize: 0.0001, pipMultiplier: 10000 };
}

/**
 * Intelligent Auto-Detection Engine
 * Inspects symbol specifications, candles, and live ticks to build a complete profile
 */
export function autoDetectSymbol(
  symbol: string,
  symbolInfo?: DetailedSymbolInfo | null,
  candles?: CandleData[],
  ticks?: TickData[]
): SymbolAutoDetectProfile {
  const cleanSymbol = symbol.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const assetClass = detectAssetClass(cleanSymbol);
  const digits = symbolInfo?.digits ?? (cleanSymbol.includes('JPY') ? 3 : cleanSymbol.includes('BTC') ? 2 : 5);
  const { point, pipSize, pipMultiplier } = detectPipMechanics(cleanSymbol, assetClass, digits);

  // Extract base and quote currencies
  let baseCurrency = cleanSymbol.slice(0, 3);
  let quoteCurrency = cleanSymbol.slice(3, 6);
  if (assetClass === 'CRYPTO') {
    baseCurrency = cleanSymbol.replace('USD', '').replace('USDT', '');
    quoteCurrency = 'USD';
  } else if (cleanSymbol.startsWith('XAU')) {
    baseCurrency = 'XAU';
    quoteCurrency = 'USD';
  }

  const currentPrice =
    symbolInfo?.bid ||
    (ticks && ticks.length > 0 ? ticks[ticks.length - 1].bid : 0) ||
    (candles && candles.length > 0 ? candles[candles.length - 1].close : 1.0);

  // Calculate live spread in pips
  const rawSpreadPoints = symbolInfo?.spread ?? 15;
  const spreadPips = Number(((rawSpreadPoints * point) / pipSize).toFixed(2));

  // Compute ATR & ADR from available candles
  let atr14Price = 0;
  let adrPrice = 0;
  if (candles && candles.length >= 14) {
    const trs: number[] = [];
    for (let i = 1; i < candles.length; i++) {
      const h = candles[i].high;
      const l = candles[i].low;
      const prevClose = candles[i - 1].close;
      const tr = Math.max(h - l, Math.abs(h - prevClose), Math.abs(l - prevClose));
      trs.push(tr);
    }
    const recentTrs = trs.slice(-14);
    atr14Price = mean(recentTrs);
    adrPrice = atr14Price * 1.5;
  } else {
    // Default estimates by asset class
    if (assetClass === 'PRECIOUS_METALS') atr14Price = 25.0; // ~$25 gold range
    else if (assetClass === 'CRYPTO') atr14Price = currentPrice * 0.025; // ~2.5%
    else if (assetClass === 'INDEX') atr14Price = 250;
    else if (cleanSymbol.includes('JPY')) atr14Price = 0.85; // ~85 pips
    else atr14Price = 0.0065; // ~65 pips for EURUSD
    adrPrice = atr14Price * 1.6;
  }

  const atr14Pips = Number((atr14Price / pipSize).toFixed(1));
  const adrPips = Number((adrPrice / pipSize).toFixed(1));

  const spreadToAtrRatio = atr14Pips > 0 ? Number((spreadPips / atr14Pips).toFixed(4)) : 0.05;

  // Volatility classification
  let volatilityRating: VolatilityRating = 'NORMAL';
  if (assetClass === 'CRYPTO' || cleanSymbol.includes('XAU') || cleanSymbol.includes('NAS')) {
    volatilityRating = 'HIGH';
  } else if (cleanSymbol.includes('TRY') || cleanSymbol.includes('ZAR')) {
    volatilityRating = 'EXTREME';
  } else if (cleanSymbol === 'EURGBP' || cleanSymbol === 'EURCHF') {
    volatilityRating = 'LOW';
  } else if (atr14Pips > 120) {
    volatilityRating = 'HIGH';
  }

  // Recommended Optimal Timeframes
  let optimalTimeframes = {
    scalping: ['M1', 'M5'],
    dayTrading: ['M5', 'M15', 'M30'],
    swingTrading: ['H1', 'H4', 'D1'],
  };
  if (assetClass === 'CRYPTO') {
    optimalTimeframes = {
      scalping: ['M5', 'M15'],
      dayTrading: ['M15', 'H1'],
      swingTrading: ['H4', 'D1'],
    };
  } else if (assetClass === 'PRECIOUS_METALS') {
    optimalTimeframes = {
      scalping: ['M1', 'M5'],
      dayTrading: ['M15', 'H1'],
      swingTrading: ['H1', 'H4'],
    };
  }

  // Recommended Strategies & Suitability Scores
  const recommendedStrategies = [];
  if (assetClass === 'PRECIOUS_METALS' || assetClass === 'CRYPTO') {
    recommendedStrategies.push({
      strategyType: 'TREND_MOMENTUM',
      name: 'EMA Crossover & Trend Momentum',
      suitabilityScore: 94,
      rationale:
        'High directional momentum and strong trend continuation characteristics make Gold and Crypto ideal for moving average pullbacks.',
    });
    recommendedStrategies.push({
      strategyType: 'BOLLINGER_BREAKOUT',
      name: 'Volatility Expansion Breakout',
      suitabilityScore: 88,
      rationale:
        'Consolidation squeezes on this asset frequently erupt into powerful directional swings.',
    });
    recommendedStrategies.push({
      strategyType: 'RSI_REVERSAL',
      name: 'RSI Extreme Exhaustion',
      suitabilityScore: 68,
      rationale:
        'Caution: Strong trends can keep RSI pinned in overbought/oversold zones for extended durations.',
    });
  } else if (cleanSymbol === 'EURUSD' || cleanSymbol === 'EURGBP' || cleanSymbol === 'USDCHF') {
    recommendedStrategies.push({
      strategyType: 'RSI_REVERSAL',
      name: 'RSI Mean Reversion & S/R Bounce',
      suitabilityScore: 92,
      rationale:
        'Tight spreads and frequent cyclical range oscillations make major FX pairs prime candidates for mean reversion.',
    });
    recommendedStrategies.push({
      strategyType: 'MULTI_INDICATOR_CONSENSUS',
      name: 'Consensus Trend & Oscillator Confluence',
      suitabilityScore: 89,
      rationale:
        'Filters out false breakout whipsaws during low-volatility trading ranges.',
    });
    recommendedStrategies.push({
      strategyType: 'BOLLINGER_BREAKOUT',
      name: 'London Open Volatility Breakout',
      suitabilityScore: 82,
      rationale:
        'Captures explosive range expansions during the 07:00-09:00 GMT European session open.',
    });
  } else {
    recommendedStrategies.push({
      strategyType: 'MULTI_INDICATOR_CONSENSUS',
      name: 'Multi-Indicator Confluence',
      suitabilityScore: 86,
      rationale:
        'Combines trend and momentum filters to adapt dynamically across changing volatility regimes.',
    });
    recommendedStrategies.push({
      strategyType: 'EMA_CROSSOVER',
      name: 'Dual Moving Average Trend Follower',
      suitabilityScore: 80,
      rationale: 'Reliable benchmark for catching multi-hour trend waves.',
    });
  }

  // Risk & Sizing Parameters (Calculated in Points)
  let stopLossPoints = Math.round(atr14Price * 1.5 / point);
  let takeProfitPoints = Math.round(atr14Price * 2.5 / point);
  let trailingStopPoints = Math.round(atr14Price * 0.8 / point);
  let trailingStepPoints = Math.round(atr14Price * 0.2 / point);

  // Sane bounds for points
  if (assetClass === 'FOREX_MAJOR') {
    stopLossPoints = Math.max(150, Math.min(600, stopLossPoints));
    takeProfitPoints = Math.max(250, Math.min(1200, takeProfitPoints));
    trailingStopPoints = Math.max(100, Math.min(300, trailingStopPoints));
    trailingStepPoints = Math.max(20, Math.min(60, trailingStepPoints));
  } else if (assetClass === 'PRECIOUS_METALS') {
    stopLossPoints = Math.max(250, Math.min(1500, stopLossPoints));
    takeProfitPoints = Math.max(500, Math.min(3000, takeProfitPoints));
    trailingStopPoints = Math.max(200, Math.min(800, trailingStopPoints));
    trailingStepPoints = Math.max(50, Math.min(200, trailingStepPoints));
  } else if (assetClass === 'CRYPTO') {
    stopLossPoints = Math.max(500, Math.min(5000, stopLossPoints));
    takeProfitPoints = Math.max(1000, Math.min(10000, takeProfitPoints));
    trailingStopPoints = Math.max(400, Math.min(2500, trailingStopPoints));
    trailingStepPoints = Math.max(100, Math.min(500, trailingStepPoints));
  }

  const suggestedRiskParams = {
    stopLossPoints,
    takeProfitPoints,
    trailingStopPoints,
    trailingStepPoints,
    lotSizeConservative: assetClass === 'CRYPTO' ? 0.05 : assetClass === 'PRECIOUS_METALS' ? 0.05 : 0.1,
    maxRecommendedHoldBars: assetClass === 'CRYPTO' ? 70 : 40,
  };

  // Session Windows
  const sessionWindows: TradingSessionWindow[] = [
    {
      session: 'ASIAN',
      gmtHours: '00:00 - 08:00 GMT',
      activityLevel: cleanSymbol.includes('JPY') || cleanSymbol.includes('AUD') || cleanSymbol.includes('NZD') ? 'HIGH' : 'QUIET',
      typicalCharacteristics: 'Range-bound consolidation for European pairs; primary liquidity for JPY/AUD.',
    },
    {
      session: 'LONDON',
      gmtHours: '07:00 - 15:00 GMT',
      activityLevel: 'HIGH',
      typicalCharacteristics: 'High institutional volume, trend inception, breakout acceleration.',
    },
    {
      session: 'LONDON_NY_OVERLAP',
      gmtHours: '12:00 - 16:00 GMT',
      activityLevel: 'PEAK',
      typicalCharacteristics: 'Maximum daily volume and liquidity; sharpest trend moves and news events.',
    },
    {
      session: 'NEW_YORK',
      gmtHours: '13:00 - 21:00 GMT',
      activityLevel: 'HIGH',
      typicalCharacteristics: 'Key US economic releases (CPI, NFP, FOMC), high commodity & equity index activity.',
    },
    {
      session: 'ROLLOVER',
      gmtHours: '21:00 - 23:00 GMT',
      activityLevel: 'QUIET',
      typicalCharacteristics: 'Spreads widen significantly as interbank liquidity dries up. Avoid tight scalping.',
    },
  ];

  let bestSessionToTrade = 'London & New York Overlap (12:00 - 16:00 GMT)';
  if (cleanSymbol.includes('JPY') || cleanSymbol.includes('AUD')) {
    bestSessionToTrade = 'Asian & London Overlap (06:00 - 09:00 GMT) or Tokyo session';
  } else if (assetClass === 'CRYPTO') {
    bestSessionToTrade = '24/7 continuous; peak volatility during US Market Hours (13:00 - 21:00 GMT)';
  }

  // Execution Cautions
  const executionCautions: string[] = [];
  if (spreadToAtrRatio > 0.1) {
    executionCautions.push(`Elevated spread-to-ATR ratio (${(spreadToAtrRatio * 100).toFixed(1)}%). Scalping below M5 is discouraged.`);
  }
  if (assetClass === 'PRECIOUS_METALS') {
    executionCautions.push('Gold is highly sensitive to US 10Y Yields, Dollar Index (DXY), and Middle East geopolitical news.');
  }
  if (assetClass === 'CRYPTO') {
    executionCautions.push('Cryptocurrency pairs trade 24/7. Beware of sudden liquidity vacuums on weekends and large liquidation wicks.');
  }
  if (assetClass === 'FOREX_EXOTIC') {
    executionCautions.push('Significant overnight swap/rollover financing costs. Long-term holds should account for negative carry.');
  }
  executionCautions.push('Always enable Trailing Stops or breakeven safeguards prior to tier-1 macroeconomic releases.');

  return {
    symbol,
    cleanSymbol,
    assetClass,
    displayName: (symbolInfo as any)?.description || `${cleanSymbol} (${assetClass.replace(/_/g, ' ')})`,
    baseCurrency,
    quoteCurrency,
    digits,
    point,
    pipSize,
    contractSize: symbolInfo?.contractSize || (assetClass === 'FOREX_MAJOR' ? 100000 : 100),
    currentPrice,
    spreadPips,
    spreadToAtrRatio,
    atr14Pips,
    adrPips,
    volatilityRating,
    optimalTimeframes,
    recommendedStrategies,
    suggestedRiskParams,
    sessionWindows,
    bestSessionToTrade,
    executionCautions,
    analyzedAt: Date.now(),
  };
}
