import { collectRanking } from './api/_lib/collector.js';

async function main() {
  try {
    const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
    const payload = r.payload;
    console.log('Payload received, keys:', Object.keys(payload || {}));
    console.log('ranking_by_period keys:', Object.keys(payload?.ranking_by_period || {}));
    console.log('ranking length:', payload?.ranking?.length);
    console.log('meta.active_candidates:', payload?.meta?.active_candidates);
    
    // Print screening summary periods
    const scr = payload?.screening;
    console.log('Has screening:', !!scr);
    if (scr) {
      console.log('screening periods keys:', Object.keys(scr.periods));
      for (const p of ['1D', '1W', '1M', '1Y']) {
        const per = scr.periods[p];
        if (per) {
          console.log(p + ': evaluated=' + per.evaluated + ' lolos=' + per.lolos + ' ditolak=' + per.ditolak);
          if (per.top_rejection_reasons && per.top_rejection_reasons.length > 0) {
            console.log('  top_rejection:', per.top_rejection_reasons[0].reason);
          }
          if (per.stages && per.stages.length > 0) {
            console.log('  stages:', per.stages.map(s => s.stage_name + ':' + s.status).join(', '));
          }
        } else {
          console.log(p + ': period not found');
        }
      }
    }
    
  } catch (e) {
    console.error('Error:', e instanceof Error ? e.message : e);
    console.error('Stack:', e instanceof Error ? e.stack : 'N/A');
  }
}
main();
