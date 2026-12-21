import re

path = r'C:\Users\Wigny\.opencode\VIEW\api\_lib\screening.ts'
with open(path, 'r', encoding='utf8') as f:
    content = f.read()

# Find and replace the validity check loop in validateIndexSeries
# We want to replace the loop that returns FAIL on first invalid bar
# with one that counts valid bars and only fails if not enough

# Pattern: find the for loop + invalid check + return FAIL
old_pattern = r'''  let prevTs = -Infinity;
  for \(const bar of indexBars\) \{
    const valid =
      Number\.isFinite\(bar\.timestamp\) &&
      bar\.timestamp > prevTs &&
      Number\.isFinite\(bar\.open\) &&
      Number\.isFinite\(bar\.high\) &&
      Number\.isFinite\(bar\.low\) &&
      Number\.isFinite\(bar\.close\) &&
      Number\.isFinite\(bar\.volume\) &&
      bar\.open > 0 &&
      bar\.high > 0 &&
      bar\.low > 0 &&
      bar\.close > 0 &&
      bar\.volume >= 0 &&
      bar\.high >= bar\.low &&
      bar\.high >= Math\.max\(bar\.open, bar\.close\) &&
      bar\.low <= Math\.min\(bar\.open, bar\.close\)\;
    if \(!valid\) \{
      return \{
        status: 'FAIL',
        reason: 'Bar IHSG tidak valid \(urutan/candle/nilai\)',
        metrics: { indexBars: indexBars\.length, invalidTimestamp: bar\.timestamp },
      \};
    \}
    prevTs = bar\.timestamp;
  \}'''

new_code = '''  // Count valid bars; skip invalid ones (salvage data, don't reject)
  let validCount = 0;
  let firstInvalidTimestamp: number | null = null;
  let prevTs = -Infinity;
  for (const bar of indexBars) {
    const valid =
      Number.isFinite(bar.timestamp) &&
      bar.timestamp > prevTs &&
      Number.isFinite(bar.open) &&
      Number.isFinite(bar.high) &&
      Number.isFinite(bar.low) &&
      Number.isFinite(bar.close) &&
      Number.isFinite(bar.volume) &&
      bar.open > 0 &&
      bar.high > 0 &&
      bar.low > 0 &&
      bar.close > 0 &&
      bar.volume >= 0 &&
      bar.high >= bar.low &&
      bar.high >= Math.max(bar.open, bar.close) &&
      bar.low <= Math.min(bar.open, bar.close);
    if (valid) {
      validCount++;
      prevTs = bar.timestamp;
    } else if (firstInvalidTimestamp === null) {
      firstInvalidTimestamp = bar.timestamp;
    }
    // Lewati bar invalid, lanjut ke bar berikutnya
  }

  // Jika tidak ada cukup bar valid, gagal dengan INSUFFICIENT_DATA
  const minValidBars = Math.max(SMA_SHORT, days + 1);
  if (validCount < minValidBars) {
    return {
      status: 'INSUFFICIENT_DATA',
      reason: `Bar IHSG tidak valid terlalu banyak (${validCount}/${minValidBars} valid), tidak cukup untuk relative strength`,
      metrics: { indexBars: indexBars.length, validBars: validCount, minValidBars, firstInvalidTimestamp },
    };
  }

  // Filter hanya bar-bar yang valid untuk perhitungan selanjutnya
  let validIndexBars: OhlcvBar[] = [];
  prevTs = -Infinity;
  for (const bar of indexBars) {
    const valid =
      Number.isFinite(bar.timestamp) &&
      bar.timestamp > prevTs &&
      Number.isFinite(bar.open) &&
      Number.isFinite(bar.high) &&
      Number.isFinite(bar.low) &&
      Number.isFinite(bar.close) &&
      Number.isFinite(bar.volume) &&
      bar.open > 0 &&
      bar.high > 0 &&
      bar.low > 0 &&
      bar.close > 0 &&
      bar.volume >= 0 &&
      bar.high >= bar.low &&
      bar.high >= Math.max(bar.open, bar.close) &&
      bar.low <= Math.min(bar.open, bar.close);
    if (valid) {
      validIndexBars.push(bar);
      prevTs = bar.timestamp;
    }
  }'''

# Try regex replacement
new_content = re.sub(old_pattern, new_code, content, flags=re.MULTILINE | re.DOTALL)

if new_content == content:
    print('Regex pattern did not match - trying alternative')
    # Try simpler: just replace the specific return FAIL line and surrounding
    # Let's find the exact line numbers and do text manipulation
    import linecache
    lines = content.split('\n')
    for i, line in enumerate(lines):
        if 'return {' in line and 'Bar IHSG tidak valid' in line:
            print(f'Line {i+1}: {line[:100]}')
            # Print surrounding lines
            for j in range(max(0,i-2), min(len(lines), i+6)):
                print(f'  {j+1}: {lines[j][:100]}')
else:
    with open(path, 'w', encoding='utf8') as f:
        f.write(new_content)
    print('Replacement successful')