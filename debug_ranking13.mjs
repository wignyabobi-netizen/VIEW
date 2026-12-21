import { collectRanking } from './api/_lib/collector.js';

async function main() {
  try {
    const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
    console.log('httpStatus:', r.httpStatus);
    console.log('payload.meta.provider_id:', r.payload?.meta?.provider_id);
    console.log('payload.meta.data_status:', r.payload?.meta?.data_status);
    console.log('payload.meta.data_source_status:', r.payload?.meta?.data_source_status);
    console.log('payload.meta.sources_used:', r.payload?.meta?.sources_used);
    console.log('payload.meta.active_candidates:', r.payload?.meta?.active_candidates);
    
    // Check if there's any error info
    if (r.payload?.meta?.sources_used && r.payload.meta.sources_used.length > 0) {
      console.log('Sources used:', r.payload.meta.sources_used);
    }
    if (r.payload?.meta?.provider_status) {
      console.log('Provider status:', r.payload.meta.provider_status);
    }
    
    const ranking_by_period = r.payload?.ranking_by_period;
    console.log('ranking_by_period keys:', Object.keys(ranking_by_period || {}));
    for (const period of ['1D', '1W', '1M', '1Y']) {
      console.log(period + ':', ranking_by_period?.[period]?.length || 0, 'candidates');
    }
  } catch (e) {
    console.error('Exception caught:', e.message);
    console.error('Stack:', e.stack?.substring(0, 500));
  }
}
main();