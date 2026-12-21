import { getProductionProviders, resolveProviders, getProviderAudit } from './api/_lib/providers.js';
import { providerCallOptions } from './api/_lib/collector.js';

async function main() {
  const resolved = resolveProviders(undefined);
  const providers = resolved.active;
  const audit = resolved.audit;
  
  console.log('Providers:', providers.length);
  console.log('Audit:', audit.length);
  
  const provider = providers[0];
  console.log('Provider:', provider.id, provider.label, 'status:', provider.status);
  
  // Test fetchUniverse with 30000ms cap
  console.log('\n--- Testing fetchUniverse with capMs=30000 ---');
  try {
    const universeRaw = await fetch('https://dataset.aethereal.top/files/idx-stock-prices.csv')
      .then(r => r.text());
    console.log('Universe fetched, length:', universeRaw.length);
    const entries = universeRaw.trim().split('\n').slice(1);
    console.log('Entries count:', entries.length);
    // Parse first entry
    const first = entries[0].split(',');
    console.log('First entry symbol:', first[1]);
  } catch (e) {
    console.log('Universe fetch error:', e.message);
  }
  
  // Test fetchUniverse through provider with providerCallOptions
  console.log('\n--- Testing provider.fetchUniverse with providerCallOptions ---');
  try {
    const opts = providerCallOptions(Date.now() + 60000, 30000);
    console.log('Options timeoutMs:', opts.timeoutMs);
    const start = Date.now();
    const result = await provider.fetchUniverse({ timeoutMs: opts.timeoutMs, deadlineAt: Date.now() + 60000 });
    console.log('Universe result, entries:', result.entries.length);
    console.log('Time taken:', Date.now() - start);
  } catch (e) {
    console.log('Universe provider error:', e.message);
  }
}
main();