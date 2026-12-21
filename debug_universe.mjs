import { fetchUniverse } from './api/_lib/providers.js';

async function main() {
  const universe = await fetchUniverse({ timeoutMs: 10000 });
  console.log('Universe entries:', universe.entries.length);
  const symbols = universe.entries.map(e => e.symbol);
  console.log('Sample symbols:', symbols.slice(0, 10));
  console.log('Has BBCA:', symbols.includes('BBCA'));
  console.log('Has Bank Central Asia:', symbols.includes('BBCA') || symbols.includes('BBCA.JK') || symbols.some(s => s.includes('BBCA')));
  
  // Look for BBCA or similar
  const bcca = symbols.find(s => s.toUpperCase().includes('BBCA') || s.toUpperCase().includes(' central ') || s.toUpperCase().includes('PERS'));
  console.log('Similar symbols:', bcca);
  
  // Print a few entries
  console.log('First 5 entries:', universe.entries.slice(0, 5).map(e => `${e.symbol}: ${e.name}`));
}

main().catch(e => console.error('Error:', e));