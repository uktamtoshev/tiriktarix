import type { Metadata, Viewport } from "next";
import { Inter, Cinzel, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Mascot from "@/components/Mascot";
import BottomNav from "@/components/BottomNav";
import InAppBrowserNotice from "@/components/InAppBrowserNotice";
import Footer from "@/components/Footer";
import SiteChrome from "@/components/SiteChrome";
import WelcomeCinematic from "@/components/WelcomeCinematic";
import PageTransition from "@/components/PageTransition";
import PwaRegister from "@/components/PwaRegister";
import InstallBanner from "@/components/InstallBanner";
import { LangProvider } from "@/lib/lang";
import { CountryProvider } from "@/lib/country";
import { LiteProvider } from "@/lib/lite";
import { LITE_BOOT_SCRIPT } from "@/lib/liteBoot";

/** Interfeys va matn — Inter (oʻzbek lotini uchun latin-ext). */
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
});

/**
 * Displey — Cinzel: rim monumental yozuvlari, «toshga oʻyilgan» taassurot.
 * Faqat ishlatilayotgan qalinliklar yuklanadi (600 va 700) — sust internetda
 * har bir ortiqcha shrift fayli sahifa ochilishini sekinlashtiradi.
 */
const cinzel = Cinzel({
  variable: "--font-cinzel",
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700"],
});

/**
 * Kirill sarlavhalar uchun — Cinzel kirillni bilmaydi, brauzer Georgia'ga
 * tushardi: uning қ/ҳ/ў dumchalari uzun, qo'shni harf va qator tagiga kirib
 * ketardi. Cormorant Garamond'da dumcha qisqa. Faqat kirill to'plami yuklanadi.
 */
const cormorantCyr = Cormorant_Garamond({
  variable: "--font-display-cyr",
  subsets: ["cyrillic", "cyrillic-ext"],
  weight: ["600", "700"],
  // Zaxira shrift butun Unicode'ni egallab, lotin harflarini Cinzel'dan tortib olardi.
  adjustFontFallback: false,
});

/** Qahramon iqtiboslari — Cormorant Garamond, faqat kursiv 400. */
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin", "latin-ext"],
  weight: ["400"],
  style: ["italic"],
});

/*
  Sarlavha va tavsif SERVERDA yoziladi, til tanlovi esa localStorage'da —
  server uni bilmaydi. Interfeys tili bitta — o'zbekcha, shuning uchun
  havola ulashilganda va qidiruv tizimida aynan shu matn ko'rinadi.
  Nom «Tirik tarix» — loyihaning o'z nomi, tarjima qilinmaydi.
*/
const TITLE = "Tirik tarix — Ajdodlar bilan gaplash";
const DESCRIPTION =
  "O'zbekiston tarixini jonli suhbatda o'rgan: ajdodlar bilan gaplash, tarixiy voqealar, davr xaritalari, hujjatli filmlar, sinovlar va xazina-kutubxona. Loyiha butunlay bepul.";

/**
 * Brauzer paneli rangi (zar) va qorong'i sxema — telefonda manzil satri sayt
 * rangida bo'ladi (PWA, B38). `viewport` metadatadan alohida eksport qilinadi.
 */
export const viewport: Viewport = {
  themeColor: "#c8a247",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  // Mobil (M3.1): sahifa iPhone «chelka»si va «uy» chizig'i ostigacha cho'ziladi —
  // qopqoq elementlar env(safe-area-inset-*) bilan surib qo'yiladi. Klaviatura
  // ochilganda Chrome sahifa balandligini kichraytiradi (yozuv maydoni ko'rinib turadi).
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "Tirik tarix",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Tirik tarix", statusBarStyle: "black-translucent" },
  icons: {
    icon: [{ url: "/logo/tirik-tarix-emblem-512.png", type: "image/png", sizes: "512x512" }],
    apple: "/logo/tirik-tarix-emblem-512.png",
  },
  // Havola ulashilganda logotip ko'rinadi — belgi va yozuv o'z krem fonida
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/logo/tirik-tarix-og.png", width: 1200, height: 630, alt: "Tirik tarix" }],
    locale: "uz_UZ",
    alternateLocale: ["ru_RU", "en_US"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/logo/tirik-tarix-og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    /*
      lang="uz" — interfeys tili. Saqlangan tanlov boshqacha bo'lsa,
      LangProvider birinchi chizilishdan keyin uni almashtiradi: localStorage
      ni render paytida o'qib bo'lmaydi, aks holda gidratatsiya buziladi.
    */
    <html
      lang="uz"
      className={`${inter.variable} ${cinzel.variable} ${cormorantCyr.variable} ${cormorant.variable} h-full antialiased`}
      // data-lite atributini brauzer gidratatsiyadan oldin qo'yadi (liteBoot) — bu kutilgan farq
      suppressHydrationWarning
    >
      <head>
        {/* Engil rejim birinchi kadrdan: LiteProvider keyin shu atributni idempotent qayta qo'yadi */}
        <script dangerouslySetInnerHTML={{ __html: LITE_BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-obsidian font-sans text-parchment">
        <LangProvider>
          <LiteProvider>
          <CountryProvider>
            {/* Service worker va «o'rnatish» voqealari (PWA, B38) — hech narsa chizmaydi */}
            <PwaRegister />
            {/* Sahifalar orasida qisqa girdob pardasi — bolalar qobig'ida ham,
                boshqaruv/o'qituvchi konturida ham (SiteChrome'dan tashqarida,
                shuning uchun ularda ham ishlaydi) */}
            <PageTransition />
            {/* Boshqaruv panelida (/admin) sayt qobig'i ko'rsatilmaydi */}
            <SiteChrome>
              <Header />
            </SiteChrome>
            <main className="flex-1">{children}</main>
            <SiteChrome milestones>
              <Mascot />
              <Footer />
              {/* Telefonda pastki panel (M4.2) — md dan keng ekranda chizilmaydi */}
              <BottomNav />
              {/* «Telefonga o'rnat» — faqat bolalar qobig'ida (/admin va /oqituvchi da yo'q) */}
              <InstallBanner />
              {/* Telegram/Instagram ichidagi brauzer: «brauzerda oching» (M4.8) */}
              <InAppBrowserNotice />
              {/* Kirish/ro'yxatdan keyin bir marta: fon-film va kattalashuvchi «TIRIK TARIX» */}
              <WelcomeCinematic />
            </SiteChrome>
          </CountryProvider>
          </LiteProvider>
        </LangProvider>
      </body>
    </html>
  );
}
