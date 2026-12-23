import { OpencodeActivityBox } from './OpencodeActivityBox';
import type {
  CanonicalDataStatus,
  StatusMeta,
  SupervisorStatus,
} from '../types/ranking';

interface TerminalHeaderProps {
  meta: StatusMeta;
  opencodeActivities?: readonly string[];
}

function getSupervisorClass(status: SupervisorStatus): string {
  if (status === 'RUNNING') return 'text-[#34D399]';
  if (status === 'STOPPED') return 'text-[#FB7185]';
  return 'text-[#CBD5E1]';
}

function getDataClass(status: CanonicalDataStatus): string {
  if (status === 'LIVE_VERIFIED') return 'text-[#34D399]';
  if (status === 'STALE' || status === 'INVALID' || status === 'UNAVAILABLE') {
    return 'text-[#FB7185]';
  }
  return 'text-[#F1F5F9]';
}

export function TerminalHeader({ meta, opencodeActivities = [] }: TerminalHeaderProps) {
  return (
    <header className="sticky top-0 z-20 bg-black/95 backdrop-blur-md border-b border-white/[0.1] px-4 sm:px-6 py-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5 min-w-0">
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <div
            className="w-1.5 h-5 rounded-[1px] bg-gradient-to-b from-[#A78BFA] to-[#6366F1] shrink-0"
            aria-hidden="true"
          />
          <h1 className="font-headline text-[16px] sm:text-[17px] font-bold text-[#F8FAFC] tracking-[0.06em] whitespace-nowrap">
            VIEW
          </h1>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:flex sm:flex-wrap sm:items-center font-mono text-[11.5px] tabular-nums min-w-0">
          <div className="flex items-center gap-1.5 whitespace-nowrap min-w-0">
            <span className="font-label text-[11px] font-medium tracking-[0.04em] text-[#7E8299] shrink-0">
              Status
            </span>
            <span
              id="hdr-status"
              className={`${getSupervisorClass(meta.supervisorStatus)} font-medium truncate`}
            >
              {meta.supervisorStatus}
            </span>
          </div>

          <span className="hidden sm:inline text-white/[0.15]" aria-hidden="true">
            ·
          </span>

          <div className="flex items-center gap-1.5 whitespace-nowrap min-w-0">
            <span className="font-label text-[11px] font-medium tracking-[0.04em] text-[#7E8299] shrink-0">
              Market
            </span>
            <span id="hdr-market" className="text-[#E2E8F0] font-medium truncate">
              {meta.marketStatus}
            </span>
          </div>

          <span className="hidden sm:inline text-white/[0.15]" aria-hidden="true">
            ·
          </span>

          <div className="flex items-center gap-1.5 whitespace-nowrap min-w-0">
            <span className="font-label text-[11px] font-medium tracking-[0.04em] text-[#7E8299] shrink-0">
              Data
            </span>
            <span id="hdr-data" className={`${getDataClass(meta.dataStatus)} font-medium truncate`}>
              {meta.dataStatus}
            </span>
          </div>

          <span className="hidden sm:inline text-white/[0.15]" aria-hidden="true">
            ·
          </span>

          <OpencodeActivityBox activities={opencodeActivities} />
        </div>
      </div>
    </header>
  );
}
