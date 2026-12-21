import { collectRanking } from './api/_lib/collector.js';

async function main() {
  const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
  console.log('httpStatus:', r.httpStatus);
  console.log('data_status:', r.payload?.meta?.data_status);
  console.log('active_candidates:', r.payload?.meta?.active_candidates);
  if (r.payload?.ranking_by_period) {
    for (const p of ['1D', '1W', '1M', '1Y']) {
      console.log(p + ':', r.payload.ranking_by_period[p]?.length || 0);
    }
  }
}

main().catch(e => console.error('Error:', e));
