import re

path = r'C:\Users\Wigny\.opencode\VIEW\api\_lib\screening.ts'
with open(path, 'r', encoding='utf8') as f:
    content = f.read()

# The old validateIndexSeries function - find and replace
old = '''/**
 * Audit IHSG untuk tahap 4: kelengkapan, urutan, candle valid, kesegaran,
 * konsistensi tanggal dengan saham, dan kecocokan periode return.
 */
function validateIndexSeries(
  indexBars: OhlcvBar[],
  stockBars: OhlcvBar[],
  fetchedAt: string,
  days: number
): IndexGateIssue | null {
  if (indexBars.length < Math.max(SMA_SHORT, days + 1) || stockBars.length <= days) {
    return {
      status: 'INSUFFUFFICIENT_DATA',
      reason: 'Data indeks pasar atau riwayat harga tidak cukup untuk relative strength',
      metrics: { indexBars: indexBars.length, stockBars: stockBars.length, days },
    };
  }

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
    if (!valid) {
      return {
        status: 'FAIL',
        reason: 'Bar IHSG tidak valid (urutan/candle/nilai)',
        metrics: { indexBars: indexBars.length, invalidTimestamp: bar.timestamp },
      };
    }
    prevTs = bar.timestamp;
  }

  const lastIndex = indexBars[indexBars.length - 1];
  const lastStock = stockBars[stockBars.length - 1];
  const fetchedMs = Date.parse(fetchedAt);
  const indexAgeDays = Number.isFinite(fetchedMs)
    ? (fetchedMs - lastIndex.timestamp) / 86_400_000
    : NaN;
  if (!Number.isFinite(indexAgeDays) || indexAgeDays < -1) {
    return {
      status: 'FAIL',
      reason: 'Timestamp IHSG tidak valid atau berada di masa depan',
      metrics: { lastIndexTimestamp: lastIndex.timestamp, fetchedAt },
    };
  }
  if (indexAgeDays > MAX_BAR_AGE_DAYS) {
    return {
      status: 'FAIL',
      reason: `Data passer IHSG lebih tua dari ${MAX_BAR_AGE_DAYS} hari`,
      metrics: { indexBars: indexBars.length, indexAgeDays: roundPct(indexAgeDays) },
    };
  }

  const lastIndex = indexBars[indexBars.length - 1];
  const lastStock = stockBars[stockBars.length - 1];
  const relevantIndex = indexBars.filter(
    (bar) => wibDateKey(bar.timestamp) <= wibDateKey(lastStock.timestamp)
  );
  const idxCloses = relevantIndex.map((b) => b.close);
  const idxSma20 = smaSeries(idxCloses, SMA_SHORT);
  const idxLast = idxCloses[idxCloses.length - 1];
  const idxSma = idxSma20[idxSma20.length - 1];
  const baseDate = wibDateKey(baseStock.timestamp);
  const baseIndexBar = [...relevantIndex]
    .reverse()
    .find((bar) => wibDateKey(bar.timestamp) <= baseDate);
  const idxBase = baseIndexBar?.close ?? null;
  const stockReturn =
    baseStock.close > 0 ? ((lastStock.close - baseStock.close) / baseStock.close) * 100 : NaN;
  const indexReturn =
    idxBase !== null && idxBase > 0 ? ((idxLast - idxBase) / idxBase) * 100 : NaN;
  const rs = stockReturn - indexReturn;
  const metrics = {
    periodDays: days,
    stockReturnPct: Number.isFinite(stockReturn) ? roundPct(stockReturn) : null,
    indexReturnPct: Number.isFinite(indexReturn) ? roundPct(indexReturn) : null,
    relativeStrengthPct: Number.isFinite(rs) ? roundPct(rs) : null,
    indexAboveSma20: idxSma !== null ? idxLast > idxSma : null,
    indexDate: wibDateKey(lastStock.timestamp),
    indexBaseDate: baseIndexBar ? wibDateKey(baseIndexBar.timestamp) : null,
    indexBars: relevantIndex.length,
    indexAgeDays: Number.isFinite(Date.parse(fetchedAt))
      ? roundPct((Date.parse(fetchedAt) - relevantIndex[relevantIndex.length - 1].timestamp) / 86_400_000)
      : null,
  };
  if (idxSma === null || !(idxLast > idxSma)) {
    stages.push(
      stage(4, 'FAIL', 'Kondisi pasar lemah: indeks berada di bawah SMA20', fetchedAt, {
        metrics,
        failureReasons: ['Indeks passer di bawah SMA20'],
      })
    );
  } else if (!(rs > 0)) {
    stages.push(
      stage(4, 'FAIL', 'Saham tidak menunjukkan relative strength positif terhadap indeks', fetchedAt, {
        metrics,
        failureReasons: ['Relative strength tidak positif'],
      })
    );
  } else {
    stages.push(stage(4, 'PASS', null, fetchedAt, metrics));
  }
  return null;
}'''

new = '''/**
 * Audit IHSG untuk tahap 4: kelengkapan, urutan, candle valid, kesegaran,
 * konsistensi tanggal dengan saham, dan kecocokan periode return.
 * Prinsip: salvage data, don't reject - lewati candle yang tidak valid
 * jika masih ada cukup bar valid untuk analisis relative strength.
 */
function validateIndexSeries(
  indexBars: OhlcvBar[],
  stockBars: OhlcvBar[],
  fetchedAt: string,
  days: number
): IndexGateIssue | null {
  if (indexBars.length < Math.max(SMA_SHORT, days + 1) || stockBars.length <= days) {
    return {
      status: 'INSUFFICIENT_DATA',
      reason: 'Data indeks pasar atau riwayat harga tidak cukup untuk relative strength',
      metrics: { indexBars: indexBars.length, stockBars: stockBars.length, days },
    };
  }

  // Count valid bars and track the first invalid one for metrics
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

  // Jika tidak ada cukup bar valid, gagal
  const minValidBars = Math.max(SMA_SHORT, days + 1);
  if (validCount < minValidBars) {
    return {
      status: 'INSUFFICIENT_DATA',
      reason: `Bar IHSG tidak valid terlalu banyak (${validCount}/${minValidBars} valid), tidak cukup untuk relative strength`,
      metrics: { indexBars: indexBars.length, validBars: validCount, minValidBars, firstInvalidTimestamp },
    };
  }

  // Lanjutkan validasi dengan bar-bar yang valid (re-iterate atau gunakan yang sudah valid)
  // Kita butuhkan index bars yang valid untuk perhitungan SMA dan return
  // Filter hanya bar-bar yang valid (high >= low dan valid lainnya)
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
  }

  const lastIndex = validIndexBars[validIndexBars.length - 1];
  const lastStock = stockBars[stockBars.length - 1];
  const fetchedMs = Date.parse(fetchedAt);
  const indexAgeDays = Number.isFinite(fetchedMs)
    ? (fetchedMs - lastIndex.timestamp) / 86_400_000
    : NaN;
  if (!Number.isFinite(indexAgeDays) || indexAgeDays < -1) {
    return {
      status: 'FAIL',
      reason: 'Timestamp IHSG tidak valid atau berada di masa depan',
      metrics: { lastIndexTimestamp: lastIndex.timestamp, fetchedAt },
    };
  }
  if (indexAgeDays > MAX_BAR_AGE_DAYS) {
    return {
      status: 'FAIL',
      reason: `Data passer IHSG lebih tua dari ${MAX_BAR_AGE_DAYS} hari`,
      metrics: { indexBars: indexBars.length, validBars: validCount, indexAgeDays: roundPct(indexAgeDays) },
    };
  }

  const lastIndex = validIndexBars[validIndexBars.length - 1];
  const lastStock = stockBars[stockBars.length - 1];
  const relevantIndex = validIndexBars.filter(
    (bar) => wibDateKey(bar.timestamp) <= wibDateKey(lastStock.timestamp)
  );
  const idxCloses = relevantIndex.map((b) => b.close);
  const idxSma20 = smaSeries(idxCloses, SMA_SHORT);
  const idxLast = idxCloses[idxCloses.length - 1];
  const idxSma = idxSma20[idxSma20.length - 1];
  const baseDate = wibDateKey(baseStock.timestamp);
  const baseIndexBar = [...relevantIndex]
    .reverse()
    .find((bar) => wibDateKey(bar.timestamp) <= baseDate);
  const idxBase = baseIndexBar?.close ?? null;
  const stockReturn =
    baseStock.close > 0 ? ((lastStock.close - baseStock.close) / baseStock.close) * 100 : NaN;
  const indexReturn =
    idxBase !== null && idxBase > 0 ? ((idxLast - idxBase) / idxBase) * 100 : NaN;
  const rs = stockReturn - indexReturn;
  const metrics = {
    periodDays: days,
    stockReturnPct: Number.isFinite(stockReturn) ? roundPct(stockReturn) : null,
    indexReturnPct: Number.isFinite(indexReturn) ? roundPct(indexReturn) : null,
    relativeStrengthPct: Number.isFinite(rs) ? roundPct(rs) : null,
    indexAboveSma20: idxSma !== null ? idxLast > idxSma : null,
    indexDate: wibDateKey(lastStock.timestamp),
    indexBaseDate: baseIndexBar ? wibDateKey(baseIndexBar.timestamp) : null,
    indexBars: relevantIndex.length,
    indexAgeDays: Number.isFinite(Date.parse(fetchedAt))
      ? roundPct((Date.parse(fetchedAt) - relevantIndex[relevantIndex.length - 1].timestamp) / 86_400_000)
      : null,
  };
  if (idxSma === null || !(idxLast > idxSma)) {
    stages.push(
      stage(4, 'FAIL', 'Kondisi pasar lemah: indeks berada di bawah SMA20', fetchedAt, {
        metrics,
        failureReasons: ['Indeks passer di bawah SMA20'],
      })
    );
  } else if (!(rs > 0)) {
    stages.push(
      stage(4, 'FAIL', 'Saham tidak menunjukkan relative strength positif terhadap indeks', fetchedAt, {
        metrics,
        failureReasons: ['Relative strength tidak positif'],
      })
    );
  } else {
    stages.push(stage(4, 'PASS', null, fetchedAt, metrics));
  }
  return null;
}'''

if old in content:
    content = content.replace(old, new)
    with open(path, 'w', encoding='utf8') as f:
        f.write(content)
    print('Replacement successful')
else:
    print('Old string NOT found - checking what is there')
    # Try regex approach
    import re
    # Find the function definition
    m = re.search(r'function validateIndexSeries.*?^  }^', content, re.MULTILINE | re.DOTALL)
    if m:
        print('Function found, length:', len(m.group()))
    else:
        print('Function not found with regex either')
