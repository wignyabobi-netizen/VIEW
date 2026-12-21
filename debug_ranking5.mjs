import { collectRanking } from './api/_lib/collector.js';

const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 60000 });
console.log('httpStatus:', r.httpStatus);
console.log('active_candidates:', r.payload?.meta?.active_candidates);
const period1D = r.payload?.ranking_by_period?.[ '1D' ];
console.log('1D candidates:', period1D?.length);
if (period1D && period1D.length > 0) {
  console.log('First rank:', period1D[0].rank);
  console.log('First score:', period1D[0].score);
  console.log('First finalStatus:', period1D[0].finalStatus);
  console.log('First stage results count:', period1D[0].stages?.length);
  // Print stage summaries
  period1D[0].stages.forEach(s => {
    console.log(`  Stage ${s.stage_id} (${s.stage_name}): ${s.status}`);
  });
}