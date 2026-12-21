import { collectRanking } from './api/_lib/collector.js';
import { parseOhlcvSeries } from './api/_lib/sources.js';
import { screenSymbolAllPeriods } from './api/_lib/screening.js';

async function main() {
  // First, test parseOhlcvSeries directly
  console.log('=== Test parseOhlcvSeries ===');
  
  // Simulate bar with high < low (common in aethereal CSV)
  const testBars1 = [
    { timestamp: Date.now(), open: 50, high: 40, low: 30, close: 35, volume: 1000000 }
  ];
  try {
    const result = parseOhlcvSeries(testBars1);
    console.log('Bars with high<low - received:', result.bars.length, 'badBars:', result.badBars);
    if (result.bars.length > 0) {
      const b = result.bars[0];
      console.log('Bar:', JSON.stringify(b));
      console.log('After swap - high < low:', b.high < b.low);
    }
  } catch (e) {
    console.log('ERROR parseOhlcvSeries:', e instanceof Error ? e.message : e);
  }
  
  // Normal bar
  console.log('\n=== Normal bar ===');
  const testBars2 = [
    { timestamp: Date.now(), open: 50, high: 60, low: 40, close: 55, volume: 1000000 }
  ];
  try {
    const result = parseOhlcvSeries(testBars2);
    console.log('Normal bar - received:', result.bars.length, 'badBars:', result.badBars);
  } catch (e) {
    console.log('ERROR:', e instanceof Error ? e.message : e);
  }
  
  // Test collectRanking
  console.log('\n=== Test collectRanking ===');
  try {
    const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
    console.log('httpStatus:', r.httpStatus);
    console.log('data_status:', r.payload?.meta?.data_status);
    console.log('active_candidates:', r.payload?.meta?.active_candidates);
    if (r.payload?.ranking_by_period) {
      for (const p of ['1D', '1W', '1M', '1Y']) {
        console.log(p + ':', r.payload.ranking_by_period[p]?.length || 0);
      }
    }
  } catch (e) {
    console.log('collectRanking ERROR:', e instanceof Error ? e.message : e);
  }
}

main().catch(e => console.error('Fatal:', e));
