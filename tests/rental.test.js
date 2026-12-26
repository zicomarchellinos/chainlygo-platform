"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { quote, lateFee, settleReturn, pointsDiscount } = require("../src/rental");

const avanza = { cat: "mobil", price: 350000, deposit: 1000000 };
const ps5 = { cat: "ps5", price: 100000, deposit: 1000000 };

test("quote harian + sopir + deposit", () => {
  const q = quote(avanza, 2, ["driver"]);
  assert.equal(q.rent, 700000);
  assert.equal(q.addons, 400000);
  assert.equal(q.total, 1100000);
  assert.equal(q.grand, 2100000);
});
test("diskon mingguan 15% dan bulanan 30%", () => {
  assert.equal(quote(ps5, 7).rentAfter, 595000);
  assert.equal(quote(ps5, 30).rentAfter, 2100000);
});
test("addon sekali bayar tidak dikali hari", () => {
  assert.equal(quote(avanza, 3, ["delivery"]).addons, 75000);
});
test("denda telat 150% harga harian", () => {
  assert.equal(lateFee(avanza, 2), 1050000);
  assert.equal(lateFee(avanza, 0), 0);
});
test("pengembalian tepat waktu deposit kembali penuh", () => {
  const s = settleReturn({ deposit: 1000000 }, avanza, {});
  assert.equal(s.refund, 1000000);
  assert.equal(s.extraCharge, 0);
});
test("telat + kerusakan memotong deposit, kelebihan ditagih", () => {
  const s = settleReturn({ deposit: 1000000 }, avanza, { lateDays: 1, damage: 600000 });
  assert.equal(s.lateFee, 525000);
  assert.equal(s.refund, 0);
  assert.equal(s.extraCharge, 125000);
});
test("tukar poin maks 20% biaya sewa", () => {
  assert.equal(pointsDiscount(100000, 500000), 100000);
  assert.equal(pointsDiscount(500, 500000), 5000);
});
test("kategori tidak valid ditolak", () => {
  assert.throws(() => quote({ cat: "kapal", price: 1, deposit: 0 }, 1));
});
