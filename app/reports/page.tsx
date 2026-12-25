import type { Metadata } from 'next';
import { LazyReports } from '@/components/LazyReports';
export const metadata: Metadata = { title: 'Reported scams | Thin Ice' };
export default function Page() {
  return <main className="land page"><h1>Reported scams</h1>
    <p className="intro">People who received these messages reported them on Sui. Anyone can read the list, and nobody can quietly remove an entry.</p><LazyReports /></main>;
}
