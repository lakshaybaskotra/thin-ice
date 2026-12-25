'use client';
import Link from 'next/link';

/** Goes home. When a ruling is already on screen there, it clears it, because a link to the current page does nothing. */
export function TrialLink({ children, className }: { children: React.ReactNode; className?: string }) {
  return <Link href="/" className={className} onClick={() => window.dispatchEvent(new Event('new-trial'))}>{children}</Link>;
}
