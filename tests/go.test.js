"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { quote, WaitingList, CATEGORIES } = require("../src/go");

test("categories include rental", () => {
  assert.deepStrictEqual(CATEGORIES, ["pesawat", "hotel", "kereta", "bioskop", "kapal", "konser", "rental"]);
});
test("quote exact with bundle promo points", () => {
  const q = quote({ unitPrice: 500000, qty: 2, cat: "bioskop", addonIds: ["vipcouple"], promo: "TIKET10", pointsUse: 1000, pointsBalance: 5000 });
  assert.strictEqual(q.base, 1000000);
  assert.strictEqual(q.addonTotal, 180000);
  assert.strictEqual(q.subtotal, 1180000);
  assert.strictEqual(q.tax, 129800);
  assert.strictEqual(q.discount, 118000);
  assert.strictEqual(q.pointsValue, 10000);
  assert.strictEqual(q.total, 1180000 + 129800 + 7500 - 118000 - 10000);
});
test("rental bundle vip couple exact", () => {
  const q = quote({ unitPrice: 700000, qty: 1, cat: "rental", addonIds: ["vipcouple", "antar"] });
  assert.strictEqual(q.addonTotal, 700000);
  assert.strictEqual(q.total, 1400000 + 154000 + 7500);
});
test("points capped by balance and total", () => {
  const q = quote({ unitPrice: 35000, qty: 1, cat: "bioskop", pointsUse: 999999, pointsBalance: 200 });
  assert.strictEqual(q.pointsUse, 200);
});
test("unknown category rejected", () => {
  assert.throws(() => quote({ unitPrice: 1, cat: "roket" }));
});
test("waiting list admits in order up to capacity", () => {
  const wl = new WaitingList({ capacity: 2, slotMs: 60000 });
  assert.strictEqual(wl.join("a").status, "admitted");
  assert.strictEqual(wl.join("b").status, "admitted");
  const c = wl.join("c");
  assert.strictEqual(c.status, "waiting");
  assert.strictEqual(c.position, 1);
  wl.leave("a");
  assert.strictEqual(wl.join("c").status, "admitted");
});
test("slot expires and next in queue admitted", () => {
  let t = 1000;
  const wl = new WaitingList({ capacity: 1, slotMs: 5000, now: () => t });
  assert.strictEqual(wl.join("a").status, "admitted");
  assert.strictEqual(wl.join("b").status, "waiting");
  t += 6000;
  assert.strictEqual(wl.join("b").status, "admitted");
});
test("status reports waiting and active", () => {
  const wl = new WaitingList({ capacity: 1 });
  wl.join("a"); wl.join("b");
  assert.deepStrictEqual(wl.status(), { waiting: 1, active: 1, capacity: 1 });
});
const { protectionFee, roundUpDonation, installment, bestVoucher } = require("../src/go");
test("checkout8 proteksi dan round-up exact", () => {
  assert.strictEqual(protectionFee(500000), 15000);
  assert.strictEqual(protectionFee(1000000), 30000);
  assert.strictEqual(roundUpDonation(527500), 500);
  assert.strictEqual(roundUpDonation(528000), 0);
});
test("checkout8 cicilan 3/6/12 exact", () => {
  assert.deepStrictEqual(installment(528000, 12), { tenor: 12, rate: 0.01, total: 591360, monthly: 49280, interest: 63360 });
  assert.strictEqual(installment(300000, 3).monthly, 100000);
  assert.strictEqual(installment(300000, 6).total, 309000);
});
test("checkout8 voucher terbaik", () => {
  const now = Date.now();
  const vs = [
    { code: "A", type: "nominal", value: 10000, minSpend: 0, cats: [], status: "available", expiresAt: now + 1000 },
    { code: "B", type: "nominal", value: 50000, minSpend: 0, cats: [], status: "available", expiresAt: now + 1000 },
  ];
  assert.strictEqual(bestVoucher(vs, "pesawat", 500000, now).voucher.code, "B");
});
