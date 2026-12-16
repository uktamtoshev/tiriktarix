#!/usr/bin/env node
/**
 * JS byudjeti (W1.2, docs/wow_dizayn_rejasi.md, 1-qoida).
 *
 * `next build` dan KEYIN ishlaydi: har sahifa uchun birinchi yuklanishda
 * brauzer oladigan JS ni (umumiy rootMainFiles + layout va page entry
 * chunk'lari) gzip bilan o'lchaydi. Dangasa (lazy) yuklanadigan chunk'lar
 * — dynamic import, EraSceneLazy va h.k. — hisobga kirmaydi: ular birinchi
 * ekranni sekinlashtirmaydi.
 *
 *   npm run size                 — jadval + perf-budget.json bilan solishtirish
 *   npm run size -- --json       — mashina uchun JSON
 *   npm run size -- --baseline   — joriy o'lchamdan byudjet yozish (+15 kB)
 *
 * Byudjetdan oshsa — chiqish kodi 1.
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const NEXT = path.join(ROOT, ".next");
const SERVER_APP = path.join(NEXT, "server", "app");
const BUDGET_FILE = path.join(ROOT, "perf-budget.json");
/** Reja: har sahifaning JS i bazadan ko'pi bilan +15 kB gzip ga o'sishi mumkin. */
const HEADROOM_KB = 15;

const args = new Set(process.argv.slice(2));

if (!fs.existsSync(path.join(NEXT, "build-manifest.json"))) {
  console.error("`.next/build-manifest.json` yo'q — avval `npm run build` ni ishga tushiring.");
  process.exit(2);
}

const buildManifest = JSON.parse(fs.readFileSync(path.join(NEXT, "build-manifest.json"), "utf8"));
// polyfillFiles hisobga kirmaydi: ular `nomodule` bilan yuklanadi, zamonaviy brauzer ularni olmaydi
const rootFiles = buildManifest.rootMainFiles ?? [];

const gzCache = new Map();
function gzipSize(rel) {
  if (gzCache.has(rel)) return gzCache.get(rel);
  const file = path.join(NEXT, rel);
  const size = fs.existsSync(file) ? zlib.gzipSync(fs.readFileSync(file), { level: 9 }).length : 0;
  gzCache.set(rel, size);
  return size;
}

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.name.endsWith("_client-reference-manifest.js")) yield p;
  }
}

/** server/app/(shell)/qahramonlar/[slug]/page_client-reference-manifest.js → /qahramonlar/[slug] */
function routeOf(file) {
  const rel = path.relative(SERVER_APP, file).replace(/_client-reference-manifest\.js$/, "");
  if (!rel.endsWith("page")) return null;
  const parts = rel.split(path.sep).slice(0, -1).filter((s) => !/^\(.*\)$/.test(s));
  if (parts.some((s) => s.startsWith("_"))) return null; // _not-found, _global-error
  return "/" + parts.join("/");
}

function entryFiles(file) {
  const sandbox = { globalThis: {} };
  sandbox.globalThis.__RSC_MANIFEST = {};
  vm.runInNewContext(fs.readFileSync(file, "utf8"), sandbox);
  const files = new Set(rootFiles);
  for (const m of Object.values(sandbox.globalThis.__RSC_MANIFEST)) {
    for (const list of Object.values(m.entryJSFiles ?? {})) list.forEach((f) => files.add(f));
  }
  return [...files].filter((f) => f.endsWith(".js"));
}

const rows = [];
for (const file of walk(SERVER_APP)) {
  const route = routeOf(file);
  if (!route) continue;
  const bytes = entryFiles(file).reduce((sum, f) => sum + gzipSize(f), 0);
  rows.push({ route, kb: Math.round(bytes / 102.4) / 10 });
}
rows.sort((a, b) => a.route.localeCompare(b.route));

if (args.has("--baseline")) {
  const budget = {
    _comment:
      "W1.2: birinchi yuklanish JS, kB gzip. Qiymat = 16.12.2026 dagi o'lcham + " +
      HEADROOM_KB +
      " kB. Yangilash: `npm run size -- --baseline` (faqat ongli qaror bilan).",
    routes: Object.fromEntries(rows.map((r) => [r.route, Math.ceil(r.kb + HEADROOM_KB)])),
  };
  fs.writeFileSync(BUDGET_FILE, JSON.stringify(budget, null, 2) + "\n");
  console.log(`perf-budget.json yozildi: ${rows.length} ta sahifa.`);
  process.exit(0);
}

const budget = fs.existsSync(BUDGET_FILE) ? JSON.parse(fs.readFileSync(BUDGET_FILE, "utf8")).routes : {};
let failed = 0;
for (const r of rows) {
  r.budget = budget[r.route] ?? null;
  r.over = r.budget !== null && r.kb > r.budget;
  if (r.over) failed++;
}

if (args.has("--json")) {
  console.log(JSON.stringify(rows, null, 2));
} else {
  const w = Math.max(...rows.map((r) => r.route.length), 5);
  console.log(`${"Sahifa".padEnd(w)}  JS kB gz  Byudjet`);
  for (const r of rows) {
    const b = r.budget === null ? "—" : String(r.budget);
    console.log(`${r.route.padEnd(w)}  ${String(r.kb).padStart(8)}  ${b.padStart(7)}${r.over ? "  ✗ OSHDI" : ""}`);
  }
  const missing = rows.filter((r) => r.budget === null).length;
  if (missing) console.log(`\nByudjeti yo'q sahifalar: ${missing} (yangi sahifa bo'lsa — perf-budget.json ga qo'shing).`);
}

if (failed) {
  console.error(`\n${failed} ta sahifa byudjetdan oshdi.`);
  process.exit(1);
}
