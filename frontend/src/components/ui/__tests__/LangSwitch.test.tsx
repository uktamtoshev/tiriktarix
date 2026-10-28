import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

/**
 * Til tanlagich (UZ | RU).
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
  it("sukut bo'yicha o'zbekcha; ikkita tugma — UZ va RU", async () => {
    const { LangSwitch } = await load();
    render(<LangSwitch />);
    expect(screen.getByRole("button", { name: "UZ" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "RU" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getAllByRole("button")).toHaveLength(2);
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
