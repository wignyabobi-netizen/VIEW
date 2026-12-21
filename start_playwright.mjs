import { execSync } from 'child_process';
try {
  const result = execSync('npx -y @playwright/mcp@latest --port 3002 --allowed-origins "https://saham-view-phf6.vercel.app"', { cwd: 'C:\\Users\\Wigny\\.opencode\\VIEW', timeout: 60000, stdio: 'pipe' });
  console.log('stdout:', result.stdout.toString());
  console.log('stderr:', result.stderr.toString());
} catch(e) {
  console.log('Error:', e.message);
  if (e.stdout) console.log('stdout:', e.stdout.toString());
  if (e.stderr) console.log('stderr:', e.stderr.toString());
}