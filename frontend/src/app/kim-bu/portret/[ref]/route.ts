import { readFile } from "node:fs/promises";
import path from "node:path";

import { API_URL } from "@/lib/api";

const TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

/**
 * «Kim bu?» 4-maslahat: portret fayl nomi javob ismini ochib qo'yadi, shuning uchun brauzerga
 * faqat tasodifiy ishora beriladi, fayl esa shu yerda serverdan o'qiladi.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ ref: string }> }) {
  const { ref } = await ctx.params;
  if (!/^[0-9a-f]{24}$/.test(ref)) return new Response(null, { status: 404 });
  const res = await fetch(`${API_URL}/api/kimbu/portrait/${ref}`, { cache: "no-store" }).catch(() => null);
  if (!res || !res.ok) return new Response(null, { status: 404 });
  const { url } = (await res.json()) as { url?: string };
  // Faqat /portretlar/ ichidagi fayl: ".." yoki boshqa papka bo'lmasin.
  if (!url || !/^\/portretlar\/[A-Za-z0-9._-]+$/.test(url)) return new Response(null, { status: 404 });
  const type = TYPES[path.extname(url).toLowerCase()];
  if (!type) return new Response(null, { status: 404 });
  try {
    const bytes = await readFile(path.join(process.cwd(), "public", url));
    return new Response(new Uint8Array(bytes), {
      headers: { "Content-Type": type, "Cache-Control": "private, max-age=3600" },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
