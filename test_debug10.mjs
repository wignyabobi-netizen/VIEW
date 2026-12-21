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
        if (per.top_rejection_reasons && per.top_rejection_reasons.length > 0) {
          console.log('  top_rejection_reasons:', per.top_rejection_reasons.slice(0, 3));
        }
        if (per.stages && per.stages.length > 0) {
          console.log('  stages:', per.stages.map(s => s.stage_name + ':' + s.status).join(', '));
        }
      }
    }
    
    // Check the meta for any candidate-related info
    console.log('\n=== Meta ===');
    if (payload?.meta) {
      const m = payload.meta;
      console.log('active_candidates:', m.active_candidates);
      console.log('sources_used:', m.sources_used);
    }
    
    // Check individual period details
    console.log('\n=== Period details ===');
    if (payload?.ranking_by_period) {
      for (const p of ['1D', '1W', '1M', '1Y']) {
        console.log(p + ': length=' + (payload.ranking_by_period[p]?.length || 0));
      }
    }
    
  } catch (e) {
    console.error('Error:', e instanceof Error ? e.message : e);
  }
}

main();