import { getProductionProviders } from './api/_lib/providers.js';

async function main() {
  const providers = getProductionProviders();
  const provider = providers[0];
  
  console.log('Provider:', provider.id, provider.label);
  
  // Test fetchIndexBars and fetchDailyBars first (these work)
  console.log('\n--- Testing fetchIndexBars ---');
  try {
    const result = await provider.fetchIndexBars({ timeoutMs: 30000, deadlineAt: Date.now() + 60000 });
    console.log('Index bars length:', result.length);
    console.log('First bar timestamp:', result[0]?.timestamp);
  } catch (e) {
    console.log('Index bars error:', e.message);
  }
  
  console.log('\n--- Testing fetchDailyBars BBCA ---');
  try {
    const result = await provider.fetchDailyBars('BBCA', { timeoutMs: 30000, deadlineAt: Date.now() + 60000 });
    console.log('Daily bars length:', result.bars.length);
    console.log('First bar symbol:', result.bars[0]?.symbol);
  } catch (e) {
    console.log('Daily bars error:', e.message);
  }
  
  // Now test fetchUniverse with explicit debug
  console.log('\n--- Testing fetchUniverse with debug ---');
  try {
    const csvUrl = 'https://dataset.aethereal.top/files/idx-stock-prices.csv';
    const fetch = (await import('node-fetch')).fetch;
    const res = await fetch(csvUrl, {
      timeout: 30000,
      headers: { 'User-Agent': 'Mozilla/5.0 compatible' }
    });
    const text = await res.text();
    const rows = text.trim().split('\n').slice(1);
    console.log('Total rows:', rows.length);
    
    // Apply the same parsing logic as the provider
    let validRows = 0;
    const entries = [];
    for (const row of rows) {
      const cols = row.split(',');
      if (cols.length < 7) { validRows++; continue; }
      const dateStr = cols[0].trim();
      const ticker = cols[1].trim().toUpperCase();
      const name = cols[2].trim() || ticker;
      const open = parseFloat(cols[3]);
      const high = parseFloat(cols[4]);
      const low = parseFloat(cols[5]);
      const close = parseFloat(cols[6]);
      if (!dateStr || !ticker || isNaN(open) || isNaN(high) || isNaN(low) || isNaN(close)) { validRows++; continue; }
      const ms = Date.parse(dateStr);
      if (isNaN(ms)) { validRows++; continue; }
      validRows--;
      entries.push({
        symbol: ticker,
        name: name || ticker,
        marketCap: null,
        price: null,
        changePct: null,
        revenue: null,
      });
    }
    console.log('Valid entries parsed:', entries.length);
    console.log('First 3 symbols:', entries.slice(0, 3).map(e => e.symbol));
  } catch (e) {
    console.log('Direct fetch error:', e.message);
  }
}
main();