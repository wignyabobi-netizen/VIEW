import { parseOhlcvSeries } from './api/_lib/sources.ts';

console.log('=== Test 1: Bar with high < low ===');
const testBars1 = [
  { timestamp: Date.now(), open: 50, high: 40, low: 30, close: 35, volume: 1000000 }
];
try {
  const result = parseOhlcvSeries(testBars1);
  console.log('Bars received:', result.bars.length);
  console.log('Bad bars:', result.badBars);
  if (result.bars.length > 0) {
    const b = result.bars[0];
    console.log('Bar:', JSON.stringify(b));
    console.log('high < low:', b.high < b.low);
    console.log('high >= open, close:', b.high >= b.open, b.high >= b.close);
    console.log('low <= open, close:', b.low <= b.open, b.low <= b.close);
  }
} catch (e) {
  console.log('ERROR:', e instanceof Error ? e.message : e);
}

console.log('\n=== Test 2: Normal bar ===');
const testBars2 = [
  { timestamp: Date.now(), open: 50, high: 60, low: 40, close: 55, volume: 1000000 }
];
try {
  const result = parseOhlcvSeries(testBars2);
  console.log('Bars received:', result.bars.length);
  console.log('Bad bars:', result.badBars);
  if (result.bars.length > 0) {
    const b = result.bars[0];
    console.log('Bar:', JSON.stringify(b));
  }
} catch (e) {
  console.log('ERROR:', e instanceof Error ? e.message : e);
}

console.log('\n=== Test 3: Bar with high < Math.max(o,c) ===');
const testBars3 = [
  { timestamp: Date.now(), open: 50, high: 45, low: 44, close: 55, volume: 1000000 }
];
try {
  const result = parseOhlcvSeries(testBars3);
  console.log('Bars received:', result.bars.length);
  console.log('Bad bars:', result.badBars);
} catch (e) {
  console.log('ERROR:', e instanceof Error ? e.message : e);
}

console.log('\n=== Test 4: Bar with l > Math.min(o,c) ===');
const testBars4 = [
  { timestamp: Date.now(), open: 50, high: 55, low: 56, close: 45, volume: 1000000 }
];
try {
  const result = parseOhlcvSeries(testBars4);
  console.log('Bars received:', result.bars.length);
  console.log('Bad bars:', result.badBars);
} catch (e) {
  console.log('ERROR:', e instanceof Error ? e.message : e);
}