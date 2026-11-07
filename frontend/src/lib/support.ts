/**
 * Metodist/qo'llab-quvvatlash aloqasi. Manzil kodga yozilmaydi: sborkada
 * `NEXT_PUBLIC_SUPPORT_CONTACT` bilan beriladi (Telegram havolasi, `https://…`,
 * `mailto:…` yoki oddiy e-mail). Berilmagan bo'lsa — null: interfeys uydirma
 * manzil ko'rsatmaydi, faqat «metodistga murojaat qiling» deydi.
 */
export type SupportLink = { href: string; label: string };

export function supportLink(raw: string | undefined = process.env.NEXT_PUBLIC_SUPPORT_CONTACT): SupportLink | null {
  const value = (raw ?? "").trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) {
    // Faqat http(s): javascript: kabi sxemalar o'tmaydi
    return { href: value, label: value.replace(/^https?:\/\//i, "").replace(/\/$/, "") };
  }
  const mail = value.replace(/^mailto:/i, "");
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
    return { href: `mailto:${mail}`, label: mail };
  }
  return null;
}
