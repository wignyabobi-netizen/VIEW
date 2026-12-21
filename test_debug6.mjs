import { collectRanking } from './api/_lib/collector.js';

async function main() {
  try {
    const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
    const payload = r.payload;
    
    // Check what data came through from provider
    console.log('=== Coverage detail ===');
    const cov = payload?.meta?.coverage;
    if (cov) {
      for (const key of Object.keys(cov)) {
        if (key !== 'failed' && key !== 'deep_fetch_failed') {
          console.log(key + ':', cov[key]);
        }
      }
      console.log('failed:', JSON.stringify(cov.failed));
      console.log('deep_fetch_failed:', JSON.stringify(cov.deep_fetch_failed));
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
              console.log(`    stage ${i+1} metrics.companyName:`, sr.metrics?.companyName);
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
    
    // Check if providerBars returned companyName by looking at what collector received
    console.log('\\n=== Check entry from collector ===');
    // The entry should have companyName now
    if (payload?.ranking_by_period?.[ '1D' ]?.length > 0) {
      const first = payload.ranking_by_period['1D'][0];
      console.log('First candidate keys:', Object.keys(first));
      console.log('First candidate company_name:', first.company_name);
    }
    
  } catch (e) {
    console.error('Error:', e instanceof Error ? e.message : e);
  }
}

main();