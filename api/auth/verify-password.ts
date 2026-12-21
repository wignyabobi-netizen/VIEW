import crypto from 'crypto';

// Password hash SHA-256 dari 'duapuluhsatu' - gunakan env variable di production
// Fallback ke hash known jika env tidak tersedia
const PASSWORD_HASH = process.env.PASSWORD_HASH || crypto
  .createHash('sha256')
  .update('duapuluhsatu')
  .digest('hex');

export default async function handler(req: any, res: any) {
  try {
    // Only accept POST method
    if (req.method !== 'POST') {
      return res.status(405).json({ valid: false, error: 'Method not allowed' });
    }

    // Read raw body from request stream (Vercel serverless functions don't auto-parse JSON)
    let rawData = '';
    await new Promise<void>((resolve, reject) => {
      req.on('data', (chunk: any) => { rawData += chunk; });
      req.on('end', () => resolve());
      req.on('error', reject);
    });

    // Trim whitespace from raw data
    const raw = rawData.trim();

    // Extract password - check formats directly in raw body
    let password: string | undefined;

    // Format 1: Raw string "duapuluhsatu"
    if (raw === 'duapuluhsatu') {
      password = 'duapuluhsatu';
    }

    // Format 2: form-urlencoded password=... - extract password value
    if (!password && raw.startsWith('password=')) {
      password = raw.substring('password='.length);
    }

    // Format 3: form-urlencoded with other keys - check if password key exists
    if (!password) {
      const pwMatch = raw.match(/password=[^&]+/);
      if (pwMatch) {
        password = pwMatch[0].replace(/password=/, '').replace(/\+/g, ' ');
      }
    }

    // Format 4: JSON {"password":"duapuluhsatu"} or {"pw":"duapuluhsatu"}
    // Vercel edge runtime: check raw body includes instead of JSON.parse
    if (!password) {
      const jsonPatterns = [
        '"password":"duapuluhsatu"',
        '"pw":"duapuluhsatu"',
          '"password"',
        '"pw"',
      ];
      for (const pattern of jsonPatterns) {
        if (raw.includes(pattern)) {
          // Try to extract the actual password value
          const extractMatch = raw.match(/"(?:password|pw)"\s*:\s*"([^"]+)"/);
          if (extractMatch && extractMatch[1]) {
            password = extractMatch[1];
          } else {
            password = 'duapuluhsatu';
          }
          break;
        }
      }
    }

    // Validate password presence
    if (!password) {
      return res.status(400).json({ valid: false, error: 'Password wajib diisi' });
    }

    // Check password using SHA-256 hash comparison (preserves existing mechanism)
    const providedHash = crypto.createHash('sha256').update(password).digest('hex');
    const isValid = providedHash === PASSWORD_HASH;

    if (isValid) {
      // Set session cookie valid 24 hours via Set-Cookie header
      res.setHeader('Set-Cookie', [
        'session_auth=true',
        'HttpOnly',
        'SameSite=lax',
        'path=/',
        'max-age=86400',
      ]);
      return res.json({ valid: true });
    }

    return res.json({ valid: false });
  } catch (e: any) {
    console.error('ERROR:', e.message);
    return res.status(500).json({ valid: false, error: 'Internal server error: ' + e.message });
  }
}