import fetch from 'node-fetch';
(async () => {
  try {
    const res = await fetch('https://dataset.aethereal.top/files/idx-stock-prices.csv', { timeout: 10000 });
    const text = await res.text();
    const rows = text.trim().split('\n').slice(1);
    console.log('Total rows:', rows.length);
    const cols = rows[0].split(',');
    console.log('Header columns:', cols.length, cols.slice(0, 10));
    
    // Count symbols
    const symbols = new Set();
    for (const row of rows) {
      const c = row.split(',');
      if (c.length >= 2) {
        symbols.add(c[1].trim().toUpperCase());
      }
    }
    console.log('Unique symbols:', symbols.size);
    
    // Check for BBCA
    console.log('Has BBCA:', symbols.has('BBCA'));
    
    // Print first 10 symbols
    const sorted = [...symbols].sort();
    console.log('First 10 symbols:', sorted.slice(0, 10));
    console.log('Last 10 symbols:', sorted.slice(-10));
  } catch (e) {
    console.error('Error:', e.message);
  }
})();