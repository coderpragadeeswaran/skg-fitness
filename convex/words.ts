/* Names and posts are checked on the server, because a phone can send anything. */
const NAME = 14;
const TEXT = 180;

/** A username: small letters and numbers of any language, 3 to 20. "Praga 45!" becomes praga45. The same rule runs on the phone while you type. */
export const cleanHandle = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '').slice(0, 20);
export const isHandle = (handle: string) => handle.length >= 3 && handle === cleanHandle(handle);

export const cleanName = (name: string) => name.replace(/[<>&"'{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME) || 'Someone';

/** No links, no phone numbers, no mail addresses: strangers read this. '' = not allowed. */
export function cleanText(text: string): string {
  const t = text.replace(/\s+/g, ' ').trim().slice(0, TEXT);
  if (/https?:|www\.|\S+@\S+|\.(com|net|org|io|in|me)\b/i.test(t)) return '';
  if (/(\+?\d[\s-]?){8,}/.test(t)) return '';
  return t;
}

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // without the ones that look alike
export const newCode = () => Array.from({ length: 5 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
