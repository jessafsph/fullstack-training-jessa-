import type { Response } from 'express';

/** Sends an error body. Day 4 replaces this with RFC 9457 problem details. */
export function sendError(res: Response, status: number, message: string): void {
  res.status(status).json({ error: message });
}
