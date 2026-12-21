import { getProductionProviders } from './api/_lib/providers.js';

async function main() {
  const providers = getProductionProviders();
  const provider = providers.find(p => p.id === 'aethereal_idx');
  
  try {
    const result = await provider.fetchDailyBars('BBCA', {
      timeoutMs: 15000,
      deadlineAt: Date.now() + 30000
    });
    console.log('fetchDailyBars result:');
    console.log('symbol:', result.symbol);
    console.log('companyName:', result.companyName);
    console.log('bars count:', result.bars.length);
    console.log('badBars:', result.badBars);
    if (result.bars.length > 0) {
      console.log('First bar:', JSON.stringify(result.bars[0], null, 2));
      console.log('Last bar:', JSON.stringify(result.bars[result.bars.length-1], null, 2));
    }
  } catch (e) {
    console.error('fetchDailyBars error:', e.message);
    console.error('Stack:', e.stack);
  }
}

main();