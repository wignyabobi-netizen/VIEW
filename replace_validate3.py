import re

path = r'C:\Users\Wigny\.opencode\VIEW\api\_lib\screening.ts'
with open(path, 'r', encoding='utf8') as f:
    content = f.read()

# Find and replace the validateIndexSeries function's validity check loop
# We want to remove the validCount < minValidBars check and just proceed with valid bars

# First, let me find the exact section to replace
# The key part is the loop that checks validity and the validCount check after it

# Let me just replace the entire function with a version that doesn't require validCount >= minValidBars

old_pattern = r'''  // Count valid bars; skip invalid ones (salvage data, don't reject)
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
      bar.high >= Math\.max\(bar\.open, bar\.close\) &&
      bar\.low <= Math\.min\(bar\.open, bar\.close\)\;
    if (valid) {
      validCount++;
      prevTs = bar.timestamp;
    } else if (firstInvalidTimestamp === null) {
      firstInvalidTimestamp = bar.timestamp;
    }
    // Lewati bar invalid, lanjut ke bar berikutnya
  }

  // Jika tidak ada cukup bar valid, gagal
  const minValidBars = Math\.max\(SMA_SHORT, days + 1\)\;
  if \(validCount < minValidBars\) \{
    return \{
      status: 'INSUFFICIENT_DATA',
      reason: `Bar IHSG tidak valid terlalu banyak \(${validCount}\/${minValidBars} valid\), tidak cukup untuk relative strength`,
      metrics: { indexBars: indexBars\.length, validBars: validCount, minValidBars, firstInvalidTimestamp },
    \};
  \}'''

# Just remove the validCount check entirely - keep the original first check (indexBars.length) and just proceed with valid bars
new_code = '''  // Count valid bars; skip invalid ones (salvage data, don't reject)
  // Only check total bar count at the top; proceed with valid bars only
  let validIndexBars: OhlcvBar[] = [];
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
      bar.high >= Math\.max\(bar\.open, bar\.close\) &&
      bar\.low <= Math\.min\(bar\.open, bar\.close\)\;
    if (valid) {
      validIndexBars.push(bar);
      prevTs = bar.timestamp;
    }
    // Lewati bar invalid, lanjut ke bar berikutnya
  }

  // Use total bar count check from original code (already done before this function is called)
  // Proceed with valid bars only - if none are valid, the later checks will handle it'''

# Try regex replacement
new_content = re.sub(old_pattern, new_code, content, flags=re.MULTILINE | re.DOTALL)

if new_content == content:
    print('Pattern did not match - trying simpler approach')
    # Just remove the specific lines that check validCount
    # Find and remove the minValidBars check
    import linecache
    lines = content.split('\n')
    new_lines = []
    skip_next = 0
    for i, line in enumerate(lines):
        if skip_next > 0:
            skip_next -= 1
            continue
        if 'const minValidBars = Math.max(SMA_SHORT, days + 1);' in line:
            # Skip this line and the 'if (validCount < minValidBars)' line after it
            new_lines.append(line)  # keep the minValidBars line definition but...
            # Look for the if line after it
            # Actually, let me just check if the next line has the if condition
            # Let me take a different approach
            new_lines.append(line)
            # Check if next line has the if
            if i + 1 < len(lines) and 'validCount < minValidBars' in lines[i+1]:
                skip_next = 1  # skip the next line
                new_lines.append('  // Valid count check removed - proceed with valid bars only')
            else:
                new_lines.append('  // Valid count check removed - proceed with valid bars only')
        elif 'validCount < minValidBars' in line:
            # This line was already skipped
            new_lines.append('  // Valid count check removed - proceed with valid bars only')
        else:
            new_lines.append(line)
    
    content = '\n'.join(new_lines)
    
with open(path, 'w', encoding='utf8') as f:
    f.write(content)
print('Attempted simpler replacement')