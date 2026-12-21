import { resolveProviders } from './api/_lib/collector.js';
import { withSourceRetry } from './api/_lib/http.js';

async function main() {
  const resolved = resolveProviders();
  const { active: providers } = resolved;
  
  if (providers.length === 0) {
    console.log('No active providers');
    return;
  }
  
  const provider = providers[0];
  console.log('Provider:', provider.id, 'status:', provider.status);
  
  // Fetch BBCA daily bars with 30s timeout
  const result = await withSourceRetry(
    () => provider.fetchDailyBars('BBCA', { timeoutMs: 30000, deadlineAt: Date.now() + 120000 }),
    { deadlineAt: Date.now() + 120000, maxAttempts: 1, baseDelayMs: 120, maxDelayMs: 400, sleep: async () => {} }
  );
  
  console.log('\n--- fetchDailyBars result ---');
  console.log('Result type:', typeof result);
  if (result) {
    console.log('Result keys:', Object.keys(result));
    if (result.bars) {
      console.log('Bars count:', result.bars.length);
      if (result.bars.length > 0) {
        console.log('First bar:', JSON.stringify(result.bars[0], null, 2));
      }
    }
    if (result.badBars !== undefined) {
      console.log('Bad bars:', result.badBars);
    }
    if (result.error) {
      console.log('Error:', result.error);
    }
  }
  
  // Now test parseOhlcvSeries
  console.log('\n--- parseOhlcvSeries test ---');
  if (result && result.bars && result.bars.length > 0) {
    try {
      const parsed = parseOhlcvSeries(result.bars);
      console.log('Parsed bars:', parsed.bars.length, 'badBars:', parsed.badBars);
      if (parsed.bars.length > 0) {
        console.log('First parsed bar:', JSON.stringify(parsed.bars[0], null, 2));
      }
    } catch (e) {
      console.log('parseOhlcvSeries ERROR:', e instanceof Error ? e.message : e);
    }
  }
}

main().catch(e => console.error('Fatal:', e));
