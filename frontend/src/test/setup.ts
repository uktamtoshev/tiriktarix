import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach } from "vitest";
import { invalidate } from "@/lib/cache";

// findBy*/waitFor standart 1 soniya kutadi. Mashina band bo'lganda (load 150+,
// to'liq vitest bir necha ishchida) birinchi chizish bundan uzoq cho'ziladi va
// DailyQuests (bo'sh render) va reyting jadvali testlari bekorga yiqilardi.
// 5 soniya: tez mashinada testlar sekinlashmaydi — kutish shart bajarilishi
// bilan tugaydi; haqiqiy osilishni esa testTimeout (15 s) baribir ushlaydi.
configure({ asyncUtilTimeout: 5_000 });

// Umumiy SWR-kesh (lib/cache.ts) testlar orasida o'tib ketmasin:
// bir testning davr/ajdod/profil javobi keyingisiga «yangi» bo'lib ko'rinmasin.
// Avval komponentlar olib tashlanadi: aks holda o'chirilgan kalitni hali turgan
// komponent darhol qayta so'raydi (shu testning mock'i bilan) va keyingi test
// o'sha osilgan so'rovni meros qilib oladi.
afterEach(() => {
  cleanup();
  invalidate("");
});
