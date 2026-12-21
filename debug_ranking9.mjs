import { collectRanking } from './api/_lib/collector.js';

async function main() {
  // Try single symbol without symbol parameter first
  const r = await collectRanking({ deadlineMs: 60000 });
  console.log('Without symbol - httpStatus:', r.httpStatus);
  console.log('data_status:', r.payload?.meta?.data_status);
  console.log('provider_id:', r.payload?.meta?.provider_id);
  console.log('active_candidates:', r.payload?.meta?.active_candidates);
  
  if (r.payload?.ranking_by_period) {
    for (const period of ['1D', '1W', '1M', '1Y']) {
      console.log(period + ':', r.payload.ranking_by_period[period]?.length || 0, 'candidates');
    }
  }
}

main().catch(e => console.error('Error:', e.message));