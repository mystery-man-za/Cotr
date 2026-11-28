export interface AiKnowledgeBase {
  totalObservations: number;
  globalAverageSpeed: number;
  peakVelocityRegistered: number;
  timeOfDayPatterns: Record<string, { avgSpeed: number; sampleCount: number; dominantDirection: string }>;
  lastUpdated: string;
}

export interface KnowledgeUpdateResult {
  totalObservations: number;
  globalAverageSpeed: number;
  peakVelocityRegistered: number;
  updatedHours: string[];
}

let inMemoryKnowledge: AiKnowledgeBase = {
  totalObservations: 1420,
  globalAverageSpeed: 14.8,
  peakVelocityRegistered: 68.4,
  timeOfDayPatterns: {
    '08': { avgSpeed: 24.2, sampleCount: 180, dominantDirection: 'up' },
    '09': { avgSpeed: 31.5, sampleCount: 220, dominantDirection: 'up' },
    '13': { avgSpeed: 38.0, sampleCount: 290, dominantDirection: 'down' },
    '14': { avgSpeed: 44.2, sampleCount: 310, dominantDirection: 'up' },
    '15': { avgSpeed: 36.8, sampleCount: 240, dominantDirection: 'up' },
  },
  lastUpdated: new Date().toISOString(),
};

export function getAiKnowledge(): AiKnowledgeBase {
  return inMemoryKnowledge;
}

export function updateKnowledgeBaseFromTelemetry(
  symbol: string,
  telemetry: Array<{ velocity: number; timestamp: number }>
): KnowledgeUpdateResult {
  if (!telemetry || telemetry.length === 0) {
    return {
      totalObservations: inMemoryKnowledge.totalObservations,
      globalAverageSpeed: inMemoryKnowledge.globalAverageSpeed,
      peakVelocityRegistered: inMemoryKnowledge.peakVelocityRegistered,
      updatedHours: [],
    };
  }

  const newObs = telemetry.length;
  const velocities = telemetry.map((t) => Math.abs(t.velocity));
  const avgSpeed = velocities.reduce((a, b) => a + b, 0) / velocities.length;
  const maxVel = Math.max(...velocities);

  const updatedHours: string[] = [];

  for (const item of telemetry) {
    const d = new Date(item.timestamp);
    const hourKey = String(d.getUTCHours()).padStart(2, '0');
    if (!inMemoryKnowledge.timeOfDayPatterns[hourKey]) {
      inMemoryKnowledge.timeOfDayPatterns[hourKey] = {
        avgSpeed: Math.abs(item.velocity),
        sampleCount: 1,
        dominantDirection: item.velocity >= 0 ? 'up' : 'down',
      };
    } else {
      const p = inMemoryKnowledge.timeOfDayPatterns[hourKey];
      p.avgSpeed = (p.avgSpeed * p.sampleCount + Math.abs(item.velocity)) / (p.sampleCount + 1);
      p.sampleCount++;
    }
    if (!updatedHours.includes(hourKey)) updatedHours.push(hourKey);
  }

  inMemoryKnowledge.totalObservations += newObs;
  inMemoryKnowledge.globalAverageSpeed = Number(
    ((inMemoryKnowledge.globalAverageSpeed * (inMemoryKnowledge.totalObservations - newObs) +
      avgSpeed * newObs) /
      inMemoryKnowledge.totalObservations).toFixed(2)
  );
  if (maxVel > inMemoryKnowledge.peakVelocityRegistered) {
    inMemoryKnowledge.peakVelocityRegistered = Number(maxVel.toFixed(2));
  }
  inMemoryKnowledge.lastUpdated = new Date().toISOString();

  return {
    totalObservations: inMemoryKnowledge.totalObservations,
    globalAverageSpeed: inMemoryKnowledge.globalAverageSpeed,
    peakVelocityRegistered: inMemoryKnowledge.peakVelocityRegistered,
    updatedHours,
  };
}
