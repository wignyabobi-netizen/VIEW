import { collectRanking } from './api/_lib/collector.js';

async function main() {
  const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 60000 });
  console.log('httpStatus:', r.httpStatus);
  console.log('meta data_status:', r.payload?.meta?.data_status);
  console.log('meta provider_id:', r.payload?.meta?.provider_id);
  console.log('meta sources_used:', r.payload?.meta?.sources_used);
  console.log('meta active_candidates:', r.payload?.meta?.active_candidates);
}
main().catch(e => console.error('Unhandled:', e.message));