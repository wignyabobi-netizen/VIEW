import { getProductionProviders } from './api/_lib/providers.js';

async function main() {
  const providers = getProductionProviders();
  const provider = providers[0]; // aethereal_idx
  
  console.log('Testing fetchUniverse:');
  try {
    const universe = await provider.fetchUniverse({ timeoutMs: 15000, deadlineAt: Date.now() + 30000 });
    console.log('  Success, entries:', universe.entries.length);
    console.log('  First entry:', universe.entries[0]?.symbol, '-', universe.entries[0]?.name);
  } catch (e) {
    console.log('  Error:', e.message);
  }
  
  console.log('Testing fetchIndexBars:');
  try {
    const index = await provider.fetchIndexBars({ timeoutMs: 15000, deadlineAt: Date.now() + 30000 });
    console.log('  Success, bars count:', index.length);
    console.log('  First bar:', index.length > 0 ? JSON.stringify(index[0]) : 'none');
  } catch (e) {
    console.log('  Error:', e.message);
  }
}

main();