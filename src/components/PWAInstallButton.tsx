import { useState } from 'react';
import { Download, Share } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#A78BFA]/45 bg-[#0E0D14] px-3 py-1.5 font-label text-[11.5px] font-semibold tracking-[0.04em] text-white hover:bg-[#181626] hover:border-[#A78BFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA] transition-colors cursor-pointer shrink-0"
      >
        <Download className="w-3.5 h-3.5 text-[#C4B5FD]" strokeWidth={2} aria-hidden="true" />
        Install
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#A78BFA]/45 bg-[#0E0D14] px-3 py-1.5 font-label text-[11.5px] font-semibold tracking-[0.04em] text-white hover:bg-[#181626] hover:border-[#A78BFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA] transition-colors cursor-pointer shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-[#C4B5FD]" strokeWidth={2} aria-hidden="true" />
          Install
        </button>

        {showIOSGuide ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
          >
            <div className="w-full max-w-[320px] rounded-[4px] border border-[#1E1E28] bg-[#0B0B0F] p-5 text-left">
              <h2
                id="ios-install-title"
                className="font-headline text-[14px] font-semibold text-white tracking-[0.02em]"
              >
                Pasang di iPhone / iPad
              </h2>
              <p className="mt-2.5 font-body text-[13px] text-[#E2E8F0] leading-relaxed">
                1. Ketuk tombol{' '}
                <span className="inline-flex items-center gap-1 text-[#C4B5FD] font-medium">
                  <Share className="w-3.5 h-3.5 inline" aria-hidden="true" />
                  Share
                </span>{' '}
                di bilah Safari.
                <br />
                2. Pilih <strong className="text-white">Tambah ke Layar Utama</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-[3px] border border-[#2A2C38] bg-[#14141B] py-2 font-label text-[12px] font-semibold text-white hover:border-[#A78BFA] transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        ) : null}
      </>
    );
  }

  return null;
}
