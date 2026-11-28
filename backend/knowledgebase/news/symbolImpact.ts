import { fetchMarketNews, MarketNewsItem } from './newsEngine.js';
import { getUpcomingEconomicEvents, EconomicEvent } from './economicCalendar.js';

export interface SymbolNewsImpact {
  symbol: string;
  netSentimentScore: number; // -100 (Extremely Bearish) to +100 (Extremely Bullish)
  overallSentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  eventRiskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  activeAlerts: string[];
  recentNews: MarketNewsItem[];
  upcomingEvents: EconomicEvent[];
  tradingRecommendation: string;
  analyzedAt: number;
}

export async function analyzeSymbolNewsImpact(symbol: string): Promise<SymbolNewsImpact> {
  const cleanSymbol = (symbol || 'EURUSD').replace(/[^A-Za-z0-9]/g, '').toUpperCase();

  // Fetch news & economic events
  const news = await fetchMarketNews(cleanSymbol);
  const { events, activeAlerts } = getUpcomingEconomicEvents(cleanSymbol);

  // Compute sentiment
  let totalScore = 0;
  if (news.length > 0) {
    for (const item of news) {
      totalScore += item.sentimentScore;
    }
    totalScore = Math.round(totalScore / news.length);
  }

  let overallSentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL' = 'NEUTRAL';
  if (totalScore >= 25) overallSentiment = 'BULLISH';
  else if (totalScore <= -25) overallSentiment = 'BEARISH';

  // Determine event risk level
  let eventRiskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL' = 'LOW';
  if (activeAlerts.length > 0) {
    eventRiskLevel = 'CRITICAL';
  } else if (events.some((e) => e.impact === 'HIGH')) {
    eventRiskLevel = 'HIGH';
  } else if (events.some((e) => e.impact === 'MEDIUM')) {
    eventRiskLevel = 'MODERATE';
  }

  // Trading Recommendation
  let tradingRecommendation = 'Normal trading conditions. Monitor technical setups.';
  if (eventRiskLevel === 'CRITICAL') {
    tradingRecommendation =
      'Tier-1 macroeconomic event imminent! Avoid initiating market orders. Spreads can spike by 300% and slippage is likely.';
  } else if (eventRiskLevel === 'HIGH') {
    tradingRecommendation =
      'High-impact economic catalyst scheduled today. Tighten trailing stops on profitable positions and prepare for directional volatility.';
  } else if (overallSentiment === 'BULLISH') {
    tradingRecommendation =
      'Positive macro news flow supports bullish continuation. Look for long pullbacks near key technical support.';
  } else if (overallSentiment === 'BEARISH') {
    tradingRecommendation =
      'Bearish macro sentiment dominating. Beware of fake breakouts to the upside; favor short setups on resistance tests.';
  }

  return {
    symbol: cleanSymbol,
    netSentimentScore: totalScore,
    overallSentiment,
    eventRiskLevel,
    activeAlerts,
    recentNews: news.slice(0, 5),
    upcomingEvents: events.slice(0, 5),
    tradingRecommendation,
    analyzedAt: Date.now(),
  };
}
