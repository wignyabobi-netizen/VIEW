import { collectRanking } from './api/_lib/collector.js';
const r = await collectRanking({ symbol: 'BBCA' });
console.log('HTTP Status:', r.httpStatus);
console.log('Periods:', Object.keys(r.payload.ranking_by_period));
const period1D = r.payload.ranking_by_period['1D'];
console.log('1D candidates:', period1D.length);
if (period1D.length > 0) {
  console.log('First candidate rank:', period1D[0].rank);
  console.log('First candidate score:', period1D[0].score);
  console.log('First candidate finalStatus:', period1D[0].finalStatus);
  console.log('Stage results count:', period1D[0].stages.length);
  console.log('First stage:', JSON.stringify(period1D[0].stages[0], null, 2).substring(0, 200));
}