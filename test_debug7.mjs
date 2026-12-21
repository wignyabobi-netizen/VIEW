import { collectRanking } from './api/_lib/collector.js';

async function main() {
  try {
    const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
    const payload = r.payload;
    
    console.log('=== Full payload inspection ===');
    console.log('httpStatus:', r.httpStatus);
    console.log('data_status:', payload?.meta?.data_status);
    console.log('active_candidates:', payload?.meta?.active_candidates);
    
    if (payload?.ranking_by_period) {
      for (const p of ['1D', '1W', '1M', '1Y']) {
        const arr = payload.ranking_by_period[p];
        console.log(p + ':', arr?.length || 0, 'candidates');
        if (arr?.length > 0) {
          for (let i = 0; i < Math.min(arr.length, 3); i++) {
            const c = arr[i];
            console.log(`  Candidate ${i+1}:`);
            console.log('    symbol:', c.symbol);
            console.log('    company_name:', c.company_name);
            console.log('    candidate_status:', c.candidate_status);
            console.log('    data_status:', c.data_status);
            console.log('    verification_status:', c.verification_status);
            console.log('    horizon_reached:', c.horizon_reached);
            console.log('    no_lookahead_bias:', c.no_lookahead_bias);
            if (c.stageResults && c.stageResults.length > 0) {
              for (let j = 0; j < c.stageResults.length; j++) {
                const sr = c.stageResults[j];
                console.log(`    stage ${j+1} finalStatus:`, sr.finalStatus);
                console.log(`    stage ${j+1} reason:`, sr.reason);
                console.log(`    stage ${j+1} metrics:`, JSON.stringify(sr.metrics));
                console.log(`    stage ${j+1} evidence:`, JSON.stringify(sr.evidence));
              }
            }
          }
        }
      }
    }
    
    // Print meta in detail
    console.log('\\n=== Meta detail ===');
    if (payload?.meta) {
      const m = payload.meta;
      for (const key of Object.keys(m)) {
        if (key !== 'coverage') {
          console.log(key + ':', m[key]);
        }
      }
      console.log('coverage:', JSON.stringify(m.coverage, null, 2).substring(0, 500));
    }
    
  } catch (e) {
    console.error('Error:', e instanceof Error ? e.message : e);
  }
}

main();