import { parseOhlcvSeries } from './api/_lib/sources.ts';

const result = parseOhlcvSeries([
  { timestamp: Date.now(), open: 100, high: 50, low: 100, close: 80, volume: 1000000 }
]);
console.log('bars:', result.bars.length, 'badBars:', result.badBars);