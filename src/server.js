"use strict";
/* ChainlyGo demo API: quote, virtual waiting list, bookings. In-memory, demo only. */
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { quote, WaitingList, CATEGORIES, ADDONS } = require("./go");

const wl = new WaitingList({ capacity: Number(process.env.QUEUE_CAPACITY || 50) });
const bookings = [];
function json(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json" });
  res.end(JSON.stringify(obj));
}
function body(req) {
  return new Promise((resolve) => {
    let d = "";
    req.on("data", (c) => (d += c));
    req.on("end", () => { try { resolve(JSON.parse(d || "{}")); } catch { resolve({}); } });
  });
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/api/health") return json(res, 200, { ok: true, app: "ChainlyGo", queue: wl.status() });
  if (url.pathname === "/api/categories") return json(res, 200, { categories: CATEGORIES, addons: ADDONS });
  if (url.pathname === "/api/quote" && req.method === "POST") {
    try { return json(res, 200, quote(await body(req))); }
    catch (e) { return json(res, 400, { error: e.message }); }
  }
  if (url.pathname === "/api/queue/join" && req.method === "POST") {
    const b = await body(req);
    if (!b.id) return json(res, 400, { error: "id wajib" });
    return json(res, 200, wl.join(String(b.id)));
  }
  if (url.pathname === "/api/queue/leave" && req.method === "POST") {
    const b = await body(req); wl.leave(String(b.id || ""));
    return json(res, 200, wl.status());
  }
  if (url.pathname === "/api/queue/status") return json(res, 200, wl.status());
  if (url.pathname === "/api/bookings" && req.method === "POST") {
    const b = await body(req);
    const booking = { id: "BK" + Date.now().toString(36), status: "aktif", ...b };
    bookings.unshift(booking);
    return json(res, 201, booking);
  }
  if (url.pathname === "/api/bookings") return json(res, 200, { bookings });
  const file = path.join(__dirname, "..", "public", "index.html");
  fs.readFile(file, (err, data) => {
    if (err) return json(res, 404, { error: "not found" });
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(data);
  });
});
if (require.main === module) {
  const port = Number(process.env.PORT || 4173);
  server.listen(port, () => console.log("ChainlyGo demo di http://localhost:" + port));
}
module.exports = server;
