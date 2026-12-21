const { execSync } = require('child_process');
try {
  execSync('npx tsc --noEmit', { cwd: 'C:\\Users\\Wigny\\.opencode\\VIEW', stdio: 'pipe' });
  console.log('TypeScript compilation successful');
} catch (e) {
  console.log(e.stdout.toString());
  console.log(e.stderr.toString());
}