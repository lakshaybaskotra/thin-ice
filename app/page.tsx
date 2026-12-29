import Link from 'next/link';
import { Checker } from '@/components/Checker';

export default function Home() {
  return (
    <main>
      <Checker />
      <section className="land plain duty">
        <div><h2>You have been called for Jury Duty</h2><p>Five messages a day. Some are scams, some are just your friends. It takes a minute, and it is good practice.</p></div>
        <Link href="/jury" className="primary">Report for duty</Link>
      </section>
      <section className="land plain">
        <h2>What the court checks</h2>
        <dl className="facts">
          <div><dt>Over 50,000 known scam sites</dt><dd>Every link is checked against the scam list that Mysten Labs keeps for Sui wallets, so a fake site is caught even when the message sounds friendly.</dd></div>
          <div><dt>Strange tokens and NFTs</dt><dd>Got a “reward” you never asked for? Copy its type from your wallet or a Sui explorer and paste it here. It is checked against tens of thousands of known scam tokens and NFTs, and the court reads what an unknown token says about itself.</dd></div>
          <div><dt>The words themselves</dt><dd>AI reads what the message wants from you, and hard rules catch the worst tricks, like asking for your recovery phrase.</dd></div>
          <div><dt>Keep it on your phone</dt><dd>On Android, open this site in Chrome and choose Add to Home screen. Thin Ice then shows up when you tap Share on a message in Telegram, WhatsApp or X, so you can check it in one tap.</dd></div>
        </dl>
      </section>
      <section className="land plain">
        <h2>Rules of this court</h2>
        <dl className="facts">
          <div><dt>We never see your recovery phrase</dt><dd>If you paste one by accident, your browser catches it and sends nothing. Then it judges you a little.</dd></div>
          <div><dt>Screenshots stay on your device</dt><dd>The picture is read in your browser. Only the text you see in the box goes to court.</dd></div>
          <div><dt>Links are never opened</dt><dd>The court looks at how an address is written and checks it against the scam list. It does not go to the crime scene.</dd></div>
          <div><dt>The text goes to an AI service</dt><dd>Thin Ice does not save your message, but the AI provider may keep it under its own terms. It becomes public only if you file the case, after you see exactly what will be shared.</dd></div>
        </dl>
      </section>
    </main>
  );
}
