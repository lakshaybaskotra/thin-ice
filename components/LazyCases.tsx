'use client';
import dynamic from 'next/dynamic';
// Wallets only exist in the browser, so this part never renders on the server.
export const LazyCases = dynamic(() => import('./Cases'), { ssr: false, loading: () => <p>Loading…</p> });
