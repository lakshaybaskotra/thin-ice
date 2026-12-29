import { beforeEach, vi } from 'vitest';
import { forgetLists } from '../lib/blocklist';
import { FIXTURE, LIST_URL } from './scamlist';

// Serves the scam list from a fixture. Everything else goes to the real fetch,
// which in these tests only reaches stand-in servers on this machine.
export let listDown = false;
export const setListDown = (down: boolean) => { listDown = down; };
const realFetch = globalThis.fetch;
vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  const list = LIST_URL.exec(url)?.[1];
  if (list) return Promise.resolve(listDown ? new Response('down', { status: 503 }) : Response.json(FIXTURE[list] ?? { blocklist: [] }));
  return realFetch(input, init);
});
beforeEach(() => { forgetLists(); listDown = false; });
