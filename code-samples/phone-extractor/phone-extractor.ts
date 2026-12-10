/**
 * Phone (and ZIP) extraction from a business's own web pages.
 *
 * Copied from ScaleVisibility's private repository (src/lib/engine/sanity.ts,
 * commit e3d9871, Sept 12, 2026). In the app, the pre-delivery report check
 * fetches a business's homepage and contact/about pages and uses these
 * functions to decide whether a phone number an AI assistant gave for the
 * business actually appears on the business's own site.
 *
 * The functions below are unchanged from the private file, except that
 * `phonesIn` is exported here so it can be tested on its own, and an example
 * phone number in a comment is now a fictional one.
 */

/** Normalize a phone to its last 10 digits so formatting never matters. */
export function phoneKey(s: string): string {
  const d = s.replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : d;
}

/** Every phone-shaped number in a piece of text, normalized. Requires a
 * separator-structured 10-digit form so a bare "2026" or a dollar figure is
 * never mistaken for a phone. */
export function phonesIn(text: string): string[] {
  const re = /(?:\+?1[\s.-]*)?\(?\b\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{4}\b/g;
  const found = new Set<string>();
  for (const m of text.match(re) ?? []) {
    const k = phoneKey(m);
    if (k.length === 10) found.add(k);
  }
  return [...found];
}

/**
 * Pull every phone-shaped number out of a page as last-10-digit keys.
 * Separate from `phonesIn`, which reads prose: a page puts numbers in
 * `tel:+17145550142` and in markup, so this strips scripts and styles, drops
 * the characters that appear INSIDE a number, and then reads digit runs.
 */
export function phoneKeysInPage(html: string): Set<string> {
  const out = new Set<string>();
  const noCode = html.replace(/<script\b[\s\S]*?<\/script>/gi, " ").replace(/<style\b[\s\S]*?<\/style>/gi, " ");
  // `tel:` hrefs first — they are the most reliable place a number lives, and
  // they are inside markup, which the tag strip below would discard.
  for (const m of noCode.matchAll(/tel:\+?([0-9().\s-]{7,24})/gi)) {
    const k = phoneKey(m[1]);
    if (k.length === 10) out.add(k);
  }
  // Then the visible text, read with the SAME separator-structured pattern the
  // transcripts get. An earlier version stripped every separator from the raw
  // markup and read 10-digit runs, which glued unrelated ids together and
  // invented 454 "phone numbers" on one WordPress homepage — any one of which
  // could have coincidentally matched a real value and cleared a true finding.
  for (const k of phonesIn(noCode.replace(/<[^>]+>/g, " "))) out.add(k);
  return out;
}

/** Every 5-digit ZIP in a page's visible text (tags stripped, so element ids,
 * dimensions and hex-ish attribute values never count). */
export function zipsInPage(html: string): Set<string> {
  const text = html
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  return new Set(text.match(/\b\d{5}\b/g) ?? []);
}
