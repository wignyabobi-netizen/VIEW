import { collectRanking } from './api/_lib/collector.js';

const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 60000 });
console.log('httpStatus:', r.httpStatus);
console.log('meta data_status:', r.payload?.meta?.data_status);
console.log('meta data_source_status:', r.payload?.meta?.data_source_status);
console.log('meta provider_id:', r.payload?.meta?.provider_id);
console.log('meta sources_used:', r.payload?.meta?.sources_used);
console.log('meta active_candidates:', r.payload?.meta?.active_candidates);
const period1D = r.payload?.ranking_by_period?.[ '1D' ];
console.log('1D candidates:', period1D?.length);