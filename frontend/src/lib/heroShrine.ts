/**
 * Suhbat sahifasidagi to'liq portret («mehrob», components/chat/HeroPortrait.tsx)
 * uchun `sizes`. Server sahifasi (qahramonlar/[slug]/page.tsx) xuddi shu qator
 * bilan rasmni oldindan yuklaydi — qiymatlar farq qilsa, brauzer boshqa
 * kenglikni so'rab, oldindan yuklangan rasm bekorga ketadi.
 *
 * Alohida fayl: HeroPortrait — klient moduli, server undan oddiy qator ololmaydi.
 */
export const SHRINE_SIZES = "(min-width: 1024px) 22rem, 100vw";

/** Mehrob faqat shu kenglikdan boshlab doim ko'rinadi (lg); telefonda karta yig'iq. */
export const SHRINE_MEDIA = "(min-width: 1024px)";
