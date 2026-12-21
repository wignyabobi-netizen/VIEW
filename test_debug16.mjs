import { collectRanking } from './api/_lib/collector.js';

async function main() {
  try {
    const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
    const payload = r.payload;
    
    const scr = payload?.meta?.screening;
    if (scr) {
      console.log('=== Screening Summary ===');
      for (const p of ['1D', '1W', '1M', '1Y']) {
        const per = scr.periods[p];
        if (per) {
          console.log(p + ':');
          console.log('  evaluated=' + per.evaluated + ' lolos=' + per.lolos + ' ditolak=' + per.ditolak);
          console.log('  data_tidak_cukup=' + (per.data_tidak_cukup || 0) + ' menunggu_konfirmasi=' + (per.menunggu_konfirmasi || 0) + ' below_threshold=' + (per.below_threshold || 0));
          if (per.top_rejection_reasons && per.top_rejection_reasons.length > 0) {
            console.log('  top_rejection_reasons:');
            per.top_rejection_reasons.forEach((tr, i) => {
              console.log('    ' + i + ': ' + tr.reason + ' (count: ' + tr.count + ')');
            });
          }
          if (per.stages && per.stages.length > 0) {
            console.log('  stages:');
            per.stages.forEach((s, i) => {
              console.log('    ' + i + ': ' + s.stage_name + ' -> status=' + s.status + ' (pass=' + s.pass + ', fail=' + s.fail + ', ins=' + s.insufficient_data + ')');
            });
          }
        }
      }
    }
    
    // Check ranking
    console.log('\\n=== Ranking ===');
    console.log('ranking_by_period:', JSON.stringify(payload?.ranking_by_period));
    console.log('ranking length:', payload?.ranking?.length);
    console.log('active_candidates:', payload?.meta?.active_candidates);
    
    // Check meta
    console.log('\\n=== Meta ===');
    if (payload?.meta) {
      const m = payload.meta;
      for (const key of Object.keys(m)) {
        if (key !== 'providers' && key !== 'sources_used') {
          console.log(key + ':', m[key]);
        }
      }
    }
    
  } catch (e) {
    console.error('Error:', e instanceof Error ? e.message : e);
  }
}
main();
