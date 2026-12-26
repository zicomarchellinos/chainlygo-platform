"use strict";
/* ChainlyGo core logic: pricing, promo, points, virtual queue, bundles. Demo only. */
const CATEGORIES = ["pesawat", "hotel", "kereta", "bioskop", "kapal", "konser", "rental"];
const PROMOS = {
  TIKET10: { pct: 10, max: 150000 },
  LIBURAN: { pct: 15, max: 300000 },
  CHAINLY: { pct: 5, max: 75000 },
};
const ADDONS = {
  pesawat: [
    { id: "meal", price: 65000, was: 89000 },
    { id: "bagasi", price: 180000, was: 240000 },
    { id: "asuransi", price: 49000, was: 75000 },
    { id: "jemput", price: 150000, was: 210000 },
    { id: "vipcouple", price: 850000, was: 1250000 },
  ],
  hotel: [
    { id: "sarapan", price: 120000, was: 180000 },
    { id: "spa", price: 350000, was: 500000 },
    { id: "late", price: 150000, was: 250000 },
    { id: "jemput", price: 175000, was: 250000 },
    { id: "vipcouple", price: 950000, was: 1450000 },
  ],
  kereta: [
    { id: "makan", price: 45000, was: 65000 },
    { id: "snack", price: 25000, was: 38000 },
    { id: "asuransi", price: 15000, was: 25000 },
    { id: "vipcouple", price: 420000, was: 620000 },
  ],
  bioskop: [
    { id: "popcorn", price: 55000, was: 75000 },
    { id: "combo", price: 110000, was: 155000 },
    { id: "vipcouple", price: 180000, was: 260000 },
  ],
  kapal: [
    { id: "makan", price: 95000, was: 140000 },
    { id: "snack", price: 40000, was: 60000 },
    { id: "vipcouple", price: 780000, was: 1150000 },
  ],
  konser: [
    { id: "snack", price: 60000, was: 85000 },
    { id: "merch", price: 220000, was: 300000 },
    { id: "vipcouple", price: 1500000, was: 2200000 },
  ],
  rental: [
    { id: "sopir", price: 200000, was: 300000 },
    { id: "antar", price: 50000, was: 80000 },
    { id: "asuransi", price: 75000, was: 120000 },
    { id: "makan", price: 60000, was: 90000 },
    { id: "vipcouple", price: 650000, was: 950000 },
  ],
};
function quote({ unitPrice, qty = 1, cat, addonIds = [], promo = "", pointsUse = 0, pointsBalance = 0 }) {
  if (!CATEGORIES.includes(cat)) throw new Error("kategori tidak dikenal");
  const base = unitPrice * qty;
  const addons = (ADDONS[cat] || []).filter((a) => addonIds.includes(a.id));
  const addonTotal = addons.reduce((s, a) => s + a.price, 0);
  const subtotal = base + addonTotal;
  const tax = Math.round(subtotal * 0.11);
  const fee = 7500;
  const p = PROMOS[String(promo).toUpperCase()];
  const discount = p ? Math.min(p.max, Math.round((subtotal * p.pct) / 100)) : 0;
  const maxPoints = Math.min(pointsBalance, Math.floor((subtotal + tax + fee - discount) / 10));
  const used = Math.max(0, Math.min(pointsUse, maxPoints));
  const total = Math.max(0, subtotal + tax + fee - discount - used * 10);
  return { base, addons, addonTotal, subtotal, tax, fee, discount, pointsUse: used, pointsValue: used * 10, total, pointsEarned: Math.floor(total / 10000) };
}
/* Virtual waiting list: admit in order, slot expires after slotMs. */
class WaitingList {
  constructor({ capacity = 50, slotMs = 5 * 60 * 1000, now = () => Date.now() } = {}) {
    this.capacity = capacity; this.slotMs = slotMs; this.now = now;
    this.queue = []; this.active = new Map(); this.seq = 0;
  }
  join(id) {
    if (this.active.has(id)) return { status: "admitted", position: 0, slotEnds: this.active.get(id) };
    let i = this.queue.indexOf(id);
    if (i === -1) { this.queue.push(id); i = this.queue.length - 1; }
    this.pump();
    if (this.active.has(id)) return { status: "admitted", position: 0, slotEnds: this.active.get(id) };
    return { status: "waiting", position: this.queue.indexOf(id) + 1, ahead: this.queue.indexOf(id), etaSec: this.queue.indexOf(id) * 4 };
  }
  pump() {
    this.expire();
    while (this.active.size < this.capacity && this.queue.length) {
      const id = this.queue.shift();
      this.active.set(id, this.now() + this.slotMs);
    }
  }
  expire() {
    const t = this.now();
    for (const [id, ends] of this.active) if (ends <= t) this.active.delete(id);
  }
  leave(id) { this.queue = this.queue.filter((x) => x !== id); this.active.delete(id); this.pump(); }
  status() { this.expire(); return { waiting: this.queue.length, active: this.active.size, capacity: this.capacity }; }
}
module.exports = { CATEGORIES, PROMOS, ADDONS, quote, WaitingList };
/* Checkout 8 fitur: proteksi, round-up, cicilan kartu, voucher terbaik. */
function protectionFee(subtotal) { return Math.max(15000, Math.round(subtotal * 0.03)); }
function roundUpDonation(total) { return total > 0 ? (1000 - (total % 1000)) % 1000 : 0; }
function installment(total, tenor) {
  const rate = tenor === 3 ? 0 : tenor === 6 ? 0.005 : tenor === 12 ? 0.01 : null;
  if (rate === null) throw new Error("tenor harus 3, 6, atau 12");
  const instTotal = Math.round(total * (1 + rate * tenor));
  return { tenor, rate, total: instTotal, monthly: Math.ceil(instTotal / tenor), interest: instTotal - total };
}
function bestVoucher(vouchers, cat, subtotal, now = Date.now()) {
  let best = null, bestAmt = 0;
  for (const v of vouchers || []) {
    if (v.status !== "available" || v.expiresAt <= now) continue;
    if (v.minSpend && subtotal < v.minSpend) continue;
    if (v.cats && v.cats.length && !v.cats.includes(cat)) continue;
    const amt = v.type === "percent" ? Math.min(v.max || Infinity, Math.round(subtotal * v.value / 100)) : Math.min(v.value, subtotal);
    if (amt > bestAmt) { bestAmt = amt; best = v; }
  }
  return best ? { voucher: best, amount: bestAmt } : null;
}
module.exports.protectionFee = protectionFee;
module.exports.roundUpDonation = roundUpDonation;
module.exports.installment = installment;
module.exports.bestVoucher = bestVoucher;
