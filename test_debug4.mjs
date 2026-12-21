import { collectRanking } from './api/_lib/collector.js';

async function main() {
  try {
    const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
    const payload = r.payload;
    
    // Check the meta coverage detail
    console.log('=== Coverage detail ===');
    const cov = payload?.meta?.coverage;
    if (cov) {
      for (const key of Object.keys(cov)) {
        if (key !== 'failed' && key !== 'deep_fetch_failed') {
          console.log(key + ':', cov[key]);
        }
      }
      console.log('failed:', cov.failed);
      console.log('deep_fetch_failed:', cov.deep_fetch_failed);
    }
    
    console.log('\\n=== ranking_by_period ===');
    if (payload?.ranking_by_period) {
      for (const p of ['1D', '1W', '1M', '1Y']) {
        const arr = payload.ranking_by_period[p];
        console.log(p + ':', arr?.length || 0, 'candidates');
        if (arr?.length > 0) {
          const c = arr[0];
          console.log('  First candidate:');
          console.log('    symbol:', c.symbol);
          console.log('    company_name:', c.company_name);
          console.log('    score:', c.score);
          console.log('    candidate_status:', c.candidate_status);
          console.log('    data_status:', c.data_status);
          console.log('    verification_status:', c.verification_status);
          console.log('    horizon_reached:', c.horizon_reached);
          console.log('    leakage_free:', c.leakage_free);
          console.log('    no_lookahead_bias:', c.no_lookahead_bias);
          // Check stage results
          if (c.stageResults && c.stageResults.length > 0) {
            console.log('    stage 1 finalStatus:', c.stageResults[0]?.finalStatus);
            console.log('    stage 1 reason:', c.stageResults[0]?.reason);
            console.log('    stage 8 finalStatus:', c.stageResults[8]?.finalStatus);
            console.log('    stage 8 score:', c.stageResults[8]?.metrics?.score);
          }
        }
      }
    }
    
    console.log('\\n=== Meta detail ===');
    if (payload?.meta) {
      const m = payload.meta;
      console.log('active_candidates:', m.active_candidates);
      console.log('sources_used:', m.sources_used);
      console.log('provider_id:', m.provider_id);
      console.log('universe_total:', m.universe_total);
      console.log('universe_available_symbols:', m.universe_available_symbols);
      console.log('universe_rejected_count:', m.universe_rejected_count);
      console.log('failed_chart:', m.failed_chart);
      console.log('deep_fetch_failed:', m.deep_fetch_failed?.length);
      console.log('note:', m.note);
    }
  } catch (e) {
    console.error('Error:', e instanceof Error ? e.message : e);
  }
}

main();