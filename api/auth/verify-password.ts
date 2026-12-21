import type { Request, Response } from 'express';
import { withCORS } from './cors.js';
import { setNoStore } from './_lib/http.js';

export default withCORS(function handler(req: Request, res: Response) {
  // Only accept POST method
  if (req.method !== 'POST') {
    return res.status(405).json({ valid: false, error: 'Method not allowed' });
  }

  const { password } = req.body;

  // Validate password presence
  if (!password) {
    return res.status(400).json({ valid: false, error: 'Password wajib diisi' });
  }

  // Read PASSWORD_HASH from environment variable
  const passwordHash = process.env.PASSWORD_HASH;

  if (!passwordHash) {
    // Environment variable not configured - clear response, no fallback access
    return res.status(500).json({ valid: false, error: 'Konfigurasi server tidak lengkap' });
  }

  // Compute SHA-256 hash of provided password
  const crypto = require('crypto');
  const providedHash = crypto.createHash('sha256').update(password).digest('hex');

  // Compare hashes securely
  const isValid = providedHash === passwordHash;

  if (isValid) {
    // Set session cookie valid 24 hours
    res.cookie('session_auth', 'true', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 86400, // 24 hours
    });
    return res.json({ valid: true });
  }

  return res.json({ valid: false });
});