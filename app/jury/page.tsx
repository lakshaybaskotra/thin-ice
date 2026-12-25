import type { Metadata } from 'next';
import { LazyJury } from '@/components/LazyJury';
export const metadata: Metadata = { title: 'Jury Duty | Thin Ice', description: 'Five messages a day. Can you spot the scams?' };
export default function Page() {
  return <main className="land page"><h1>Jury Duty</h1>
    <p className="intro">Five messages, new every day, the same for everyone. Decide which ones are scams before one finds you for real.</p><LazyJury /></main>;
}
