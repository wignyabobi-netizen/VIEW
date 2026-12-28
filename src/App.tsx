import { OfflineIndicator } from './components/OfflineIndicator';
import { RankingTable } from './components/RankingTable';
import { TerminalHeader } from './components/TerminalHeader';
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

  return (
    <div className="min-h-dvh flex flex-col app-backdrop text-on-background p-0 sm:p-6 lg:p-8 pb-[env(safe-area-inset-bottom)]">
      <div className="w-full max-w-[1440px] mx-auto min-w-0 flex-1 rounded-none sm:rounded-[4px] border-0 sm:border sm:border-[#1A1A20] bg-[#050506] overflow-hidden flex flex-col">
        <TerminalHeader />
        <RankingTable
          rows={displayRows}
          selectedPeriod={selectedPeriod}
          onSelectPeriod={setSelectedPeriod}
          periodCounts={displayCounts}
          meta={displayMeta}
          periodStats={displayPeriodStats}
        />
      </div>
      <OfflineIndicator />
    </div>
  );
}
