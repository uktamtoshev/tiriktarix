import type { NextConfig } from "next";

// api.ts dagi bilan bir xil qoida: standart qiymat — ishlab chiqarish manzili,
// lokal qiymat esa `.env.development` dan keladi (uni `next dev` o'zi o'qiydi).
const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "https://api.tiriktarix.uz";

const nextConfig: NextConfig = {
  // «X-Powered-By: Next.js» sarlavhasi berilmasin — texnologiyani tashqariga oshkor qilmaydi
  poweredByHeader: false,
  /**
   * Metodist yuklagan portretlar BACKEND papkasida yotadi va u yerdan
   * beriladi. Ularni to'g'ridan-to'g'ri 8080-portdan olish noqulay bo'lardi:
   * `next/image` uchun har bir tashqi host `remotePatterns` ga yozilishi kerak,
   * host esa muhitga qarab o'zgaradi (lokal, staging, ishlab chiqarish).
   *
   * Shuning uchun `/uploads/**` frontend orqali o'tkaziladi. Natijada
   * komponentlar oddiy `/uploads/x.png` manzilini ishlatadi — xuddi o'z
   * papkasidagi `/portretlar/…` kabi — va hech qayerda hostni bilish shart emas.
   */
  async rewrites() {
    return [
      {
        source: "/uploads/:path*",
        destination: `${API_URL}/uploads/:path*`,
      },
    ];
  },

  /**
   * PWA (B38). Service worker fayli HECH QACHON keshlanmasin: aks holda
   * deploydan keyin telefonlar eski sw.js ni ushlab, yangi versiyani
   * ko'rmay qoladi. Agar Next oldida nginx turgan bo'lsa — o'sha yerda ham
   * `/sw.js` uchun no-cache qo'ying (nginx oldida bo'lsa — o'sha yerda ham
   * sw.js keshlanmasin).
   */
  async headers() {
    return [
      {
        // Xavfsizlik sarlavhalari. To'liq CSP (script-src) ataylab qo'yilmagan:
        // sayt inline skript va 3D ishlatadi, qat'iy qoida uni buzardi.
        // frame-ancestors — kliklash o'g'irligidan (iframe) himoya.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), geolocation=(), microphone=(self)",
          },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'",
          },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        source: "/manifest.webmanifest",
        headers: [{ key: "Content-Type", value: "application/manifest+json" }],
      },
    ];
  },
};

export default nextConfig;
