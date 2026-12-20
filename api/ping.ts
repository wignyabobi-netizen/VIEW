import type { Request, Response } from 'express';
import { withCORS } from './cors.js';
import { setNoStore } from './_lib/http.js';

export default withCORS(function handler(req: Request, res: Response) {
  setNoStore(res);
  res.setHeader('Content-Type', 'application/json');
  res.status(200).json({ pong: true, timestamp: new Date().toISOString() });
});