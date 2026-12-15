import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

/**
 * Til va yozuv tanlagich (ЎЗ | UZ | ÖZ | RU | EN).
 *
 * NEGA `vi.resetModules()`. Tanlangan til `lib/lang.tsx` ichidagi MODUL
 * darajasidagi do'konda yotadi (`useSyncExternalStore`). Modul bir marta
 * yuklanadi, ya'ni bir testda o'zgartirilgan til keyingisiga o'tib ketardi —
 * shuning uchun har test modullarni qaytadan yuklaydi.
 */
async function load() {
  const { default: LangSwitch } = await import("../LangSwitch");
  const lang = await import("@/lib/lang");
  return { LangSwitch, ...lang };
}

const TXT = { ru: "Испытания", en: "Challenges", uz: "Sinovlar" };

beforeEach(() => {
  window.localStorage.clear();
  vi.resetModules();
});

describe("LangSwitch", () => {
  it("sukut bo'yicha o'zbekcha (lotin); beshta tugma — ЎЗ, UZ, ÖZ, RU va EN", async () => {
    const { LangSwitch } = await load();
    render(<LangSwitch />);
    expect(screen.getByRole("button", { name: "UZ" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "RU" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "ЎЗ" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "ÖZ" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "EN" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getAllByRole("button")).toHaveLength(5);
  });

  it("ЎЗ bosilganda matn kirillga, ÖZ bosilganda yangi lotinga o'tadi va tanlov saqlanadi", async () => {
    const user = userEvent.setup();
    const { LangSwitch, useT } = await load();
    const texts = { ru: "Испытания", en: "Challenges", uz: "Sinovlar va o'yinlar: shoshiling" };
    function Probe() {
      const t = useT(texts);
      return <p>{t}</p>;
    }
    render(
      <>
        <LangSwitch />
        <Probe />
      </>,
    );
    await user.click(screen.getByRole("button", { name: "ЎЗ" }));
    expect(screen.getByText("Синовлар ва ўйинлар: шошилинг")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ЎЗ" })).toHaveAttribute("aria-pressed", "true");
    expect(window.localStorage.getItem("tirik-til")).toBe("uz-cyrl");
    expect(document.documentElement.lang === "uz-Cyrl" || document.documentElement.lang === "").toBe(true);

    await user.click(screen.getByRole("button", { name: "ÖZ" }));
    expect(screen.getByText("Sinovlar va öyinlar: şoşiling")).toBeInTheDocument();
    expect(window.localStorage.getItem("tirik-til")).toBe("uz-yangi");

    await user.click(screen.getByRole("button", { name: "UZ" }));
    expect(screen.getByText("Sinovlar va o'yinlar: shoshiling")).toBeInTheDocument();
    expect(window.localStorage.getItem("tirik-til")).toBe("uz");
  });

  it("saqlangan yozuv qayta yuklanganda qaytadi", async () => {
    window.localStorage.setItem("tirik-til", "uz-cyrl");
    const { LangSwitch, useT } = await load();
    function Probe() {
      const t = useT(TXT);
      return <p>{t}</p>;
    }
    render(
      <>
        <LangSwitch />
        <Probe />
      </>,
    );
    expect(await screen.findByText("Синовлар")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ЎЗ" })).toHaveAttribute("aria-pressed", "true");
  });

  it("RU bosilganda matn ruschaga o'tadi va tanlov saqlanadi", async () => {
    const user = userEvent.setup();
    const { LangSwitch, useT } = await load();
    function Probe() {
      const t = useT(TXT);
      return <p>{t}</p>;
    }
    render(
      <>
        <LangSwitch />
        <Probe />
      </>,
    );
    expect(screen.getByText("Sinovlar")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "RU" }));
    expect(screen.getByText("Испытания")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "RU" })).toHaveAttribute("aria-pressed", "true");
    expect(window.localStorage.getItem("tirik-til")).toBe("ru");
  });

  it("saqlangan tanlov qayta yuklanganda qaytadi", async () => {
    window.localStorage.setItem("tirik-til", "ru");
    const { LangSwitch, useT } = await load();
    function Probe() {
      const t = useT(TXT);
      return <p>{t}</p>;
    }
    render(
      <>
        <LangSwitch />
        <Probe />
      </>,
    );
    expect(await screen.findByText("Испытания")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "RU" })).toHaveAttribute("aria-pressed", "true");
  });

  it("EN bosilganda matn inglizchaga o'tadi, tanlov saqlanadi", async () => {
    const user = userEvent.setup();
    const { LangSwitch, useT } = await load();
    function Probe() {
      const t = useT(TXT);
      return <p>{t}</p>;
    }
    render(
      <>
        <LangSwitch />
        <Probe />
      </>,
    );
    await user.click(screen.getByRole("button", { name: "EN" }));
    expect(screen.getByText("Challenges")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "EN" })).toHaveAttribute("aria-pressed", "true");
    expect(window.localStorage.getItem("tirik-til")).toBe("en");
  });

  it("inglizcha yozilmagan jadval o'zbekchaga qaytadi", async () => {
    window.localStorage.setItem("tirik-til", "en");
    const { LangSwitch, useT } = await load();
    const partial = { ru: "Испытания", uz: "Sinovlar" } as unknown as Parameters<typeof useT>[0];
    function Probe() {
      const t = useT(partial) as string;
      return <p>{t}</p>;
    }
    render(
      <>
        <LangSwitch />
        <Probe />
      </>,
    );
    expect(await screen.findByText("Sinovlar")).toBeInTheDocument();
  });
});
