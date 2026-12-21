import { collectRanking } from './api/_lib/collector.js';

// Try with very large deadline
const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
console.log('httpStatus:', r.httpStatus);
console.log('active_candidates:', r.payload?.meta?.active_candidates);
const period1D = r.payload?.ranking_by_period?.[ '1D' ];
console.log('1D candidates:', period1D?.length);
if (period1D && period1D.length > 0) {
  console.log('First rank:', period1D[0].rank);
  console.log('First score:', period1D[0].score);
  console.log('First finalStatus:', period1D[0].finalStatus);
  console.log('First stage results:', period1D[0].stages?.length);
}