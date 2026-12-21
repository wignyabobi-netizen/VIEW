import { createHash } from 'crypto';

const PASSWORD_HASH = '6eea8e6ad7a2de2345ebad49041c26be89dd1bebe69f90f355ad1cde7712242c';

function verifyPassword(password) {
  const providedHash = createHash('sha256').update(password).digest('hex');
  return providedHash === PASSWORD_HASH;
}

console.log('Password hash:', PASSWORD_HASH);
console.log('Verify "duapuluhsatu":', verifyPassword('duapuluhsatu'));
console.log('Verify "wrong":', verifyPassword('wrong'));