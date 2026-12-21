import { collectRanking } from './api/_lib/collector.js';

async function main() {
  try {
    const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
    const payload = r.payload;
    
    // Check the screening summary which has the evaluation counts
    console.log('=== Screening summary ===');
    const scr = payload?.screening;
    if (scr) {
      for (const p of ['1D', '1W', '1M', '1Y']) {
        const per = scr.periods[p];
        console.log(p + ': evaluated=' + per.evaluated + ' lolos=' + per.lolos + ' ditolak=' + per.ditolak);
        // Print top rejection reasons if available
        if (per.top_rejection_reasons && per.top_rejection_reasons.length > 0) {
          console.log('  top_rejection_reasons:', per.top_rejection_reasons.slice(0, 3));
        }
        // Print stages count
        console.log('  stages count:', per.stages ? per.stages.length : 0);
      }
    }
    
    // Also check the meta
    console.log('\\n=== Meta ===');
    if (payload?.meta) {
      const m = payload.meta;
      console.log('active_candidates:', m.active_candidates);
      console.log('sources_used:', m.sources_used);
    }
    
  } catch (e) {
    console.error('Error:', e instanceof Error ? e.message : e);
  }
}

main();