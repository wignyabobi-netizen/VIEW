import { collectRanking } from './api/_lib/collector.js';

async function main() {
  try {
    const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
    const payload = r.payload;
    
    // Check the screening summary
    console.log('=== Screening summary ===');
    const scr = payload?.screening;
    if (scr) {
      for (const p of ['1D', '1W', '1M', '1Y']) {
        const per = scr.periods[p];
        console.log(p + ': evaluated=' + per.evaluated + ' lolos=' + per.lolos + ' ditolak=' + per.ditolak);
        console.log('  top_rejection_reasons:', per.top_rejection_reasons);
        console.log('  stages count:', per.stages ? per.stages.length : 0);
        if (per.stages && per.stages.length > 0) {
          // Print first few stages
          for (let i = 0; i < Math.min(per.stages.length, 3); i++) {
            const s = per.stages[i];
            console.log('  stage ' + (i+1) + ':', s.finalStatus, s.reason ? ' reason=' + s.reason : '');
          }
        }
      }
    }
    
    // Check if there's any candidate detail
    console.log('\\n=== Check candidate_status in ranking_by_period ===');
    if (payload?.ranking_by_period) {
      for (const p of ['1D', '1W', '1M', '1Y']) {
        const arr = payload.ranking_by_period[p];
        if (arr?.length > 0) {
          for (const c of arr) {
            console.log(p + ' candidate:', c.symbol, 'status:', c.candidate_status, 'finalStatus:', c.stageResults?.[8]?.finalStatus);
          }
        }
      }
    }
    
    // Print the full staging result for 1D
    console.log('\\n=== Detailed stage info for 1D ===');
    if (payload?.ranking_by_period?.[ '1D' ]?.length > 0) {
      const first = payload.ranking_by_period['1D'][0];
      if (first?.stageResults) {
        for (let i = 0; i < first.stageResults.length; i++) {
          const sr = first.stageResults[i];
          console.log('Stage ' + (i+1) + ':', sr.finalStatus, '| reason:', sr.reason ? sr.reason.substring(0, 80) : 'N/A', '| metrics:', sr.metrics ? Object.keys(sr.metrics).join(',') : 'N/A');
        }
      }
    }
    
  } catch (e) {
    console.error('Error:', e instanceof Error ? e.message : e);
  }
}

main();