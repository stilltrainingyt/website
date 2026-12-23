// The share cards (step 32): the picture shown when a link to a page is posted on LinkedIn,
// WhatsApp and the like. `npm run cards` (share-cards.mjs) draws them into public/images/cards/,
// as the build has no browser to draw with. A card's name ends in a fingerprint of the words on
// it, so a page whose words changed never shows its old card: until it is drawn again the page
// names no picture, and the behaviour tests say so.
import crypto from 'node:crypto';
import fs from 'node:fs';

export const CARDS = 'public/images/cards';
export const CARD = { width: 1200, height: 630 };

export function cardName(address: string, title: string, description: string): string {
  const page = address.split('/').filter(Boolean).join('-') || 'home';
  return `${page}.${crypto.createHash('sha256').update(`${title}\n${description}`).digest('hex').slice(0, 8)}.png`;
}

// The card's address on the site, or nothing while it has not been drawn.
export function cardFor(address: string, title: string, description: string): string | undefined {
  const name = cardName(address, title, description);
  return fs.existsSync(`${CARDS}/${name}`) ? `/images/cards/${name}` : undefined;
}
