import { resolveProviders } from './api/_lib/providers.js';
const resolved = resolveProviders();
console.log('audit entries:');
resolved.audit.forEach((a, i) => {
  console.log(i + ':', a.id, '-', a.status, ':', a.reason?.substring(0, 80));
});