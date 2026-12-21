import fs from 'fs';

const csv = fs.readFileSync('C:/Users/Wigny/.opencode/VIEW/data/bbca.csv', 'utf8');
const rows = csv.trim().split('\n');
const bars = [];
for (const row of rows) {
  const cols = row.split(',');
  if (cols.length >= 6) {
    const ts = parseInt(cols[0]);
    const o = parseFloat(cols[1]);
    const h = parseFloat(cols[2]);
    const l = parseFloat(cols[3]);
    const c = parseFloat(cols[4]);
    const v = parseInt(cols[5]);
    bars.push({ timestamp: ts, open: o, high: h, low: l, close: c, volume: v });
  }
}

console.log('Total bars:', bars.length);
console.log('First bar timestamp:', new Date(bars[0].timestamp).toISOString());
console.log('Last bar timestamp:', new Date(bars[bars.length-1].timestamp).toISOString());
console.log('Current time:', new Date().toISOString());

// Check the last few bar timestamps
console.log('Last 5 bar timestamps:');
for (let i = Math.max(0, bars.length - 5); i < bars.length; i++) {
  console.log(`  Bar ${i}:`, new Date(bars[i].timestamp).toISOString());
}