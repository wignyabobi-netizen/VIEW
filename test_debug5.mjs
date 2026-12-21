import { collectRanking } from './api/_lib/collector.js';

async function main() {
  try {
    const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
    const payload = r.payload;
    
    console.log('=== providerBars result check ===');
    // Check what data came through
    const meta = payload?.meta;
    if (meta) {
      console.log('coverage error:', meta.coverage.error);
      console.log('coverage failed:', meta.coverage.failed);
      console.log('coverage deep_fetch_failed:', meta.coverage.deep_fetch_failed);
      console.log('sources_used:', meta.sources_used);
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
          console.log('    no_lookahead_bias:', c.no_lookahead_bias);
          // Check stage results
          if (c.stageResults && c.stageResults.length > 0) {
            for (let i = 0; i < c.stageResults.length; i++) {
              const sr = c.stageResults[i];
              console.log(`    stage ${i+1} finalStatus:`, sr.finalStatus);
              console.log(`    stage ${i+1} reason:`, sr.reason);
              console.log(`    stage ${i+1} metrics:`, JSON.stringify(sr.metrics));
            }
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
    }
    
    // Check if providerBars returned companyName
    console.log('\\n=== Tracing provider ===');
    // The provider result should have companyName now
    console.log('Done');
  } catch (e) {
    console.error('Error:', e instanceof Error ? e.message : e);
  }
}

main();