import { Checker } from '@/components/Checker';

export default function Home() {
  return (
    <main>
      <Checker />
      <section className="land plain">
        <h2>What happens to your message</h2>
        <dl className="facts">
          <div><dt>Recovery phrases stop here</dt><dd>If you paste one by accident, your browser catches it and sends nothing.</dd></div>
          <div><dt>Screenshots stay on your device</dt><dd>The picture is read in your browser. Only the text you see in the box gets checked.</dd></div>
          <div><dt>Links are never opened</dt><dd>Thin Ice looks at how an address is written, not at the page behind it.</dd></div>
          <div><dt>The text goes to an AI service</dt><dd>It is judged there, and Thin Ice does not save the message. The AI provider may keep it under its own terms. It becomes public only if you report it, after you see exactly what will be shared.</dd></div>
        </dl>
      </section>
    </main>
  );
}
