import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

/**
 * Til va yozuv tanlagich (ЎЗ | UZ | ÖZ | RU).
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

const TXT = { ru: "Испытания", uz: "Sinovlar" };

beforeEach(() => {
  window.localStorage.clear();
  vi.resetModules();
});

describe("LangSwitch", () => {
  it("sukut bo'yicha o'zbekcha (lotin); to'rtta tugma — ЎЗ, UZ, ÖZ va RU", async () => {
    const { LangSwitch } = await load();
    render(<LangSwitch />);
    expect(screen.getByRole("button", { name: "UZ" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "RU" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "ЎЗ" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "ÖZ" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getAllByRole("button")).toHaveLength(4);
  });

  it("ЎЗ bosilganda matn kirillga, ÖZ bosilganda yangi lotinga o'tadi va tanlov saqlanadi", async () => {
    const user = userEvent.setup();
    const { LangSwitch, useT } = await load();
    const texts = { ru: "Испытания", uz: "Sinovlar va o'yinlar: shoshiling" };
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
});
