import { getProductionProviders } from './api/_lib/providers.js';
import { parseUniverseEntries } from './api/_lib/sources.js';

async function main() {
  const providers = getProductionProviders();
  const provider = providers[0];
  
  console.log('Provider:', provider.id);
  
  // Test fetchUniverse through provider
  console.log('\n--- Testing provider.fetchUniverse ---');
  try {
    const raw = await provider.fetchUniverse({ timeoutMs: 30000, deadlineAt: Date.now() + 60000 });
    console.log('Raw type:', typeof raw, Array.isArray(raw) ? '(array)' : raw ? '(object)' : 'null/undefined');
    console.log('Raw length:', Array.isArray(raw) ? raw.length : 'N/A');
    console.log('Raw first 3 entries:', raw?.slice(0, 3) || []);
    
    // Now parse
    console.log('\n--- Parsing with parseUniverseEntries ---');
    const parsed = parseUniverseEntries(raw);
    console.log('Parsed entries:', parsed.entries.length);
    console.log('Parsed rejected:', parsed.rejected.length);
    if (parsed.entries.length > 0) {
      console.log('First 3 parsed symbols:', parsed.entries.slice(0, 3).map(e => e.symbol));
    }
  } catch (e) {
    console.log('Error:', e.message);
    console.log('Stack:', e.stack?.substring(0, 300));
  }
}
main();