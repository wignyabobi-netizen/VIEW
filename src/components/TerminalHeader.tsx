import { PWAInstallButton } from './PWAInstallButton';

export function TerminalHeader() {
  return (
    <header className="sticky top-0 z-20 bg-[#050506]/95 backdrop-blur-md border-b border-[#1A1A20] px-4 sm:px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-4">
      <div className="flex items-center justify-between gap-3 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-1.5 h-5 rounded-[1px] bg-gradient-to-b from-[#C4B5FD] to-[#8B5CF6] shrink-0"
            aria-hidden="true"
          />
          <h1 className="font-headline text-[16px] sm:text-[17px] font-bold text-white tracking-[0.06em] whitespace-nowrap truncate">
            SAHAM INTELLIGENCE
          </h1>
        </div>
        <PWAInstallButton />
      </div>
    </header>
  );
}
