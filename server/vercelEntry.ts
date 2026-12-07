import type { IncomingMessage, ServerResponse } from 'http';
import { getServerlessApp } from '../server.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const app = await getServerlessApp();
  return app(req as any, res as any);
}
