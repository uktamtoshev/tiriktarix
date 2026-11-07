import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import RegisterSteps from "../RegisterSteps";
import { stepsFor } from "@/lib/register";

const UZ = { 1: "Hisob", 2: "Ma'lumotlar", 3: "Qahramon", 4: "Tip", 5: "Maskot" };
const RU = { 1: "Аккаунт", 2: "Данные", 3: "Герой", 4: "Тип", 5: "Маскот" };

/** B52: o'qituvchi yo'lida faqat ikkita qadam chiziladi (uz va ru yorliqlari bilan). */
describe("RegisterSteps", () => {
  it("o'qituvchi: ikkita qadam, o'zbekcha yorliqlar", () => {
    render(<RegisterSteps steps={stepsFor("teacher")} step={1} labels={UZ} ariaLabel="Qadamlar" />);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("Hisob")).toBeTruthy();
    expect(screen.getByText("Ma'lumotlar")).toBeTruthy();
    expect(screen.queryByText("Maskot")).toBeNull();
  });

  it("o'qituvchi: ruscha yorliqlar", () => {
    render(<RegisterSteps steps={stepsFor("teacher")} step={2} labels={RU} ariaLabel="Шаги" />);
    expect(screen.getByText("Аккаунт")).toBeTruthy();
    expect(screen.getByText("Данные")).toBeTruthy();
    expect(screen.getByRole("list", { name: "Шаги" })).toBeTruthy();
  });

  it("o'quvchi: beshta qadam, joriysi aria-current", () => {
    render(<RegisterSteps steps={stepsFor("pupil")} step={3} labels={UZ} ariaLabel="Qadamlar" />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(5);
    expect(items[2].getAttribute("aria-current")).toBe("step");
    expect(items[0].getAttribute("aria-current")).toBeNull();
  });
});
