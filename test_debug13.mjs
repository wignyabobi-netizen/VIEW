import { collectRanking } from './api/_lib/collector.js';

async function main() {
  try {
    const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
    const payload = r.payload;
    
    // Print screening summary periods
    const scr = payload?.screening;
    if (scr) {
      for (const p of ['1D', '1W', '1M', '1Y']) {
        const per = scr.periods[p];
        console.log(p + ': evaluated=' + per.evaluated + ' lolos=' + per.lolos + ' ditolak=' + per.ditolak);
        if (per.top_rejection_reasons && per.top_rejection_reasons.length > 0) {
          console.log('  top_rejection:', per.top_rejection_reasons[0].reason);
        }
        if (per.stages && per.stages.length > 0) {
          console.log('  stages:', per.stages.map(s => s.stage_name + ':' + s.status).join(', '));
        }
      }
    }
    
    // Check meta
    if (payload?.meta) {
      console.log('active_candidates:', payload.meta.active_candidates);
    }
    
  } catch (e) {
    console.error('Error:', e instanceof Error ? e.message : e);
  }
}
main();
