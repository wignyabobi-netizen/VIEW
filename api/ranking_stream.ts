import type { Request, Response } from 'express';
import { withCORS } from './cors.js';
import { addSseClient, removeSseClient } from './internal_events.js';

// GET /api/ranking/stream -> SSE stream for ranking updates
// Kirim ranking updates via SSE ke dashboard.
// Mendukung heartbeat, reconnect, dan penanganan koneksi terputus.
// Mode: Server-Sent Events dengan komentar heartbeat setiap 30 detik.

export default withCORS(function handler(req: Request, res: Response) {
  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering

  // Register this client in the shared SSE clients set
  addSseClient(res as any);

  // Send initial comment to establish connection
  res.write(': connected\n\n');

  // Heartbeat: kirim komentar setiap 30 detik untuk menjaga koneksi hidup
  const HEARTBEAT_INTERVAL = 30_000; // 30 detik
  let heartbeatId: NodeJS.Timeout | null = null;
  let aborted = false;

  const sendHeartbeat = () => {
    if (aborted) return;
    try {
      res.write(`: heartbeat ${Date.now()}\n\n`);
    } catch (e) {
      // Client disconnected
      clearInterval(heartbeatId!);
      heartbeatId = null;
      aborted = true;
      removeSseClient(res as any);
      res.end();
    }
  };

  heartbeatId = setInterval(sendHeartbeat, HEARTBEAT_INTERVAL);

  // Kirim event terbaru dari buffer ke klien baru
  // Cari events dari internal events buffer
  // (Di implementasi nyata, buffer akan dibagikan antar module)

  // Untuk sekarang, kirim komentar awal saja
  // Event akan dikirim oleh POST /internal/events/ranking-updated melalui shared state

  // Handle client disconnection
  req.on('close', () => {
    aborted = true;
    if (heartbeatId) {
      clearInterval(heartbeatId);
      heartbeatId = null;
    }
    removeSseClient(res as any);
    res.end();
  });

  // Cleanup on response finish
  res.on('finish', () => {
    aborted = true;
    if (heartbeatId) {
      clearInterval(heartbeatId);
      heartbeatId = null;
    }
    removeSseClient(res as any);
  });

  // Keep connection alive - response will be kept open by client
  // We don't end the response immediately; client decides when to close
});