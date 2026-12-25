import type { Metadata } from 'next';
import { LazySetup } from '@/components/LazySetup';
export const metadata: Metadata = { title: 'Set up reporting | Thin Ice', robots: { index: false } };
export default function Page() {
  return <main className="land page"><h1>Set up reporting</h1>
    <p className="intro">For whoever runs this site. Publishing the contract once turns on the shared scam list.</p><LazySetup /></main>;
}
