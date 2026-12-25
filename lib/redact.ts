import { findLinks } from './links';

/** Removes personal details before a message is made public. */
export function redact(message: string): string {
  let text = message;
  // Keep the scam's domain, drop the path: it can carry a personal token.
  for (const link of findLinks(message).sort((a, b) => b.span[0] - a.span[0]))
    text = `${text.slice(0, link.span[0])}[link: ${link.host.replaceAll('.', '[.]')}]${text.slice(link.span[1])}`;
  return text
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[email]')
    .replace(/@\w{2,}/g, '[handle]')
    .replace(/0x[0-9a-fA-F]{8,}/g, '[address]')
    .replace(/\+?\d[\d\s().-]{7,}\d/g, '[number]')
    .replace(/^(\s*(?:hi|hello|hey|dear|gm|good (?:morning|afternoon|evening))[ ,]+)(?!there|all|everyone|user|friend|customer|sir|madam|team|holder)(\p{Lu}[\p{L}'-]+)/iu, '$1[name]')
    .slice(0, 2000);
}
