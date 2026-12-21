import { getProductionProviders } from './api/_lib/providers.js';

async function main() {
  const providers = getProductionProviders();
  const provider = providers.find(p => p.id === 'aethereal_idx');
  
  // Fetch universe
  const universe = await provider.fetchUniverse({ timeoutMs: 10000, deadlineAt: Date.now() + 10000 });
  console.log('Universe entries:', universe.entries.length);
  
  // List all symbols
  const symbols = universe.entries.map(e => e.symbol).sort();
  console.log('Total unique symbols:', symbols.length);
  console.log('First 20 symbols:', symbols.slice(0, 20));
  console.log('Last 10 symbols:', symbols.slice(-10));
  
  // Check for BBCA
  const hasBBCA = symbols.includes('BBCA');
  console.log('Has BBCA:', hasBBCA);
  
  // Check for common IDX banking symbols
  const bankingSymbols = symbols.filter(s => /BBCA|BBNI|BMAS|MEGA|SUMN|TIRT|PRIM/.test(s));
  console.log('Banking symbols found:', bankingSymbols);
}

main().catch(e => console.error('Error:', e.message));