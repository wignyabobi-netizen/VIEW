import type { Request, Response } from 'express';
import { withCORS } from './cors.js';
import { setNoStore } from './_lib/http.js';
import { buildSystemStatusBody } from './_lib/status.js';

export default withCORS(function handler(_req: Request, res: Response) {
  setNoStore(res);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.status(200).json(buildSystemStatusBody(new Date()));
});
