import { getImageProps } from "next/image";
import { preload } from "react-dom";
import { serverHero } from "@/lib/serverApi";
import { SHRINE_MEDIA, SHRINE_SIZES } from "@/lib/heroShrine";
import HeroChatPage from "./HeroChat";

/**
 * Ajdod bilan suhbat — server qismi.
 *
 * Suhbatning o'zi klientda qoladi (salom va tiklangan suhbat sessionStorage dan
 * render paytida o'qiladi — serverda chizib bo'lmaydi). Server faqat bitta ishni
 * qiladi: kompyuterda LCP bo'lgan to'liq portretni oldindan yuklashni so'raydi.
 * Ilgari rasm JS → gidratatsiya → `/api/heroes/<slug>` → rasm zanjirining oxirida
 * yuklanardi (Lighthouse, kompyuter: LCP 0,9 → 1,4 s); endi u JS bilan parallel keladi.
 *
 * Faqat `lg` va undan keng ekranda: telefonda mehrob yig'iq kartada yashirin,
 * katta rasm bekorga yuklanmasin. Ajdod topilmasa yoki backend javob bermasa —
 * hech narsa oldindan yuklanmaydi, sahifa avvalgidek ishlaydi.
 */
export default async function HeroPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hero = await serverHero(slug);
  const full = hero?.portraitUrl ? (hero.portraitFullUrl ?? hero.portraitUrl) : null;
  if (full) {
    const { props } = getImageProps({ src: full, alt: "", fill: true, sizes: SHRINE_SIZES });
    preload(props.src, {
      as: "image",
      imageSrcSet: props.srcSet,
      imageSizes: props.sizes,
      fetchPriority: "high",
      media: SHRINE_MEDIA,
    });
  }
  return <HeroChatPage params={params} />;
}
