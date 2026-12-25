import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import '@fontsource/overpass/700.css';
import '@fontsource/overpass/900.css';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Thin Ice: put scam DMs on trial',
  description: 'Paste a suspicious crypto DM. AI checks if it is a scam, and a penguin judge hands down the sentence.',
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
          <nav aria-label="Main"><Link href="/">Start a trial</Link><Link href="/jury">Jury Duty</Link><Link href="/cases">Case files</Link></nav>
        </header>
        {children}
        <footer className="foot">
          <p>The sentences are jokes. The scam check is real, but it can be wrong. If money is involved, ask the project through its own website before you act.</p>
          <p>Built for CLAY Hackathon III. Not affiliated with any project named here.</p>
        </footer>
      </body>
    </html>
  );
}
