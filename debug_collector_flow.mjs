import { getProductionProviders, resolveProviders } from './api/_lib/providers.js';
import { providerCallOptions } from './api/_lib/collector.js';
import { withSourceRetry } from './api/_lib/http.js';
import { parseUniverseEntries, parseOhlcvSeries } from './api/_lib/sources.js';

async function main() {
  const resolved = resolveProviders(undefined);
  const providers = resolved.active;
  const audit = resolved.audit;
  
  console.log('Providers:', providers.length);
  console.log('Audit:', audit.length);
  
  const batchParams = {
    limit: 40,
    offset: 0,
  };
  
  const now = new Date();
  const deadlineAt = 10000000000;
  
  const retryOptions = {
    deadlineAt: deadlineAt - 150,
    maxAttempts: 2,
    baseDelayMs: 120,
    maxDelayMs: 400,
    sleep: undefined,
  };
  
  let chosen = null;
  
  for (let pi = 0; pi < providers.length; pi++) {
    const provider = providers[pi];
    console.log('\n--- Trying provider:', provider.id, '---');
    
    try {
      const universeRaw = await withSourceRetry(
        () => provider.fetchUniverse(providerCallOptions(deadlineAt, 30000)),
        retryOptions
      );
      console.log('Universe raw type:', typeof universeRaw, Array.isArray(universeRaw) ? 'array len=' + universeRaw.length : 'not array');
      
      const parsedUniverse = parseUniverseEntries(universeRaw);
      console.log('Parsed universe entries:', parsedUniverse.entries.length, 'rejected:', parsedUniverse.rejected.length);
      
      if (parsedUniverse.entries.length === 0) {
        console.log('UNIVERSE EMPTY - would throw');
        throw new Error('Daftar universe kosong dari provider');
      }
      
      const indexRaw = await withSourceRetry(
        () => provider.fetchIndexBars(providerCallOptions(deadlineAt, 30000)),
        retryOptions
      );
      console.log('Index bars length:', indexRaw.length);
      
      const parsedIndex = parseOhlcvSeries(indexRaw);
      console.log('Parsed index bars:', parsedIndex.bars.length);
      
      chosen = {
        provider,
        entries: parsedUniverse.entries,
        rejected: parsedUniverse.rejected,
        indexBars: parsedIndex.bars,
      };
      console.log('CHOSEN provider:', chosen.provider.id);
      break;
    } catch (error) {
      console.log('Provider failed:', error.message);
    }
  }
  
  if (!chosen) {
    console.log('\nNO PROVIDER CHOSEN - would return 503');
  } else {
    console.log('\nPROVIDER CHOSEN successfully!');
    console.log('Entries count:', chosen.entries.length);
    console.log('First entry:', chosen.entries[0]?.symbol);
  }
}
main();