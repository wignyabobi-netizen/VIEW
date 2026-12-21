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
    
    // Check ranking_by_period
    const rbp = r.payload?.ranking_by_period;
    console.log('ranking_by_period keys:', rbp ? Object.keys(rbp) : 'null');
    if (rbp) {
      for (const p of ['1D', '1W', '1M', '1Y']) {
        console.log('  ' + p + ':', rbp[p]?.length || 0, 'candidates');
      }
    }
  } catch (e) {
    console.error('Exception:', e.message);
    console.error('Stack:', e.stack?.substring(0, 500));
  }
}
main();