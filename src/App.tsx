import { RankingTable } from './components/RankingTable';
import { TerminalHeader } from './components/TerminalHeader';
import { ViewAccessOverlay } from './components/ViewAccessOverlay';
import { applyMonitorMeta, useMonitorIngest } from './hooks/useMonitorIngest';
import { useSahamData } from './hooks/useSahamData';

export default function App() {
  const { meta, activeRows, activePeriodStats, periodCounts, selectedPeriod, setSelectedPeriod } =
    useSahamData();
  const monitor = useMonitorIngest();

  const displayRows = monitor.hasAnyRows ? monitor.rankingsByPeriod[selectedPeriod] : activeRows;
  const displayPeriodStats = monitor.hasAnyRows
    ? monitor.statsByPeriod[selectedPeriod]
    : activePeriodStats;
  const displayCounts = monitor.hasAnyRows ? monitor.counts : periodCounts;
  const displayMeta = applyMonitorMeta(meta, monitor.monitorPayload);

  const verifyPasswordAsync = async (password: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/verify-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      return data.valid === true;
    } catch {
      return false;
    }
  };

  return (
    <div className="min-h-dvh flex flex-col app-backdrop text-on-background p-3 sm:p-6 lg:p-8">
      <ViewAccessOverlay onVerify={verifyPasswordAsync} />
      <div className="w-full max-w-[1440px] mx-auto min-w-0 flex-1 rounded-[4px] border border-white/[0.1] bg-[#040406] overflow-hidden flex flex-col">
        <TerminalHeader meta={displayMeta} opencodeActivities={monitor.activities} />
        <RankingTable
          rows={displayRows}
          selectedPeriod={selectedPeriod}
          onSelectPeriod={setSelectedPeriod}
          periodCounts={displayCounts}
          meta={displayMeta}
          periodStats={displayPeriodStats}
        />
      </div>
    </div>
  );
}
