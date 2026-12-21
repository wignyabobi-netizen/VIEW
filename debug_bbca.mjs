import fetch from 'node-fetch';
import { parseOhlcvSeries } from './api/_lib/sources.js';

(async () => {
  try {
    const res = await fetch('https://dataset.aethereal.top/files/idx-stock-prices.csv', { timeout: 10000 });
    const text = await res.text();
    const rows = text.trim().split('\n').slice(1);
    
    // Find BBCA rows
    const bccaRows = rows.filter(row => {
      const c = row.split(',');
      return c[1].trim().toUpperCase() === 'BBCA';
    });
    
    console.log('BBCA rows found:', bccaRows.length);
    
    if (bccaRows.length > 0) {
      console.log('First BBCA row:', bccaRows[0].substring(0, 100));
      console.log('Last BBCA row:', bccaRows[bccaRows.length-1].substring(0, 100));
      
      // Parse the bars
      const parsed = parseOhlcvSeries(bccaRows.map(row => row.split(',')), { maxBars: 300 });
      console.log('Parsed bars count:', parsed.bars.length);
      console.log('First bar:', JSON.stringify(parsed.bars[0], null, 2));
      console.log('Last bar:', JSON.stringify(parsed.bars[parsed.bars.length-1], null, 2));
      console.log('Bad bars:', parsed.badBars);
      console.log('Duplicates:', parsed.duplicates);
    }
  } catch (e) {
    console.error('Error:', e.message);
  }
})();