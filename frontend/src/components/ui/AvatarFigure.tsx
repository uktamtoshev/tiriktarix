import Character from "@/components/art/Character";
import MascotImage from "@/components/mascots/MascotImage";
import type { ClassPupil } from "@/lib/api";
import { isMascot } from "@/lib/mascots";

/** Bolaning ko'rinishi: qahramon (jins, tip, jihozlar) yoki tanlangan maskot. */
export type Avatar = NonNullable<ClassPupil["avatar"]>;

/**
 * Bola rasmi: maskot tanlagan bo'lsa — maskot, aks holda qahramon. Sinf
 * kartochkalari (o'qituvchi) va sinf reytingi (o'quvchi) bir xil chizadi.
 *
 * @param crop       "head" — faqat bosh (kichik doira uchun)
 * @param mascotSize maskot rasmi o'lchami; berilmasa `size` bilan bir xil
 *                   (doira ichida chegaraga yopishmasligi uchun biroz kichikroq beriladi)
 */
export default function AvatarFigure({
  avatar,
  size = 80,
  crop = "full",
  mascotSize,
}: {
  avatar: Avatar | null | undefined;
  size?: number;
  crop?: "full" | "head";
  mascotSize?: number;
}) {
  if (isMascot(avatar?.mascot)) {
    return <MascotImage code={avatar?.mascot} size={mascotSize ?? size} />;
  }
  return (
    <Character
      gender={avatar?.gender}
      archetype={avatar?.archetype}
      equipped={avatar?.equipped ?? {}}
      size={size}
      crop={crop}
    />
  );
}
