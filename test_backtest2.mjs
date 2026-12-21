import { runBacktest } from './api/_lib/screening.js';
import { parseOhlcvSeries } from './api/_lib/sources.js';

async function main() {
  try {
    // Fetch BBCA data directly
    const fs = require('fs');
    const csv = fs.readFileSync('C:/Users/Wigny/.opencode/VIEW/data/bbca.csv', 'utf8');
    const rows = csv.trim().split('\n');
    const bars = [];
    for (const row of rows) {
      const cols = row.split(',');
      if (cols.length >= 6) {
        const ts = parseInt(cols[0]);
        const o = parseFloat(cols[1]);
        const h = parseFloat(cols[2]);
        const l = parseFloat(cols[3]);
        const c = parseFloat(cols[4]);
        const v = parseInt(cols[5]);
        bars.push({ timestamp: ts, open: o, high: h, low: l, close: c, volume: v });
      }
    }
    console.log('Total bars:', bars.length);
    console.log('First bar:', bars[0]?.timestamp, 'Last bar:', bars[bars.length-1]?.timestamp);
    
    // Run backtest for each period
    const periods = ['1D', '1W', '1M', '1Y'];
    const periodDays = { '1D': 1, '1W': 7, '1M': 30, '1Y': 365 };
    
    for (const p of periods) {
      const result = runBacktest(bars, p);
      console.log(p + ': sampleSize=' + result.sampleSize + ' successes=' + result.successfulSampleCount + ' failures=' + result.failedSampleCount + ' accuracy=' + result.accuracy);
      console.log('  horizonBars=' + result.horizonBars + ' targetPct=' + result.targetPct + ' stopPct=' + result.stopPct);
      console.log('  leakageFree=' + result.leakageFree + ' horizonReached=' + result.horizonReached);
    }
    
  } catch (e) {
    console.error('Error:', e instanceof Error ? e.message : e);
  }
}
main();
