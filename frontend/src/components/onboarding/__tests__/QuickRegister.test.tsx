import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import QuickRegister from "../QuickRegister";
import { useLang } from "@/lib/lang";
import { act, renderHook } from "@testing-library/react";

/**
 * «Natijani saqlab qo'yamizmi?» (B34): taxallus + parol; jins tanlovi qahramon rasmini
 * belgilaydi (avval hamma «MALE» edi). Tarmoq mock: /register tanasi tekshiriladi.
 */
const pushMock = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: pushMock }) }));
vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: () => Promise.resolve({ valid: true, available: true }),
    getClientId: () => "mehmon-1",
    saveSession: vi.fn(),
  };
});
vi.mock("@/lib/starter", () => ({ clearDone: vi.fn() }));
vi.mock("@/components/WelcomeCinematic", () => ({ armWelcome: vi.fn() }));
vi.mock("@/lib/classInvite", () => ({ afterSignInPath: () => "/profil" }));

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  pushMock.mockReset();
  fetchMock.mockResolvedValue({
    ok: true,
    json: async () => ({ token: "jwt", clientId: "c-1", role: "USER", teacherStatus: null }),
  });
  vi.stubGlobal("fetch", fetchMock);
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang("uz"));
});

async function fillAndSave(): Promise<Record<string, unknown>> {
  fireEvent.change(screen.getByLabelText("Taxallus"), { target: { value: "qaldirgoch_21" } });
  fireEvent.change(screen.getByLabelText("Parol"), { target: { value: "parol123" } });
  const save = screen.getByRole("button", { name: "Saqlash" });
  await waitFor(() => expect(save).toBeEnabled());
  fireEvent.click(save);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  return JSON.parse(fetchMock.mock.calls[0][1].body as string);
}

describe("QuickRegister — jins tanlovi", () => {
  it("avvalgidek «O'g'il bola» tanlangan holda ketadi, qo'shimcha qadam yo'q", async () => {
    render(<QuickRegister mascot="clay-01" grade={7} />);
    expect(screen.getByRole("radio", { name: "O'g'il bola" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Qiz bola" })).toHaveAttribute("aria-checked", "false");

    const body = await fillAndSave();

    expect(body).toMatchObject({ gender: "MALE", archetype: "oddiy-yigit", grade: 7, anonymousClientId: "mehmon-1" });
  });

  it("«Qiz bola» tanlansa — FEMALE va qiz qahramon tipi", async () => {
    render(<QuickRegister mascot={null} grade={null} />);
    fireEvent.click(screen.getByRole("radio", { name: "Qiz bola" }));
    expect(screen.getByRole("radio", { name: "Qiz bola" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "O'g'il bola" })).toHaveAttribute("aria-checked", "false");

    const body = await fillAndSave();

    expect(body).toMatchObject({ gender: "FEMALE", archetype: "oddiy-qiz" });
    expect(body).not.toHaveProperty("grade");
  });
});
