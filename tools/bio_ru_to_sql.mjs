#!/usr/bin/env node
/**
 * Ajdodlar tarjimai holining RUSCHA matnini (biographies.ru.ts) SQL UPDATE larga aylantiradi.
 *
 * Bir martalik vosita (B44, V348): matn frontend faylidan bazaga ko'chirilgan, fayl esa o'chirilgan.
 * Skript migratsiyani QAYTA hosil qilish yoki tekshirish uchun qoldirilgan — fayl git tarixidan
 * tiklansa (`git show <commit>:frontend/src/lib/biographies.ru.ts > /tmp/bio.ts`) shu yo'l bilan ishlaydi.
 *
 * Ishlatish:
 *   node tools/bio_ru_to_sql.mjs [biographies.ru.ts yo'li] > natija.sql
 *
 * Matn DOIM dollar-qo'shtirnoqda ($bio$ ... $bio$, $sum$ ... $sum$) chiqadi va bir belgi ham
 * o'zgarmaydi. Matn ichida shu teglar uchrasa — skript to'xtaydi (migratsiya buzilmasin).
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const path = resolve(process.argv[2] ?? resolve(here, "../frontend/src/lib/biographies.ru.ts"));

let source;
try {
  source = readFileSync(path, "utf8");
} catch {
  console.error(`Fayl topilmadi: ${path}`);
  process.exit(1);
}

// Faqat ikkita jadval kerak: funksiyalar va import — keyingi qismi tashlanadi,
// TypeScript turlari oddiy JS ga aylantiriladi.
const cut = source.indexOf("/** Tarjimai hol matni. */");
let code = cut === -1 ? source : source.slice(0, cut);
code = code
  .replace(/^import .*$/gm, "")
  .replace("const BIO_RU: Record<string, string> =", "const BIO_RU =")
  .replace("const SUMMARY_RU: Record<string, string> =", "const SUMMARY_RU =");

const { BIO_RU, SUMMARY_RU } = new Function(`${code}\nreturn { BIO_RU, SUMMARY_RU };`)();

function dollar(tag, text, slug) {
  if (text.includes(`$${tag}$`)) {
    console.error(`"${slug}" matnida $${tag}$ uchradi — boshqa teg tanlang.`);
    process.exit(1);
  }
  return `$${tag}$${text}$${tag}$`;
}

const slugOk = (slug) => /^[a-z0-9-]+$/.test(slug);
const out = [];

for (const [slug, text] of Object.entries(BIO_RU)) {
  if (!slugOk(slug)) throw new Error(`Noto'g'ri slug: ${slug}`);
  out.push(`UPDATE heroes SET biography_ru = ${dollar("bio", text, slug)}\n WHERE slug = '${slug}';\n`);
}
for (const [slug, text] of Object.entries(SUMMARY_RU)) {
  if (!slugOk(slug)) throw new Error(`Noto'g'ri slug: ${slug}`);
  out.push(`UPDATE heroes SET summary_ru = ${dollar("sum", text, slug)}\n WHERE slug = '${slug}';\n`);
}

process.stdout.write(out.join("\n"));
console.error(`${Object.keys(BIO_RU).length} ta tarjimai hol, ${Object.keys(SUMMARY_RU).length} ta qisqacha ma'lumot.`);
