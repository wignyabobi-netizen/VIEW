import { collectRanking } from './api/_lib/collector.js';
const r = await collectRanking({ symbol: 'BBCA' });
console.log('httpStatus:', r.httpStatus);
console.log('status:', r.status);
console.log('payload keys:', Object.keys(r.payload || {}));
const meta = r.payload?.meta;
if (meta) {
  console.log('meta data_status:', meta.data_status);
  console.log('meta data_source_status:', meta.data_source_status);
  console.log('meta active_candidates:', meta.active_candidates);
  console.log('meta provider_id:', meta.provider_id);
  console.log('meta sources_used:', meta.sources_used);
}
const ranking_by_period = r.payload?.ranking_by_period;
console.log('ranking_by_period keys:', Object.keys(ranking_by_period || {}));
const period1D = ranking_by_period?.[ '1D' ];
console.log('1D candidates length:', period1D?.length);
if (period1D && period1D.length > 0) {
  console.log('First candidate:', JSON.stringify(period1D[0], null, 2).substring(0, 500));
}