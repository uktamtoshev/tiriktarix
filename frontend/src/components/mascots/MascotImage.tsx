/* eslint-disable @next/next/no-img-element */
import { isMascot, mascotSrc } from "@/lib/mascots";

/**
 * Maskot rasmi. Oddiy <img>: SVG fayllar statik, next/image ga hojat yo'q.
 * Kod katalogda bo'lmasa — hech narsa chizmaydi (null), chaqiruvchi
 * o'rniga qahramon boshini ko'rsatadi.
 */
export default function MascotImage({
  code,
  size = 64,
  className = "",
}: {
  code: string | null | undefined;
  size?: number;
  className?: string;
}) {
  if (!isMascot(code)) return null;
  return (
    <img
      src={mascotSrc(code)}
      width={size}
      height={size}
      alt=""
      draggable={false}
      className={`select-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
