import { collectRanking } from './api/_lib/collector.js';

async function main() {
  try {
    const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
    const payload = r.payload;
    
    // Get the raw screening data and stringify it to see full structure
    console.log('=== Raw screening data ===');
    const scr = payload?.screening;
    if (scr) {
      // Stringify with limited depth to see structure
      console.log(JSON.stringify(scr, null, 2).substring(0, 3000));
    }
    
    // Also check if there are any candidates anywhere
    console.log('\\n=== All ranking_by_period lengths ===');
    if (payload?.ranking_by_period) {
      for (const p of ['1D', '1W', '1M', '1Y']) {
        console.log(p + ':', payload.ranking_by_period[p]?.length || 0);
      }
    }
    
    // Check the meta for any candidate-related info
    console.log('\\n=== Candidate status check ===');
    if (payload?.meta?.active_candidates !== undefined) {
      console.log('active_candidates:', payload.meta.active_candidates);
    }
    
  } catch (e) {
    console.error('Error:', e instanceof Error ? e.message : e);
  }
}

main();