import { fetchDailyBars } from './api/_lib/providers.js';

async function main() {
  try {
    const result = await fetchDailyBars('BBCA', { timeoutMs: 30000 });
    console.log('Provider result for BBCA:');
    console.log('symbol:', result.symbol);
    console.log('companyName:', result.companyName);
    console.log('bars count:', result.bars.length);
    console.log('first bar:', result.bars[0] ? {
      timestamp: result.bars[0].timestamp,
      open: result.bars[0].open,
      high: result.bars[0].high,
      low: result.bars[0].low,
      close: result.bars[0].close,
    } : 'none');
    console.log('last bar:', result.bars[result.bars.length-1] ? {
      timestamp: result.bars[result.bars.length-1].timestamp,
      open: result.bars[result.bars.length-1].open,
      high: result.bars[result.bars.length-1].high,
      low: result.bars[result.bars.length-1].low,
      close: result.bars[result.bars.length-1].close,
    } : 'none');
  } catch (e) {
    console.error('Error:', e instanceof Error ? e.message : e);
  }
}

main();