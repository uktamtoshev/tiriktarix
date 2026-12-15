import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PupilCards from "../PupilCards";
import type { ClassPupil } from "@/lib/teacher";

/** M11.5: telefonda kartochka — amallar varag'i (batafsil, maqtash, parolni tiklash). */
const resetMock = vi.fn();
vi.mock("@/lib/teacher", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/teacher")>();
  return { ...actual, resetPupilPassword: (...a: unknown[]) => resetMock(...a) };
});

const pupil: ClassPupil = {
  profileId: 7,
  displayName: "ali",
  firstName: "Ali",
  lastName: "Valiyev",
  xp: 120,
  level: 2,
  rankUz: "Boshlovchi",
  rankRu: null,
  streakDays: 3,
  lastActiveDate: null,
  quizzesTotal: 4,
  quizzesWeek: 2,
  heroesTalked: 1,
  chatsWeek: 1,
  chatsTotal: 1,
  xpWeek: 30,
  xpMonth: 60,
  avgScorePct: 70,
  perfectQuizzes: 0,
  filmsCompleted: 0,
  achievementsEarned: 1,
  achievementsTotal: 10,
  awardsTotal: 0,
  awardedToday: false,
  avatar: null,
};

function phone(matches: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({ matches, addEventListener() {}, removeEventListener() {} }) as never;
}

describe("PupilCards — telefon varag'i", () => {
  beforeEach(() => {
    resetMock.mockReset();
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("telefonda bosilsa varaq ochiladi, parol tiklanadi va ko'rsatiladi", async () => {
    phone(true);
    resetMock.mockResolvedValue({ profileId: 7, firstName: "Ali", lastName: "Valiyev", username: "ali.v", password: "kelajak42" });
    const onAward = vi.fn();
    render(<PupilCards pupils={[pupil]} period="WEEK" onPeriod={() => {}} onAward={onAward} classId={9} />);
    fireEvent.click(screen.getAllByRole("link")[0]);
    expect(screen.getByTestId("pupil-sheet")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Parolni tiklash|Сбросить пароль/ }));
    await waitFor(() => expect(screen.getByText("kelajak42")).toBeInTheDocument());
    expect(resetMock).toHaveBeenCalledWith(9, 7);
    // Kirish sahifasi QR kodi — yangi parol yonida
    // qrcode dinamik import qilinadi — to'liq to'plamda (yuklamada) 1 s yetmasligi mumkin
    await waitFor(() => expect(screen.getByAltText(/QR/)).toBeInTheDocument(), { timeout: 5000 });
    expect(screen.getByAltText(/QR/).getAttribute("src")).toMatch(/^data:image\/png/);
  });

  it("kompyuterda varaq ochilmaydi (oddiy havola)", () => {
    phone(false);
    render(<PupilCards pupils={[pupil]} period="WEEK" onPeriod={() => {}} classId={9} />);
    fireEvent.click(screen.getAllByRole("link")[0]);
    expect(screen.queryByTestId("pupil-sheet")).toBeNull();
  });
});
