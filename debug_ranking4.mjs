import { collectRanking } from './api/_lib/collector.js';

try {
  const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
  console.log('Result httpStatus:', r.httpStatus);
  console.log('Result status:', r.status);
  console.log('Result payload keys:', Object.keys(r.payload || {}));
  const meta = r.payload?.meta;
  if (meta) {
    console.log('meta data_status:', meta.data_status);
    console.log('meta data_source_status:', meta.data_source_status);
    console.log('meta provider_id:', meta.provider_id);
    console.log('meta sources_used:', meta.sources_used);
    console.log('meta active_candidates:', meta.active_candidates);
  }
  const ranking_by_period = r.payload?.ranking_by_period;
  console.log('ranking_by_period keys:', Object.keys(ranking_by_period || {}));
  const period1D = ranking_by_period?.[ '1D' ];
  console.log('1D candidates length:', period1D?.length);
  if (period1D && period1D.length > 0) {
    console.log('First candidate rank:', period1D[0].rank);
    console.log('First candidate finalStatus:', period1D[0].finalStatus);
    console.log('First candidate score:', period1D[0].score);
    console.log('First candidate stages count:', period1D[0].stages?.length);
    console.log('First stage result:', JSON.stringify(period1D[0].stages[0], null, 2).substring(0, 300));
  }
} catch (e) {
  console.error('Exception caught:', e.message);
  console.error('Stack:', e.stack?.substring(0, 500));
}