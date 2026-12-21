import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface ViewAccessOverlayProps {
  /**
   * Callback verifikasi opsional untuk integrasi backend nantinya.
   * Jika tidak diberikan, komponen menjalankan simulasi prototype saja
   * (bukan autentikasi aman).
   */
  onVerify?: (value: string) => boolean | Promise<boolean>;
  onUnlocked?: () => void;
}

const FADE_DURATION_MS = 300;

export function ViewAccessOverlay({ onVerify, onUnlocked }: ViewAccessOverlayProps) {
  const [inputValue, setInputValue] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  if (isDismissed) {
    return null;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || isUnlocking) return;

    const trimmed = inputValue.trim();
    if (!trimmed) {
      setError('Incorrect password');
      return;
    }

    setIsSubmitting(true);
    try {
      // Simulasi prototype saja — bukan autentikasi aman dan tidak menyimpan
      // password sungguhan. Ganti dengan verifikasi backend melalui prop onVerify.
      const accepted = onVerify
        ? await onVerify(trimmed)
        : trimmed === 'demo';

      if (accepted) {
        setError(null);
        setIsUnlocking(true);
        window.setTimeout(() => {
          setIsDismissed(true);
          onUnlocked?.();
        }, FADE_DURATION_MS);
      } else {
        setError('Incorrect password');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="view-access-title"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-md transition-opacity duration-300 ease-out ${
        isUnlocking ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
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
                type={showPassword ? 'text' : 'password'}
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter Password"
                autoComplete="off"
                aria-label="Enter Password"
                aria-invalid={Boolean(error)}
                className="w-full h-9 bg-background border border-outline px-sm pr-9 font-mono text-mono-sm text-on-surface placeholder:text-muted focus:outline-none focus:border-[#FF7A1A] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-0 top-0 h-9 w-9 flex items-center justify-center text-on-surface-variant hover:text-[#FF7A1A] focus:outline-none focus:text-[#FF7A1A] transition-colors cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                )}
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
            disabled={isSubmitting || isUnlocking}
            className="w-full h-9 bg-[#FF7A1A] text-black font-label text-label-sm font-semibold uppercase tracking-[0.1em] hover:brightness-110 active:brightness-95 focus:outline-none focus:ring-1 focus:ring-[#FF7A1A] focus:ring-offset-1 focus:ring-offset-background disabled:opacity-60 transition cursor-pointer"
          >
            UNLOCK
          </button>
        </form>
      </div>
    </div>
  );
}
