/**
 * Telefondagi pastki panel (M4.2) — sof qoidalar: qaysi bo'limlar va qachon faol.
 * Tarmoq va React yo'q — sinovda to'g'ridan-to'g'ri tekshiriladi.
 */

export type TabKey = "home" | "heroes" | "tests" | "todo" | "profile";

export type Tab = { key: TabKey; href: string };

/**
 * To'rtta havola + «Menyu» tugmasi. Sinfdagi bolaning to'rtinchi bo'limi —
 * «Vazifalar» (ustoz topshiriqlari muhimroq), qolganlarniki — «Yutuqlar».
 */
export function bottomTabs(inClass: boolean): Tab[] {
  return [
    { key: "home", href: "/" },
    { key: "heroes", href: "/qahramonlar" },
    { key: "tests", href: "/testlar" },
    inClass ? { key: "todo", href: "/vazifalar" } : { key: "profile", href: "/profil" },
  ];
}

/** Har bir bo'limga tegishli manzillar (birinchi bo'lak bo'yicha). */
const SECTIONS: Record<TabKey, readonly string[]> = {
  home: [""],
  heroes: ["qahramonlar"],
  tests: ["testlar", "oyinlar", "kim-bu", "bellashuv", "v", "mikro-dars", "davrlar"],
  todo: ["vazifalar", "sinfim"],
  profile: ["profil", "albom", "leaderboard", "qurolxona"],
};

export function isTabActive(key: TabKey, pathname: string): boolean {
  const first = pathname.split("/")[1] ?? "";
  return SECTIONS[key].includes(first);
}

/** «Menyu» varag'idagi bo'limlar (panelda turganlari chiqarib tashlanadi). */
export const MORE_LINKS = [
  "/vazifalar",
  "/sinfim",
  "/voqealar",
  "/xaritalar",
  "/filmlar",
  "/oyinlar",
  "/kim-bu",
  "/bellashuv",
  "/kutubxona",
  "/albom",
  "/leaderboard",
  "/qurolxona",
  "/profil",
] as const;
