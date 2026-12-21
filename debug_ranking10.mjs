import { collectRanking } from './api/_lib/collector.js';

async function main() {
  // Try with a known valid symbol from the universe
  // First, let's see what happens with the batch path
  const r = await collectRanking({ 
    deadlineMs: 60000,
    // No symbol - should use batch path
  });
  console.log('Batch path - httpStatus:', r.httpStatus);
  console.log('data_status:', r.payload?.meta?.data_status);
  console.log('provider_id:', r.payload?.meta?.provider_id);
  console.log('sources_used:', r.payload?.meta?.sources_used);
  console.log('active_candidates:', r.payload?.meta?.active_candidates);
  
  if (r.payload?.ranking_by_period) {
    for (const period of ['1D', '1W', '1M', '1Y']) {
      console.log(period + ':', r.payload.ranking_by_period[period]?.length || 0, 'candidates');
    }
  }
}

main().catch(e => console.error('Error:', e.message));