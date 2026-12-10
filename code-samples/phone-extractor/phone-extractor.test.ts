/**
 * Regression tests for the phone extractor, copied from ScaleVisibility's
 * private test file (src/lib/engine/sanity.test.ts). The first two tests were
 * added with the fix in commit e3d9871; the third is adapted from an earlier
 * test in that file so it calls `phonesIn` directly. Phone numbers, element
 * ids and the ZIP are fictional stand-ins for the real values in the private
 * tests.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { phoneKeysInPage, phonesIn, zipsInPage } from "./phone-extractor.ts";

test("page extraction reads tel: links, dotted and spaced forms, and ignores long digit runs", () => {
  const keys = phoneKeysInPage(
    '<script>var id="19998887777";</script><a href="tel:+17145550142">call</a> 800.555.0199 and (919) 555 0175',
  );
  assert.ok(keys.has("7145550142"));
  assert.ok(keys.has("8005550199"));
  assert.ok(keys.has("9195550175"));
  assert.equal(keys.has("9998887777"), false, "script contents must not count");
  assert.deepEqual([...zipsInPage("<p>Springfield, IL 62701</p><style>.a{width:12345px}</style>")], ["62701"]);
});

test("page extraction does not invent numbers by gluing unrelated digit runs", () => {
  // The first version stripped every separator from raw markup and read
  // 10-digit runs, inventing 454 "phones" on one WordPress homepage.
  const junk = '<div data-id="2840193756"><li id="28401937542840193755">x</li></div><p>Est. 2019, 4,500 clients</p>';
  assert.deepEqual([...phoneKeysInPage(junk)], []);
  // Real forms still read, including a tel: href inside markup.
  const real = phoneKeysInPage('<a href="tel:+1 (800) 555-0199">call</a><p>or 714.555.0142</p>');
  assert.deepEqual([...real].sort(), ["7145550142", "8005550199"]);
  // Tag contents never count as ZIPs.
  assert.deepEqual([...zipsInPage('<div class="w-12345"><span>Springfield, IL 62701</span></div>')], ["62701"]);
});

test("phone extraction ignores years, dollar figures and short numbers", () => {
  assert.deepEqual(
    phonesIn("Founded in 2019, fees from $2,400 to $8,000 per year. Reach them at (919) 555-0175."),
    ["9195550175"],
  );
});
