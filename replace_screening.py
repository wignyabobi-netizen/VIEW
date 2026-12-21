import re

path = r'C:\Users\Wigny\.opencode\VIEW\api\_lib\screening.ts'
with open(path, 'r', encoding='utf8') as f:
    content = f.read()

# Use regex to find and replace the stage 2 section
# Match from "// ===== Tahap 2" to the closing "  }" 
pattern = r'// ===== Tahap 2: Kualitas Data dan Validasi Time-Series =====.*?^  }\s*$'

replacement = """  // ===== Tahap 2: Kualitas Data dan Validasi Time-Series =====
  {
    const badBars = input.badBars ?? 0;
    const minBars = PERIOD_MIN_BARS[period];
    // Prinsip: selesaikan asalkan ada cukup bar valid untuk horizon.
    // badBars adalah jumlah bar yang parseOhlcvSeries tandai "rusak" (misal high<low),
    // tapi jika bars.length >= minBars kita masih punya cukup data untuk horizon.
    // Ini mengikuti prinsip "salvage data, don't reject".
    if (bars.length < minBars) {
      stages.push(
        stage(2, 'INSUFFICIENT_DATA', `Riwayat bar tidak cukup untuk horizon ${period} (${bars.length}/${minBars})`, fetchedAt, {
          metrics: { barCount: bars.length, minBars },
          failureReasons: ['Riwayat bar tidak mencukupi'],
        })
      );
    } else {
      let strictlyIncreasing = true;
      for (let i = 1; i < bars.length; i += 1) {
        if (!(bars[i].timestamp > bars[i - 1].timestamp)) {
          strictlyIncreasing = false;
          break;
        }
      }
      const ageDays = lastBarIso ? (Date.parse(fetchedAt) - Date.parse(lastBarIso)) / 86_400_000 : NaN;
      if (!strictlyIncreasing) {
        stages.push(
          stage(2, 'FAIL', 'Urutan timestamp bar tidak naik ketat', fetchedAt, {
            metrics: { barCount: bars.length, badBars, ageDays: Number.isFinite(ageDays) ? roundPct(ageDays) : null },
            failureReasons: ['Urutan timestamp bar tidak naik ketat'],
          })
        );
      } else if (!Number.isFinite(ageDays) || ageDays < -0.01) {
        stages.push(
          stage(2, 'FAIL', 'Timestamp data tidak valid', fetchedAt, {
            metrics: { barCount: bars.length, badBars, ageDays: Number.isFinite(ageDays) ? roundPct(ageDays) : null },
            failureReasons: ['Timestamp data tidak valid'],
          })
        );
      } else if (ageDays > MAX_BAR_AGE_DAYS) {
        stages.push(
          stage(2, 'FAIL', `Data pasar lebih tua dari ${MAX_BAR_AGE_DAYS} hari`, fetchedAt, {
            metrics: { barCount: bars.length, badBars, ageDays: roundPct(ageDays) },
            failureReasons: ['Data pasar lebih tua dari 10 hari'],
          })
        );
      } else {
        stages.push(
          stage(2, 'PASS', null, fetchedAt, {
            metrics: {
              barCount: bars.length,
              minBars,
              badBars,
              ageDays: roundPct(ageDays),
              lastBarTimestamp: lastBarIso,
            },
          })
        );
      }
    }
  }"""

new_content = re.sub(pattern, replacement, content, flags=re.DOTALL | re.MULTILINE)

if new_content == content:
    print('No replacement done - pattern did not match')
    # Try to find what the actual content looks like
    m = re.search(r'// ===== Tahap 2.*?^  }\s*$', content, re.DOTALL)
    if m:
        print('Pattern found, but maybe different')
        print('Actual length:', len(m.group()))
else:
    with open(path, 'w', encoding='utf8') as f:
        f.write(new_content)
    print('Replacement successful')