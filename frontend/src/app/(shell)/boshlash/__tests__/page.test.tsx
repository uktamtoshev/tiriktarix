import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import BoshlashPage from "../page";
import { useLang } from "@/lib/lang";
import { GRADE_KEY } from "@/lib/grade";
import { saveDone } from "@/lib/starter";
import type { SubmitResult } from "@/lib/api";

/** B34: /boshlash oqimi — maskot, sinf, sinov, sandiq. Tarmoqli komponentlar soxta. */
const replace = vi.fn();
let token: string | null = null;
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace }) }));
vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, getToken: () => token, getClientId: () => "guest-1", tellMascot: vi.fn() };
});
vi.mock("@/components/onboarding/StarterQuiz", () => ({
  default: ({ grade, onFinished }: { grade: number | null; onFinished: (r: unknown) => void }) => (
    <button
      type="button"
      data-testid="quiz"
      onClick={() =>
        onFinished({ score: 3, total: 3, xpEarned: 30, totalXp: 30, streakDays: 1, firstAttempt: true, newlyUnlocked: [] })
      }
    >
      quiz grade={String(grade)}
    </button>
  ),
}));
vi.mock("@/components/onboarding/QuickRegister", () => ({
  default: ({ grade }: { grade: number | null }) => <p data-testid="register">register grade={String(grade)}</p>,
}));

describe("BoshlashPage", () => {
  beforeEach(() => {
    localStorage.clear();
    replace.mockReset();
    token = null;
    const { result } = renderHook(() => useLang());
    act(() => result.current.setLang("uz"));
  });

  it("kirgan bola /profil ga o'tkaziladi", async () => {
    token = "jwt";
    render(<BoshlashPage />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/profil"));
  });

  it("o'qituvchi va kirish havolalari bor (bolalar oqimida adashib qolmaslik uchun)", async () => {
    render(<BoshlashPage />);
    expect(await screen.findByRole("link", { name: "Men o'qituvchiman" })).toHaveAttribute("href", "/royxat?teacher=1");
    expect(screen.getByRole("link", { name: "Hisobim bor — kirish" })).toHaveAttribute("href", "/kirish");
  });

  it("maskot → sinf → sinov → sandiq va saqlash; barcha qadam tugmalari kamida 56 px", async () => {
    render(<BoshlashPage />);

    expect(await screen.findByText("Maskotingni tanla")).toBeInTheDocument();
    const next = screen.getByRole("button", { name: "Davom →" });
    expect(next.className).toContain("min-h-[56px]");
    fireEvent.click(next);

    expect(await screen.findByText("Nechinchi sinfdasan?")).toBeInTheDocument();
    for (const name of ["6-sinf", "7-sinf", "8-sinf", "9-sinf", "Boshqa"]) {
      expect(screen.getByRole("button", { name }).className).toContain("min-h-[56px]");
    }
    fireEvent.click(screen.getByRole("button", { name: "7-sinf" }));
    expect(localStorage.getItem(GRADE_KEY)).toBe("7");

    const quiz = await screen.findByTestId("quiz");
    expect(quiz).toHaveTextContent("grade=7");
    fireEvent.click(quiz);

    expect(await screen.findByTestId("first-chest")).toHaveTextContent("+30 XP");
    expect(screen.getByTestId("register")).toHaveTextContent("grade=7");
  });

  it("«Boshqa» sinfni o'chiradi", async () => {
    localStorage.setItem(GRADE_KEY, "8");
    render(<BoshlashPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Davom →" }));
    fireEvent.click(await screen.findByRole("button", { name: "Boshqa" }));

    expect(localStorage.getItem(GRADE_KEY)).toBeNull();
    expect(await screen.findByTestId("quiz")).toHaveTextContent("grade=null");
  });

  it("sandiq avval ochilgan mehmon uchun to'g'ridan-to'g'ri saqlash ekrani chiqadi", async () => {
    saveDone("guest-1", {
      score: 2,
      total: 3,
      xpEarned: 20,
      totalXp: 20,
      streakDays: 1,
      firstAttempt: true,
      newlyUnlocked: [],
    } as unknown as SubmitResult);

    render(<BoshlashPage />);

    expect(await screen.findByTestId("first-chest")).toHaveTextContent("+20 XP");
    expect(screen.getByTestId("register")).toBeInTheDocument();
    expect(screen.queryByText("Maskotingni tanla")).not.toBeInTheDocument();
  });

  it("boshqa clientId ga tegishli eski natija e'tiborga olinmaydi", async () => {
    localStorage.setItem(
      "tirik-boshlash-done",
      JSON.stringify({ clientId: "other", result: { score: 1, total: 3, xpEarned: 10 } }),
    );
    render(<BoshlashPage />);
    expect(await screen.findByText("Maskotingni tanla")).toBeInTheDocument();
  });
});
