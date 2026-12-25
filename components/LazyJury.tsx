'use client';
import dynamic from 'next/dynamic';
// Today's cases depend on the player's own clock.
export const LazyJury = dynamic(() => import('./Jury'), { ssr: false, loading: () => <p>Loading…</p> });
