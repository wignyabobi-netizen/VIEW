import { collectRanking } from './api/_lib/collector.js';

async function main() {
  // Try collectRanking
  try {
    const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
    console.log('\\n=== Ranking Result ===');
    console.log('httpStatus:', r.httpStatus);
    console.log('data_status:', r.payload?.meta?.data_status);
    console.log('active_candidates:', r.payload?.meta?.active_candidates);
    if (r.payload?.ranking_by_period) {
      for (const p of ['1D', '1W', '1M', '1Y']) {
        console.log(p + ':', r.payload.ranking_by_period[p]?.length || 0);
        if (r.payload.ranking_by_period[p]?.length > 0) {
          const first = r.payload.ranking_by_period[p][0];
          console.log('  First candidate keys:', Object.keys(first));
          console.log('  symbol:', first.symbol);
          console.log('  company_name:', first.company_name);
          console.log('  score:', first.score);
          console.log('  finalStatus (stage 8):', first?.stageResults?.[8]?.finalStatus);
          console.log('  candidate_status:', first?.candidate_status);
          console.log('  rejectionReason:', first?.stageResults?.[8]?.rejectionReason);
        }
      }
    }
    // Check metadata for more details
    if (r.payload?.meta) {
      const m = r.payload.meta;
      console.log('Coverage:', JSON.stringify(m.coverage));
      console.log('Sources used:', m.sources_used);
      console.log('Ranking updated at:', m.ranking_updated_at);
      console.log('Fetch timestamp:', m.fetch_timestamp);
    }
  } catch (e) {
    console.error('Error:', e instanceof Error ? e.message : e);
  }
}

main();