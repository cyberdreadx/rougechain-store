import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url), "utf8");
const APP = "https://store.steampowered.com/app/5861490/Gltch_Runner/";

/** Runs store.js with one [data-steam] link on the page and returns that link. */
function link(steam) {
  const el = () => ({ querySelector: el, querySelectorAll: () => [], addEventListener() {}, appendChild() {}, setAttribute() {}, classList: { toggle() {} } });
  const a = { hidden: true, getAttribute: () => "gltch-runner" };
  const document = { head: el(), body: el(), documentElement: el(), createElement: el, getElementById: () => null, addEventListener() {}, querySelectorAll: (s) => (s === "[data-steam]" ? [a] : []) };
  vm.runInNewContext(read("store.js"), { window: { STORE: { steam } }, document, URL, localStorage: { getItem: () => null, setItem() {} } });
  return a;
}

test("the Steam link says Wishlist until release, then Buy", () => {
  for (const [released, text] of [[false, "Wishlist on Steam"], [true, "Buy on Steam"]]) {
    const a = link({ "gltch-runner": { url: APP, released } });
    assert.deepEqual([a.hidden, a.href, a.textContent], [false, APP, text]);
  }
});

test("without a Steam app page the link stays hidden", () => {
  for (const url of [undefined, "", "javascript:alert(1)", "http://store.steampowered.com/app/1/", "https://store.steampowered.com.evil.test/app/1/", "https://store.steampowered.com/"]) {
    const a = link({ "gltch-runner": { url } });
    assert.ok(a.hidden && !a.href, String(url));
  }
  assert.ok(link(undefined).hidden);
});

test("the checked-in config points at Gltch Runner's Steam page", () => {
  const sandbox = { window: {} };
  vm.runInNewContext(read("store-config.js"), sandbox);
  assert.equal(sandbox.window.STORE.steam["gltch-runner"].url, APP);
});
