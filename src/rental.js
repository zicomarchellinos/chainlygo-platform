"use strict";
/* ChainlyGo Rental — logika murni (dipakai API chainlygo-platform). */
const CATEGORIES = ["mobil", "motor", "ps5", "ps4", "iphone"];
const ADDONS = {
  mobil: { driver: { name: "Sopir berpengalaman", price: 200000, perDay: true },
           insurance: { name: "Asuransi all-risk", price: 50000, perDay: true },
           delivery: { name: "Antar-jemput unit", price: 75000, perDay: false } },
  motor: { insurance: { name: "Asuransi kecelakaan", price: 15000, perDay: true },
           delivery: { name: "Antar-jemput unit", price: 30000, perDay: false },
           topbox: { name: "Box + helm tambahan", price: 10000, perDay: true } },
  ps5: { games: { name: "Bundle 5 game AAA terbaru", price: 30000, perDay: true },
         stick: { name: "Stick tambahan", price: 20000, perDay: true },
         delivery: { name: "Antar-jemput unit", price: 25000, perDay: false } },
  ps4: { games: { name: "Bundle 5 game AAA", price: 20000, perDay: true },
         stick: { name: "Stick tambahan", price: 15000, perDay: true },
         delivery: { name: "Antar-jemput unit", price: 25000, perDay: false } },
  iphone: { insurance: { name: "Proteksi layar & kerusakan", price: 25000, perDay: true },
            tripod: { name: "Tripod + mic konten", price: 20000, perDay: true },
            delivery: { name: "Antar-jemput unit", price: 25000, perDay: false } },
};
function quote(item, days, addonIds = []) {
  if (!item || !CATEGORIES.includes(item.cat)) throw new Error("kategori tidak valid");
  days = Math.max(1, Math.floor(days) || 1);
  const rent = item.price * days;
  const rate = days >= 30 ? 0.30 : days >= 7 ? 0.15 : 0;
  const discount = Math.round(rent * rate);
  const addList = addonIds.map((id) => {
    const a = (ADDONS[item.cat] || {})[id];
    if (!a) throw new Error("tambahan tidak dikenal: " + id);
    return { id, name: a.name, amount: a.perDay ? a.price * days : a.price };
  });
  const addons = addList.reduce((s, a) => s + a.amount, 0);
  const total = rent - discount + addons;
  return { days, rent, discount, rentAfter: rent - discount, addons, addList,
           total, deposit: item.deposit, grand: total + item.deposit };
}
function lateFee(item, lateDays) {
  return Math.round(item.price * 1.5 * Math.max(0, Math.floor(lateDays) || 0));
}
function settleReturn(booking, item, { lateDays = 0, damage = 0 } = {}) {
  const fee = lateFee(item, lateDays);
  const deduct = Math.min(booking.deposit, fee + Math.max(0, damage));
  return { lateFee: fee, damage: Math.max(0, damage),
           refund: booking.deposit - deduct,
           extraCharge: Math.max(0, fee + Math.max(0, damage) - booking.deposit) };
}
function pointsDiscount(points, rentTotal) {
  return Math.min(Math.floor(points / 100) * 1000, Math.round(rentTotal * 0.2 / 1000) * 1000);
}
module.exports = { CATEGORIES, ADDONS, quote, lateFee, settleReturn, pointsDiscount };
