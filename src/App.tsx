import { RankingTable } from './components/RankingTable';
import { TerminalHeader } from './components/TerminalHeader';
import { ViewAccessOverlay } from './components/ViewAccessOverlay';
import { useSahamData } from './hooks/useSahamData';

function getOpencodeActivities(meta: any): readonly string[] {
  const activities: string[] = [];
  if (meta.supervisor_status) {
    activities.push(`Supervisor: ${meta.supervisor_status}`);
  }
  if (meta.runtime_status) {
    activities.push(`Runtime: ${meta.runtime_status}`);
  }
  if (meta.streamConnectionStatus) {
    activities.push(`Stream: ${meta.streamConnectionStatus}`);
  }
  if (meta.dataStatus) {
    activities.push(`Data: ${meta.dataStatus}`);
  }
  return activities;
}

export default function App() {
  const {
    meta,
    activeRows,
    activePeriodStats,
    periodCounts,
    selectedPeriod,
    setSelectedPeriod,
    cellChanges,
    rowChanges,
    loadSymbolDetail,
  } = useSahamData();

  const opencodeActivities = getOpencodeActivities(meta);

  // Server-side validation: onVerify memeriksa password terhadap
  // environment variable di server. Password yang benar: duapuluhsatu.
  // Frontend tidak pernah melihat password atau hash sebenarnya.
  const verifyPasswordAsync = async (password: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/internal/events/ranking-updated', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password, action: 'authenticate' }),
      });
      const data = await res.json();
      return data.valid === true;
    } catch (err) {
      console.error('Password validation error:', err);
      return false;
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-background text-on-background p-sm sm:p-xl">
      <ViewAccessOverlay
      onVerify={verifyPasswordAsync}
      onUnlocked={() => {}}
    />
      <div className="w-full min-w-0 flex-1 border border-outline bg-surface flex flex-col">
        <TerminalHeader meta={meta} opencodeActivities={opencodeActivities} />
        <RankingTable
          rows={activeRows}
          selectedPeriod={selectedPeriod}
          onSelectPeriod={setSelectedPeriod}
          periodCounts={periodCounts}
          meta={meta}
          periodStats={activePeriodStats}
          cellChanges={cellChanges}
          rowChanges={rowChanges}
          onExpandSymbol={(symbol) => {
            void loadSymbolDetail(symbol);
          }}
        />
      </div>
    </div>
  );
}
