import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import RegisterPage from "../page";
import { useLang } from "@/lib/lang";

/**
 * B34: /royxat 2-qadam endi ixtiyoriy. Bo'sh maydonlar bilan «Davom etish» ochiq, noto'g'ri ism
 * («Uktam1») — tugma o'chiq va izoh bor, «O'tkazib yuborish» 3-qadamga o'tkazadi.
 */
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: vi.fn().mockResolvedValue({ valid: true, available: true }),
  };
});
vi.mock("@/lib/regions", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/regions")>();
  return { ...actual, fetchRegions: () => Promise.resolve([]) };
});
vi.mock("@/lib/archetypes", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/archetypes")>();
  return { ...actual, fetchArchetypes: () => Promise.resolve([]) };
});
vi.mock("@/components/art/Character", () => ({ default: () => <span data-testid="character" /> }));

async function toStepTwo() {
  render(<RegisterPage />);
  fireEvent.change(screen.getByLabelText("Taxallus"), { target: { value: "tez_bola" } });
  fireEvent.change(screen.getByLabelText("Parol"), { target: { value: "parol123" } });
  fireEvent.click(await screen.findByRole("button", { name: "Davom etish →" }));
  await screen.findByLabelText("Ism");
}

describe("RegisterPage: 2-qadam ixtiyoriy (B34)", () => {
  beforeEach(() => {
    localStorage.clear();
    const { result } = renderHook(() => useLang());
    act(() => result.current.setLang("uz"));
  });

  it("maydonlar bo'sh bo'lsa ham «Davom etish» faol va «To'ldirilmagan» yozuvi yo'q", async () => {
    await toStepTwo();

    expect(screen.getByRole("button", { name: "Davom etish →" })).not.toBeDisabled();
    expect(screen.queryByText("To'ldirilmagan:")).not.toBeInTheDocument();
  });

  it("noto'g'ri ism bo'lsa tugma o'chiq va izoh chiqadi", async () => {
    await toStepTwo();

    fireEvent.change(screen.getByLabelText("Ism"), { target: { value: "Uktam1" } });

    await waitFor(() => expect(screen.getByRole("button", { name: "Davom etish →" })).toBeDisabled());
    expect(screen.getByText(/raqam va nuqtasiz/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Ism"), { target: { value: "Uktam" } });
    await waitFor(() => expect(screen.getByRole("button", { name: "Davom etish →" })).not.toBeDisabled());
  });

  it("kelajak sanasi yoki 5 yoshdan kichik sana tugmani o'chiradi", async () => {
    await toStepTwo();
    const year = new Date().getFullYear();

    fireEvent.change(screen.getByLabelText("Tug'ilgan sana"), { target: { value: `${year - 2}-01-01` } });

    await waitFor(() => expect(screen.getByRole("button", { name: "Davom etish →" })).toBeDisabled());
    expect(screen.getByText("Ro'yxatdan o'tish 5 yoshdan boshlanadi.")).toBeInTheDocument();
  });

  it("«O'tkazib yuborish» 3-qadamga (qahramon tanlash) o'tkazadi", async () => {
    await toStepTwo();

    fireEvent.click(screen.getByRole("button", { name: "O'tkazib yuborish →" }));

    expect(await screen.findByText("Qahramoningni tanla")).toBeInTheDocument();
  });

  it("sinf chipi tanlanadi va qayta bosilsa bekor bo'ladi", async () => {
    await toStepTwo();
    const seven = screen.getByRole("button", { name: "7-sinf" });

    fireEvent.click(seven);
    expect(seven).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(seven);
    expect(seven).toHaveAttribute("aria-pressed", "false");
  });
});
