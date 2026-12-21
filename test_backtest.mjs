import { collectRanking } from './api/_lib/collector.js';

async function main() {
  try {
    const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
    const payload = r.payload;
    
    const scr = payload?.meta?.screening;
    if (scr) {
      for (const p of ['1D', '1W', '1M', '1Y']) {
        const per = scr.periods[p];
        if (per) {
          console.log(p + ': evaluated=' + per.evaluated + ' lolos=' + per.lolos + ' ditolak=' + per.ditolak);
          console.log('  top_rejection:', per.top_rejection_reasons?.[0]?.reason);
          // Check if we can get backtest info from the stages
          if (per.stages && per.stages.length > 0) {
            per.stages.forEach((s, i) => {
              console.log('  stage[' + i + ']:', s.stage_name, 'status:', s.status);
            });
          }
        }
      }
    }
    
  } catch (e) {
    console.error('Error:', e instanceof Error ? e.message : e);
  }
}
main();
