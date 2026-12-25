import type { Metadata } from 'next';
import { LazySetup } from '@/components/LazySetup';
export const metadata: Metadata = { title: 'Set up | Thin Ice', robots: { index: false } };
export default function Page() {
  return <main className="land page"><h1>Open the court office</h1>
    <p className="intro">For whoever runs this site. Four steps, once, and visitors can file cases on Sui without a wallet.</p><LazySetup /></main>;
}
