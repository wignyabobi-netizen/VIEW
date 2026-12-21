import { useEffect, useState } from 'react';

interface ViewAccessOverlayProps {
  /** Callback verifikasi yang WAJIB dilakukan di server-side.
   *  Frontend tidak pernah melihat password atau hasil validasi mentah.
   *  Hanya memanggil onVerify dengan password yang dimasukkan, dan server
   *  akan memeriksa terhadap secret/environment variable.
   */
  onVerify: (password: string) => Promise<boolean>;
  /** Dipanggil saat password benar dan overlay dismissed. */
  onUnlocked?: () => void;
}

/**
 * ViewAccessOverlay - Kotak overlay pengaksesan yang muncul saat pertama kali membuka website.
 * 
 * Design yang telah ditetapkan (dari Google AI Studio upload):
 * - Muncul di tengah layar (modal)
 * - Input password + tombol UNLOCK
 * - Kotak password berada tepat di tengah layar
 * - Input password dan tombol UNLOCK
 * - Jika password salah, tampilkan pesan kesalahan
 * - Jika benar, overlay menghilang dan dashboard langsung terlihat
 * - Desain responsif desktop dan mobile
 * 
 * Keamanan:
 * - Validasi selalu dilakukan di server-side (onVerify wajib)
 * - Password BUKA HARDCODE di frontend atau bundle JavaScript
 * - Password hanya dikirim melalui request POST terenkripsi
 * - Session/cookie melindungi halaman privat setelah autentikasi
 * - Password disimpan sebagai environment variable di server, bukan di GitHub
 */
export function ViewAccessOverlay({ onVerify, onUnlocked }: ViewAccessOverlayProps) {
  const [inputValue, setInputValue] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isDismissed, setIsDismissed] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  if (isDismissed) {
    return null;
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmed = inputValue.trim();
    if (!trimmed) {
      setError('Password wajib diisi');
      return;
    }

    setIsSubmitting(true);
    try {
      const accepted = await onVerify(trimmed);
      if (accepted) {
        setError(null);
        setIsSubmitting(false);
        window.setTimeout(() => {
          setIsDismissed(true);
          onUnlocked?.();
        }, 300);
      } else {
        setError('Password salah. Silakan coba lagi.');
        setIsSubmitting(false);
      }
    } catch (err) {
      console.error('Auth error:', err);
      setError('Terjadi kesalahan saat validasi');
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="view-access-title"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-md transition-opacity duration-300 ease-out ${isSubmitting ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
    >
      <div className="w-full max-w-[300px] border border-outline bg-surface-container-low p-lg">
        <h2
          id="view-access-title"
          className="font-label text-label-sm uppercase tracking-[0.12em] text-[#FF7A1A] mb-md"
        >
          VIEW ACCESS
        </h2>

        <form onSubmit={handleSubmit} noValidate className="space-y-sm">
          <div>
            <div className="relative">
              <input
                ref={inputRef}
                type="password"
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Masukkan password"
                autoComplete="off"
                aria-label="Masukkan password"
                aria-invalid={Boolean(error)}
                className="w-full h-9 bg-background border border-outline px-sm pr-9 font-mono text-mono-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-[#FF7A1A] transition-colors"
              />
              <button
                type="button"
                onClick={() => setIsDismissed(true)}
                aria-label="Batal"
                className={isSubmitting || !isSubmitting ? "absolute right-0 top-0 h-9 w-9 flex items-center justify-center text-on-surface-variant hover:text-[#FF7A1A] focus:outline-none focus:text-[#FF7A1A] transition-colors cursor-pointer" : "absolute right-0 top-0 h-9 w-9 flex items-center justify-center text-on-surface-variant hover:text-[#FF7A1A] focus:outline-none focus:text-[#FF7A1A] transition-colors cursor-pointer disabled:opacity-60 transition"}
                disabled={!isSubmitting}
              >
                <svg
                  class="w-3.5 h-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {error ? (
              <p
                role="alert"
                className="mt-xs font-body text-body-sm text-status-down"
              >
                {error}
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-9 bg-[#FF7A1A] text-black font-label text-label-sm font-semibold uppercase tracking-[0.1em] hover:brightness-110 active:brightness-95 focus:outline-none focus:ring-1 focus:ring-[#FF7A1A] focus:ring-offset-1 focus:ring-offset-background disabled:opacity-60 transition cursor-pointer"
          >
            UNLOCK
          </button>
        </form>
      </div>
    </div>
  );
}