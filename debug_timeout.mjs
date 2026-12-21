import { getProductionProviders } from './api/_lib/providers.js';

async function main() {
  const providers = getProductionProviders();
  const provider = providers.find(p => p.id === 'aethereal_idx');
  
  console.log('Provider:', provider.label);
  console.log('Status:', provider.status);
  
  // Try with different timeout settings
  const start = Date.now();
  
  try {
    // Test 1: Original timeout
    const result1 = await provider.fetchDailyBars('BBCA', {
      timeoutMs: 6000,
      deadlineAt: Date.now() + 30000
    });
    console.log('Test 1 (6s timeout): success, bars:', result1.bars.length);
  } catch (e1) {
    console.log('Test 1 (6s timeout): error:', e1.message);
  }
  
  // Test 2: Larger timeout
  try {
    const result2 = await provider.fetchDailyBars('BBCA', {
      timeoutMs: 30000,
      deadlineAt: Date.now() + 60000
    });
    console.log('Test 2 (30s timeout): success, bars:', result2.bars.length);
  } catch (e2) {
    console.log('Test 2 (30s timeout): error:', e2.message);
  }
  
  // Test 3: Even larger
  try {
    const result3 = await provider.fetchDailyBars('BBCA', {
      timeoutMs: 60000,
      deadlineAt: Date.now() + 120000
    });
    console.log('Test 3 (60s timeout): success, bars:', result3.bars.length);
  } catch (e3) {
    console.log('Test 3 (60s timeout): error:', e3.message);
  }
}

main();