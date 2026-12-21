import { collectRanking } from './api/_lib/collector.js';

async function main() {
  try {
    const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
    const payload = r.payload;
    
    // Print full payload structure - look for screening
    console.log('Has screening:', 'screening' in payload);
    console.log('ranking_by_period keys:', Object.keys(payload.ranking_by_period));
    console.log('ranking length:', payload.ranking?.length);
    console.log('meta.active_candidates:', payload.meta?.active_candidates);
    
    // Check if screening is nested somewhere
    function findScreening(obj, path = '') {
      if (!obj || typeof obj !== 'object') return;
      if (obj.periods !== undefined) {
        console.log('Found periods at:', path);
        console.log(JSON.stringify(obj, null, 2).substring(0, 2000));
      }
      for (const key of Object.keys(obj)) {
        if (typeof obj[key] === 'object') {
          findScreening(obj[key], path + '.' + key);
        }
      }
    }
    findScreening(payload, 'payload');
    
  } catch (e) {
    console.error('Error:', e instanceof Error ? e.message : e);
  }
}

main();