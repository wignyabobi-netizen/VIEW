import { parseOhlcvSeries } from './api/_lib/sources.js';

// Test various scenarios that might come from aethereal CSV
const tests = [
  // Normal bar
  [{ timestamp: Date.now(), open: 50, high: 60, low: 40, close: 55, volume: 1000000 }],
  // Bar with high < low (the aethereal case)
  [{ timestamp: Date.now(), open: 50, high: 40, low: 30, close: 35, volume: 1000000 }],
  // Bar where after swap, h < Math.max(o,c) fails
  [{ timestamp: Date.now(), open: 55, high: 45, low: 40, close: 42, volume: 1000000 }],
  // Bar where after swap, l > Math.min(o,c) fails  
  [{ timestamp: Date.now(), open: 45, high: 50, low: 35, close: 48, volume: 1000000 }],
  // Bar with all valid values
  [{ timestamp: Date.now(), open: 50, high: 70, low: 30, close: 60, volume: 1000000 }],
];

for (let i = 0; i < tests.length; i++) {
  console.log(`\n=== Test ${i + 1} ===`);
  try {
    const result = parseOhlcvSeries(tests[i]);
    console.log('Bars received:', result.bars.length, 'badBars:', result.badBars, 'duplicates:', result.duplicates);
    if (result.bars.length > 0) {
      console.log('First bar:', JSON.stringify(result.bars[0]));
    }
  } catch (e) {
    console.log('ERROR:', e instanceof Error ? e.message : e);
  }
}
