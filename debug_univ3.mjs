import fetch from 'node-fetch';
import { getProductionProviders } from './api/_lib/providers.js';

async function main() {
  const providers = getProductionProviders();
  const provider = providers[0];
  
  console.log('Provider:', provider.id, provider.label);
  
  // Test fetchUniverse through provider directly
  console.log('\n--- Testing provider.fetchUniverse directly ---');
  try {
    const result = await provider.fetchUniverse({ timeoutMs: 60000, deadlineAt: Date.now() + 120000 });
    console.log('Universe result, entries:', result.entries.length);
    if (result.entries.length > 0) {
      console.log('First 3 entries:', result.entries.slice(0, 3).map(e => e.symbol));
    } else {
      console.log('No entries - checking why...');
      // Let's also test fetchText directly
      const csvUrl = 'https://dataset.aethereal.top/files/idx-stock-prices.csv';
      const res = await fetch(csvUrl, {
        timeout: 60000,
        headers: {
          'User-Agent': 'Mozilla/5.0 compatible; SAHAM-Intelligence/1.0; +https://saham-intelligence-nine.vercel.app'
        }
      });
      const text = await res.text();
      const rows = text.trim().split('\n').slice(1);
      console.log('Direct fetch rows:', rows.length);
      console.log('First 3 rows:', rows.slice(0, 3).map(r => r.split(',')[1].trim()));
    }
  } catch (e) {
    console.log('Universe provider error:', e.message);
  }
}
main();