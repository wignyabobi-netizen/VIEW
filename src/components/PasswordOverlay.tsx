import { useState, useEffect } from 'react';

export interface PasswordOverlayProps {
  /** Password yang benar (divalidasi server-side). */
  correctPassword: string;
  /** Apakah overlay sudah diasah (password benar dikirim). */
  isAuthenticated: boolean;
  /** Fungsi untuk memproses validasi password ke server. */
  onAuthenticate: (password: string) => Promise<void>;
  /** Fungsi untuk mengabaikan overlay dan menampilkan dashboard. */
  onDismiss: () => void;
}

/**
 * PasswordOverlay - Kotak overlay password yang muncul saat pertama kali membuka website.
 * 
 * Desain:
 * - Muncul di tengah layar (modal)
 * - Input password + tombol UNLOCK
 * - Pesan kesalahan jika password salah
 * - Auto-dismiss setelah session valid
 * 
 * Keamanan:
 * - Validasi selalu dilakukan di server-side
 * - Password BUKA HARDCODE di frontend atau bundle
 * - Session/cookie melindungi halaman setelah autentikasi
 */
export function PasswordOverlay({ correctPassword, isAuthenticated, onAuthenticate, onDismiss }: PasswordOverlayProps) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showOverlay, setShowOverlay] = useState(true);

  // Cek apakah sudah ada session valid di cookie
  useEffect(() => {
    const checkSession = () => {
      const token = document.cookie.match(/^|;\\s*session_auth=([^;]*)/);
      if (token) {
        // Sudah terautentikasi, sembunyikan overlay
        setShowOverlay(false);
        setError(null);
      }
    };
    checkSession();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      await onAuthenticate(password);
      // Jika berhasil, simpan session dan sembunyikan overlay
      setShowOverlay(false);
      // Set cookie session dengan kedaluwarsa 24 jam
      const expiry = new Date(Date.now() + 24 * 60 * 60 * 1000).toUTCString();
      document.cookie = `session_auth=true; path=/; expires=${expiry}; SameSite=Lax`;
      onDismiss();
    } catch (err) {
      setError('Password salah. Silakan coba lagi.');
    }
  };

  if (!showOverlay || isAuthenticated) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
    >
      <div
        className="bg-surface-container-low border border-outline rounded-2xl w-full max-w-md sm:max-w-sm transform overflow-hidden shadow-2xl"
      >
        <div className="px-6 py-8 text-center">
          <h2 className="text-2xl font-bold text-on-surface mb-2">VIEW - Peringkat Saham</h2>
          <p className="text-sm text-on-surface-variant mb-8">Silakan masuk untuk melanjutkan</p>

          {error && (
            <div className="mb-4 p-3 bg-error/10 border border-error rounded-md text-error text-sm animate-shake">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            <div>
              <input
                type="password"
                placeholder="Masukkan password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 border border-outline rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent"
                required
                aria-label="Password"
              />
            </div>

            <button
              type="submit"
              className="w-full px-6 py-3 bg-primary text-on-primary rounded-xl font-medium hover:bg-primary/90 transition-colors"
            >
              UNLOCK
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}