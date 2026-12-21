import { collectRanking } from './api/_lib/collector.js';

async function main() {
  try {
    const r = await collectRanking({ symbol: 'BBCA', deadlineMs: 120000 });
    const payload = r.payload;
    
    // Print full payload structure
    console.log('=== Full payload ===');
    console.log(JSON.stringify(payload, null, 2).substring(0, 5000));
    
  } catch (e) {
    console.error('Error:', e instanceof Error ? e.message : e);
  }
}

main();