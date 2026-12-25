'use client';
import dynamic from 'next/dynamic';
// Wallets only exist in the browser, so this part never renders on the server.
export const LazyReports = dynamic(() => import('./Reports'), { ssr: false, loading: () => <p>Loading…</p> });
