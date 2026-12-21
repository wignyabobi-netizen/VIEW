import { collectRanking } from './api/_lib/collector.js';

async function main() {
  // Test 1: Default (no params) - should fetch universe
  console.log('=== Test 1: Default (no params) ===');
  try {
    const r1 = await collectRanking({ deadlineMs: 120000 });
    const p1 = r1.payload;
    const m1 = p1.meta;
    console.log('universe_total:', m1.universe_total);
    console.log('active_candidates:', m1.active_candidates);
    console.log('sources_used:', m1.sources_used);
    if (p1.ranking_by_period) {
      for (const pa of ['1D','1W','1M','1Y']) {
        const arr = p1.ranking_by_period[pa];
        console.log(pa + ': ' + arr.length + ' candidates');
      }
    }
  } catch (e) {
    console.error('Error Test 1:', e instanceof Error ? e.message : e);
  }

  // Test 2: With limit
  console.log('\n=== Test 2: limit=10 ===');
  try {
    const r2 = await collectRanking({ limit: 10, deadlineMs: 120000 });
    const p2 = r2.payload;
    const m2 = p2.meta;
    console.log('universe_total:', m2.universe_total);
    console.log('active_candidates:', m2.active_candidates);
    if (p2.ranking_by_period) {
      for (const pa of ['1D','1W','1M','1Y']) {
        const arr = p2.ranking_by_period[pa];
        console.log(pa + ': ' + arr.length + ' candidates');
      }
    }
  } catch (e) {
    console.error('Error Test 2:', e instanceof Error ? e.message : e);
  }

  // Test 3: With limit=50
  console.log('\n=== Test 3: limit=50 ===');
  try {
    const r3 = await collectRanking({ limit: 50, deadlineMs: 120000 });
    const p3 = r3.payload;
    const m3 = p3.meta;
    console.log('universe_total:', m3.universe_total);
    console.log('active_candidates:', m3.active_candidates);
    if (p3.ranking_by_period) {
      for (const pa of ['1D','1W','1M','1Y']) {
        const arr = p3.ranking_by_period[pa];
        console.log(pa + ': ' + arr.length + ' candidates');
      }
    }
  } catch (e) {
    console.error('Error Test 3:', e instanceof Error ? e.message : e);
  }
}

main().catch(e => console.error('Fatal:', e));