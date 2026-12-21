import { getProductionProviders } from './api/_lib/providers.js';

async function main() {
  const providers = getProductionProviders();
  const provider = providers[0];
  
  console.log('Provider:', provider.id, provider.label, 'status:', provider.status);
  
  // Test fetchUniverse through provider directly with large timeout
  console.log('\n--- Testing provider.fetchUniverse directly ---');
  try {
    const result = await provider.fetchUniverse({ timeoutMs: 30000, deadlineAt: Date.now() + 60000 });
    console.log('Universe result, entries:', result.entries.length);
    console.log('First entry symbol:', result.entries[0]?.symbol);
  } catch (e) {
    console.log('Universe provider error:', e.message);
  }
  
  // Test fetchIndexBars through provider directly
  console.log('\n--- Testing provider.fetchIndexBars directly ---');
  try {
    const result = await provider.fetchIndexBars({ timeoutMs: 30000, deadlineAt: Date.now() + 60000 });
    console.log('Index bars result, length:', result.length);
    console.log('First bar:', result.length > 0 ? JSON.stringify(result[0]) : 'none');
  } catch (e) {
    console.log('Index bars provider error:', e.message);
  }
  
  // Test fetchDailyBars through provider directly
  console.log('\n--- Testing provider.fetchDailyBars directly ---');
  try {
    const result = await provider.fetchDailyBars('BBCA', { timeoutMs: 30000, deadlineAt: Date.now() + 60000 });
    console.log('Daily bars result, length:', result.bars.length);
    console.log('First bar:', JSON.stringify(result.bars[0]));
  } catch (e) {
    console.log('Daily bars provider error:', e.message);
  }
}
main();