import { collectRanking } from './api/_lib/collector.js';

async function main() {
  try {
    const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 60000 });
    console.log('httpStatus:', r.httpStatus);
    console.log('payload keys:', Object.keys(r.payload || {}));
    
    const meta = r.payload?.meta;
    if (meta) {
      console.log('data_status:', meta.data_status);
      console.log('data_source_status:', meta.data_source_status);
      console.log('provider_id:', meta.provider_id);
      console.log('sources_used:', meta.sources_used);
      console.log('active_candidates:', meta.active_candidates);
      console.log('ranking_updated_at:', meta.ranking_updated_at);
      console.log('timestamp:', meta.timestamp);
    }
    
    const ranking_by_period = r.payload?.ranking_by_period;
    console.log('ranking_by_period keys:', Object.keys(ranking_by_period || {}));
    
    for (const period of ['1D', '1W', '1M', '1Y']) {
      const candidates = ranking_by_period?.[period];
      console.log(period + ': ' + (candidates?.length || 0) + ' candidates');
      if (candidates && candidates.length > 0) {
        console.log('  First rank:', candidates[0]?.rank);
        console.log('  First score:', candidates[0]?.score);
        console.log('  First finalStatus:', candidates[0]?.finalStatus);
        console.log('  First stages:', candidates[0]?.stages?.length);
      }
    }
  } catch (e) {
    console.error('Exception:', e.message);
    console.error('Stack:', e.stack?.substring(0, 500));
  }
}

main();