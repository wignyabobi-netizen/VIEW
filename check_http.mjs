import * as http from 'http';

async function main() {
  try {
    const data = await new Promise((resolve, reject) => {
      http.get('https://dataset.aethereal.top/files/idx-stock-prices.csv', (res) => {
        let body = '';
        res.on('data', (chunk) => body += chunk);
        res.on('end', () => resolve(body));
      }).on('error', reject);
    });
    console.log('Status: 200');
    console.log('Length:', data.length);
    console.log('First 300 chars:', data.substring(0, 300));
  } catch (e) {
    console.error('Error:', e instanceof Error ? e.message : e);
  }
}

main();