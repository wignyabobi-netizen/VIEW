import { resolveProviders } from './api/_lib/providers.js';
import { collectRanking } from './api/_lib/collector.js';

const resolved = resolveProviders(undefined);
console.log('Resolved providers:');
console.log('  active:', resolved.active.length);
console.log('  active[0]:', resolved.active[0]?.id);

try {
  const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 60000 });
  console.log('Result httpStatus:', r.httpStatus);
  console.log('payload meta provider_id:', r.payload?.meta?.provider_id);
  console.log('payload meta data_status:', r.payload?.meta?.data_status);
} catch (e) {
  console.error('Exception:', e.message);
}