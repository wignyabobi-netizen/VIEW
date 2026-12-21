import { resolveProviders } from './api/_lib/providers.js';
const resolved = resolveProviders(undefined);
console.log('active:', resolved.active.length);
console.log('audit:', resolved.audit.length);
console.log('active[0]:', JSON.stringify(resolved.active[0], null, 2));