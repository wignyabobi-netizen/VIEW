@echo off
 powershell -NoProfile -Command "
$content = Get-Content -Path 'src\\hooks\\useSahamData.ts' -Raw

# Fix 1: rawByPeriod: {} -> { '1D': [], '1W': [], '1M': [], '1Y': [] }
$old1 = 'rawByPeriod: {},'
$new1 = 'rawByPeriod: { '1D': [], '1W': [], '1M': [], '1Y': [] },'
if ($content -match [regex]::Escape($old1))) {
    $content = $content -replace [regex]::Escape($old1), $new1
    Write-Host 'Fix 1 applied'
} else {
    Write-Host 'Fix 1: old string not found'
}

# Fix 2: Remove error: null from meta object (or change to a valid property)
# The meta object has active_candidates, coverage, error, note, lastError, scope, status, offset, limit, etc.
# RawStatusMeta only has: supervisor_status, runtime_status, status, market_status, market
# Let's remove the extra properties that aren't in RawStatusMeta
$old2 = \"active_candidates: 0,\\n                  coverage: {} as any,\\n                  error: null,\\n                  note: null,\\n                  lastError: null,\\n                  scope: 'UNKNOWN',\\n                  status: 'FULL_COVERAGE',\\n                  offset: null,\\n                  limit: null,\\n                  batchRequested: 0,\\n                  batchProcessed: 0,\\n                  batchFailed: 0,\\n                  universeTotal: 0,\\n                  processedTotal: 0,\\n                  failedTotal: 0,\\n                  hasMore: false,\\n                  isFinalBatch: false,\\n                  cycleComplete: false,\\n                  streamConnectionStatus: 'CONNECTED',\\n                  dataStatus: 'LIVE_VERIFIED',\\n                  dataSourceMode: 'LIVE_API',\\n                  rankingUpdatedAt: new Date().toISOString(),\\n                  sourceTimestamp: new Date().toISOString(),\\n                  revision: Date.now(),\\n\"
$new2 = \"supervisor_status: null,\\n                  runtime_status: null,\\n                  status: 'FULL_COVERAGE',\\n                  market_status: null,\\n                  market: null,\\n\"
if ($content -match [regex]::Escape($old2))) {
    $content = $content -replace [regex]::Escape($old2), $new2
    Write-Host 'Fix 2 applied'
} else {
    Write-Host 'Fix 2: old string not found'
}

# Fix 3: onclose cast - change eventSource.onclose to (eventSource as any).onclose
$old3 = 'eventSource.onclose = () => {'
$new3 = '(eventSource as any).onclose = () => {'
if ($content -match [regex]::Escape($old3))) {
    $content = $content -replace [regex]::Escape($old3), $new3
    Write-Host 'Fix 3 applied'
} else {
    Write-Host 'Fix 3: old string not found'
}

# Fix 4: abortedRef usage (already should be fixed, but let's verify)
$old4 = 'abortedRef.current'
$new4 = 'abortControllerRef.current' 
# Actually, we already have abortedRef, so let's check if it's used correctly

# Fix 5: sseTimerRef usage - make sure it's declared and used
# The clearSSETimer function should use sseTimerRef

# Fix 6: Remove metaFromApi from applyCycleResult call if present
# And simplify the whole applyCycleResult block

# Write the modified content
Set-Content -Path 'src\\hooks\\useSahamData.ts' -Value $content -Encoding utf8
Write-Host 'Done'
"