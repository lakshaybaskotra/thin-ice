import type { Metadata } from 'next';
import Link from 'next/link';
export const metadata: Metadata = { title: 'First aid | Thin Ice', description: 'What to do right now if you clicked, signed, shared or sent something to a crypto scammer.' };

const CASES: { id: string; title: string; steps: string[] }[] = [
  { id: 'phrase', title: 'I shared my recovery phrase or private key', steps: [
    'Move now, tidy up later. The scammer can empty this wallet at any moment.',
    'Create a brand-new wallet with a new recovery phrase, in an app you download from its official website or app store. Importing the old phrase somewhere else does not help.',
    'Send everything that is left to the new address. Start with what is worth the most, and remember NFTs, staked SUI and money inside apps.',
    'Never use the old wallet again, on any network. The phrase stays unsafe forever.'] },
  { id: 'signed', title: 'I connected my wallet or approved something', steps: [
    'Do not approve anything else, even if a pop-up says it will undo the problem.',
    'Look up your address on suiscan.xyz and check the latest transactions, so you know what left and what is still there.',
    'If anything left that you did not expect, or you are not sure what you approved, move what remains to a brand-new wallet.',
    'Disconnect the site in your wallet’s settings. If you only connected and approved nothing, that is usually all you need.'] },
  { id: 'sent', title: 'I sent them money', steps: [
    'Stop paying. There is always one more fee, and none of them releases your money.',
    'A crypto transfer cannot be reversed. If you sent it from an exchange, contact that exchange now through its own app and ask if they can still stop it.',
    'If you paid by bank, card or UPI, call your bank right away. Speed matters most here.',
    'Save the proof before they delete it: screenshots, usernames, wallet addresses and transaction links.',
    'Report it using the links below.'] },
  { id: 'installed', title: 'I installed a file, ran a command or shared my screen', steps: [
    'Disconnect that device from the internet.',
    'From a different, clean device, create a new wallet and move your funds. Assume the old wallet is no longer private.',
    'From the clean device, change your passwords, starting with email, and sign out everywhere else.',
    'Run a full antivirus scan. To be sure, back up your files and reset the device before you use a wallet on it again.'] },
  { id: 'clicked', title: 'I only opened the link or replied', steps: [
    'Close the page. If you typed nothing, approved nothing and downloaded nothing, your wallet is most likely fine.',
    'Do not reply again. Any answer tells them your account is active.',
    'Block and report the sender where you got the message.'] },
];

export default function Page() {
  return (
    <main className="land page"><h1>First aid</h1>
      <p className="intro">No jokes on this page. Scams are built by people who do this all day, and falling for one can happen to anyone. Pick what happened and start at step one.</p>
      {CASES.map((c) => <details className="aid" key={c.id} id={c.id} name="aid"><summary>{c.title}</summary><ol>{c.steps.map((s) => <li key={s}>{s}</li>)}</ol></details>)}

      <h2>Watch out for the second scam</h2>
      <p>After a loss, “recovery experts” often appear and promise to get your money back for a fee. Treat every one of them as a scam, because paying them is how people lose money twice. <Link href="/">Put them on trial too.</Link></p>

      <h2>Where to report it</h2>
      <ul className="offices">
        <li><strong>India</strong> Call 1930 as soon as you can, or go to <a href="https://cybercrime.gov.in" target="_blank" rel="noreferrer">cybercrime.gov.in</a></li>
        <li><strong>United States</strong> <a href="https://www.ic3.gov" target="_blank" rel="noreferrer">ic3.gov</a>, run by the FBI</li>
        <li><strong>United Kingdom</strong> <a href="https://www.reportfraud.police.uk" target="_blank" rel="noreferrer">reportfraud.police.uk</a> or 0300 123 2040. In Scotland, call 101</li>
        <li><strong>Elsewhere</strong> Your local police. Ask for the cybercrime unit</li>
      </ul>
      <p className="note fine">This is general guidance and not legal or financial advice. Nobody from Thin Ice will ever message you.</p>
    </main>
  );
}
