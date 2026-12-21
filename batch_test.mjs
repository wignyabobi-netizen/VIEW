import { collectRanking } from './api/_lib/collector.js';

async function main() {
  console.log('=== Batch Test: collectRanking() without symbol parameter ===');
  console.log('Starting at:', new Date().toISOString());
  
  try {
    const r = await collectRanking({ deadlineMs: 120000 });
    const payload = r.payload;
    const meta = payload.meta;
    
    console.log('\n=== META ===');
    console.log('universe_total:', meta.universe_total);
    console.log('active_candidates:', meta.active_candidates);
    console.log('sources_used:', meta.sources_used);
    console.log('provider_id:', meta.provider_id);
    console.log('elapsed_ms:', r.elapsed_ms || 'N/A');
    
    const scr = payload?.meta?.screening;
    if (scr) {
      console.log('\n=== SCREENING STATS ===');
      for (const p of ['1D', '1W', '1M', '1Y']) {
        const per = scr.periods[p];
        if (per) {
          console.log(p + ': evaluated=' + per.evaluated + ' lolos=' + per.lolos + ' ditolak=' + per.ditolak + ' data_tidak_cukup=' + (per.data_tidak_cukup||0) + ' menunggu_konfirmasi=' + (per.menunggu_konfirmasi||0) + ' below_threshold=' + (per.below_threshold||0));
          if (per.top_rejection_reasons && per.top_rejection_reasons.length > 0) {
            console.log('  top rejection reasons:');
            per.top_rejection_reasons.forEach((tr, i) => {
              console.log('    ' + i + ': ' + tr.reason + ' (count: ' + tr.count + ')');
            });
          }
          if (per.stages && per.stages.length > 0) {
            console.log('  stages pass/fail/ins:');
            per.stages.forEach((s, i) => {
              console.log('    ' + i + ': ' + s.stage_name + ' -> pass=' + s.pass + ' fail=' + s.fail + ' ins=' + s.insufficient_data);
            });
          }
        }
      }
    }
    
    const rb = payload?.ranking_by_period;
    if (rb) {
      console.log('\n=== RANKING_BY_PERIOD ===');
      for (const p of ['1D', '1W', '1M', '1Y']) {
        const arr = rb[p];
        console.log(p + ': ' + arr.length + ' candidates');
        if (arr.length > 0) {
          console.log('  first 3:');
          arr.slice(0, 3).forEach((c, i) => {
            console.log('    ' + (i+1) + '. rank=' + c.rank + ' score=' + c.score + ' symbol=' + c.symbol + ' status=' + c.candidate_status);
          });
          if (arr.length > 3) {
            console.log('    ... and ' + (arr.length - 3) + ' more');
          }
        }
      }
    }
    
    console.log('\n=== BATCH TEST COMPLETE ===');
    console.log('Ending at:', new Date().toISOString());
    
  } catch (e) {
    console.error('Fatal Error:', e instanceof Error ? e.message : e);
    console.log('Ending at:', new Date().toISOString());
  }
}

main();