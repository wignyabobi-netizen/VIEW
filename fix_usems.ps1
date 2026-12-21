$content = Get-Content -Path 'C:\Users\Wigny\.opencode\VIEW\src\hooks\useSahamData.ts' -Raw

# Replace the applyCycleResult meta block
$old = @'
              applyCycleResult({
                ok: true,
                aborted: false,
                rowsRaw: [],
                rawByPeriod: { '1D': [], '1W': [], '1M': [], '1Y': [] },
                meta: {
                  active_candidates: 0,
                  coverage: {} as any,
                  error: null,
                  note: null,
                  lastError: null,
                  scope: 'UNKNOWN',
                  status: 'FULL_COVERAGE',
                  offset: null,
                  limit: null,
                  batchRequested: 0,
                  batchProcessed: 0,
                  batchFailed: 0,
                  universeTotal: 0,
                  processedTotal: 0,
                  failedTotal: 0,
                  hasMore: false,
                  isFinalBatch: false,
                  cycleComplete: false,
                  streamConnectionStatus: 'CONNECTED',
                  dataStatus: 'LIVE_VERIFIED',
                  dataSourceMode: 'LIVE_API',
                  rankingUpdatedAt: new Date().toISOString(),
                  sourceTimestamp: new Date().toISOString(),
                  revision: Date.now(),
                },
'@

$new = @'
              applyCycleResult({
                ok: true,
                aborted: false,
                backendReachable: true,
                httpStatus: 200,
                unavailable: false,
                batchesCompleted: 0,
                processedTotal: 0,
                failedTotal: 0,
                rowsRaw: [],
                rawByPeriod: { '1D': [], '1W': [], '1M': [], '1Y': [] },
                meta: {
                  supervisor_status: null,
                  runtime_status: null,
                  status: 'FULL_COVERAGE',
                  market_status: null,
                  market: null,
                } as RawStatusMeta,
'@

if ($content -oldmatch $old) {
    $content = $content -replace [regex]::Escape($old), $new
    $content | Set-Content -Path 'C:\Users\Wigny\.opencode\VIEW\src\hooks\useSahamData.ts' -Encoding utf8
    Write-Host 'SUCCESS: Meta block replaced'
} else {
    Write-Host 'FAILED: Old string not found'
    # Debug: show what we have around applyCycleResult
    $idx = $content.IndexOf('applyCycleResult({')
    if ($idx -ge 0) {
        Write-Host "Found applyCycleResult at $idx"
        Write-Host "Context:"
        Write-Host $content.Substring($idx, 500)
    }
}