import type { Metadata } from 'next';
import { LazyCases } from '@/components/LazyCases';
export const metadata: Metadata = { title: 'Case files | Thin Ice' };
export default function Page() {
  return <main className="land page"><h1>Case files</h1>
    <p className="intro">Scam DMs that people took to court. They are kept on Sui, where anyone can vote and nobody can make a case disappear, not even the scammer’s lawyer.</p><LazyCases /></main>;
}
