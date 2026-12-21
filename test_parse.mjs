import './api/_lib/collector.js';
import './api/_lib/sources.js';

const result = parseOhlcvSeries([
  { timestamp: Date.now(), open: 100, high: 50, low: 100, close: 80, volume: 1000000 }
]);
console.log('bars:', result.bars.length, 'badBars:', result.badBars);