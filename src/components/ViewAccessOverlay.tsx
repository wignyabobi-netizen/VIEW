import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

interface ViewAccessOverlayProps {
  onVerify: (password: string) => Promise<boolean>;
  onUnlocked?: () => void;
}

const FADE_DURATION_MS = 300;

export function ViewAccessOverlay({ onVerify, onUnlocked }: ViewAccessOverlayProps) {
  const [inputValue, setInputValue] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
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
      const accepted = await onVerify(trimmed);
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
    } catch {
      setError('Incorrect password');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="view-access-title"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-4 transition-opacity duration-300 ease-out ${
        isUnlocking ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        className={`relative w-full max-w-[330px] rounded-[4px] border border-white/[0.12] bg-[#0B0B0F] p-7 shadow-[0_24px_80px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)] transition-transform duration-300 ease-out ${
          isUnlocking ? 'scale-95 opacity-0' : 'scale-100 opacity-100'
        }`}
      >
        <div className="mb-6 flex flex-col items-center text-center gap-3">
          <div className="w-10 h-10 rounded-[3px] bg-[#8B5CF6]/15 border border-[#8B5CF6]/35 flex items-center justify-center text-[#C4B5FD]">
            <Lock className="w-4 h-4" strokeWidth={1.9} aria-hidden="true" />
          </div>
          <h2
            id="view-access-title"
            className="font-headline text-[13px] font-semibold tracking-[0.16em] text-[#EDE9FE]"
          >
            VIEW ACCESS
          </h2>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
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
                className={`w-full h-11 rounded-[3px] bg-black border px-3.5 pr-11 font-body text-[14px] text-[#F4F4F8] placeholder:text-[#6C6C86] focus:outline-none transition-colors duration-150 ${
                  error
                    ? 'border-[#FB7185]/70 focus:border-[#FB7185]'
                    : 'border-white/[0.12] focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/20'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center rounded-r-[3px] text-[#7E7E9A] hover:text-[#C4B5FD] focus-visible:outline-none focus-visible:text-[#C4B5FD] transition-colors cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
                )}
              </button>
            </div>

            {error ? (
              <p
                role="alert"
                className="mt-2 font-body text-[12.5px] text-[#FB7185] text-center"
              >
                {error}
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={isSubmitting || isUnlocking}
            className="w-full h-11 rounded-[3px] bg-gradient-to-r from-[#7C3AED] to-[#6366F1] text-white font-headline text-[12px] font-semibold tracking-[0.14em] shadow-[0_8px_24px_rgba(124,58,237,0.3)] hover:from-[#8B5CF6] hover:to-[#6366F1] active:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0F] disabled:opacity-60 transition cursor-pointer"
          >
            UNLOCK
          </button>
        </form>
      </div>
    </div>
  );
}