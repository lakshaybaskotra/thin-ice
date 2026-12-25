import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import '@fontsource/overpass/700.css';
import '@fontsource/overpass/900.css';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Thin Ice: check a suspicious crypto message',
  description: 'Paste a suspicious DM, link or screenshot. Thin Ice shows what it is after and warns the next person on Sui.',
};
export const viewport: Viewport = { themeColor: '#0d3541' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="top">
          <Link href="/" className="wordmark">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.svg" alt="" width={34} height={34} />Thin Ice
          </Link>
          <nav aria-label="Main"><Link href="/">Check a message</Link><Link href="/reports">Reported scams</Link></nav>
        </header>
        {children}
        <footer className="foot">
          <p>Thin Ice can be wrong. If money is involved, ask the project through its own website before you act.</p>
          <p>Built for CLAY Hackathon III. Not affiliated with any project named here.</p>
        </footer>
      </body>
    </html>
  );
}
