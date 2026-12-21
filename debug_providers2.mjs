import { resolveProviders, getProductionProviders, getProviderAudit } from './api/_lib/providers.js';

console.log('getProductionProviders():', getProductionProviders().length, 'providers');
console.log('getProviderAudit():', getProviderAudit().length, 'entries');

const resolved = resolveProviders(undefined);
console.log('resolveProviders(undefined):');
console.log('  active:', resolved.active.length);
resolved.active.forEach(function(p, i) {
  console.log('  active[' + i + ']:', p.id, '- status:', p.status);
});
console.log('  audit:', resolved.audit.length);
resolved.audit.forEach(function(a, i) {
  console.log('  audit[' + i + ']:', a.id, '- status:', a.status);
});