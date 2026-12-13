package uz.tiriktarix.profile;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import uz.tiriktarix.film.FilmWatch;
import uz.tiriktarix.film.FilmWatchRepository;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;

/**
 * V323 yutuq ko'rsatkichlari. Sana-vaqtga bog'liq nishonlar (dam olish kuni,
 * tong qushi) Toshkent vaqti bilan hisoblanadi — testda shuni tekshiramiz,
 * chunki server UTC da ishlaydi va ertalab 7:30 UTC bo'yicha kechagi kun.
 */
class AchievementServiceTest {

    private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");

    private final AchievementDefinitionRepository definitions = mock(AchievementDefinitionRepository.class);
    private final FilmWatchRepository filmWatches = mock(FilmWatchRepository.class);
    private final LearnerProfileRepository profiles = mock(LearnerProfileRepository.class);
    private final QuizResultRepository quizResults = mock(QuizResultRepository.class);
    private final AchievementService service = new AchievementService(definitions, filmWatches, profiles, quizResults);

    private static QuizResult quiz(String scope, int score, int total) {
        return new QuizResult(1L, scope, score, total, 10);
    }

    /** Yaratilgan vaqtni Toshkent vaqti bilan beradi (entity da setter yo'q — ataylab). */
    private static QuizResult quizAt(String scope, int score, int total, int year, int month, int day, int hour) {
        QuizResult r = quiz(scope, score, total);
        OffsetDateTime at = ZonedDateTime.of(year, month, day, hour, 30, 0, 0, TASHKENT).toOffsetDateTime();
        ReflectionTestUtils.setField(r, "createdAt", at);
        return r;
    }

    private static AchievementDefinition def(String code, String metric, int target) {
        AchievementDefinition d = new AchievementDefinition();
        d.setCode(code);
        d.setMetric(metric);
        d.setTarget(target);
        d.setTitleUz(code);
        d.setDescriptionUz(code);
        d.setEmoji("x");
        return d;
    }

    // ============================ Sof hisoblar ============================

    /** Ketma-ket xatosiz: 5/5, 5/5, 3/5, 5/5 → eng uzun qator 2. Savolsiz test qatorni buzmaydi. */
    @Test
    void perfectStreakIsLongestRun() {
        assertEquals(2, AchievementService.perfectStreak(List.of(
                quiz("a", 5, 5), quiz("b", 5, 5), quiz("c", 3, 5), quiz("d", 5, 5))));
        assertEquals(0, AchievementService.perfectStreak(List.of()));
        assertEquals(2, AchievementService.perfectStreak(List.of(
                quiz("a", 5, 5), quiz("bo'sh", 0, 0), quiz("b", 5, 5))));
    }

    /**
     * Halol nazorat (B91, «assignment:») va «Kim bu?» (B47, «kimbu:») xatosiz testlar
     * hisobiga kirmaydi: birinchisi muddatgacha yopiq, ikkinchisi — urinish kodi.
     * Ular qatorni buzmaydi ham (0/4 «Kim bu?» seriyani uzmasin).
     */
    @Test
    void sealedAssignmentAndKimBuAreNotPerfectQuizzes() {
        assertEquals(2, AchievementService.perfectStreak(List.of(
                quiz("era:a", 5, 5), quiz("kimbu:amir-temur", 0, 4),
                quiz("assignment:7", 10, 10), quiz("era:b", 5, 5))));
        assertFalse(AchievementService.countsAsQuiz(quiz("assignment:7", 10, 10)));
        assertFalse(AchievementService.countsAsQuiz(quiz("kimbu:tomaris", 4, 4)));
        assertTrue(AchievementService.countsAsQuiz(quiz("era:a", 5, 5)));

        LearnerProfile me = new LearnerProfile("me");
        ReflectionTestUtils.setField(me, "id", 1L);
        when(quizResults.xpEarnedSince(any())).thenReturn(List.of());
        AchievementService.Inputs in = service.inputsFor(me, List.of(
                quiz("assignment:7", 10, 10), quiz("kimbu:tomaris", 4, 4), quiz("era:a", 3, 5)), List.of());
        assertEquals(0, in.perfectQuizzes());
        assertEquals(0, in.perfectStreak());
        // «Kim bu?» urinish kodi ham, halol nazorat ham (to'g'ri javoblar yig'indisi bilan bir xil filtr —
        // aks holda stats dagi aniqlik foizi yopiq ballni oshkor qilardi) savollar soniga qo'shilmaydi
        assertEquals(5, in.totalQuestions(), "faqat oddiy testlar");
    }

    /** Bir davrning oson va qiyin varianti — bitta davr; qahramon testi davr emas. */
    @Test
    void erasExploredMergesDifficulty() {
        assertEquals(2, AchievementService.erasExplored(List.of(
                quiz("era:temuriylar:easy", 1, 5), quiz("era:temuriylar:hard", 1, 5),
                quiz("era:xonliklar", 1, 5), quiz("hero:amir-temur", 1, 5), quiz("riddle", 1, 1))));
    }

    /** 2026-09-19 shanba, 2026-09-20 yakshanba; ish kuni hisobga olinmaydi. */
    @Test
    void weekendDaysCountsSaturdayAndSundaySeparately() {
        assertEquals(1, AchievementService.weekendDays(List.of(quizAt("a", 1, 5, 2026, 9, 19, 12))));
        assertEquals(2, AchievementService.weekendDays(List.of(
                quizAt("a", 1, 5, 2026, 9, 19, 12), quizAt("b", 1, 5, 2026, 9, 20, 12),
                quizAt("c", 1, 5, 2026, 9, 21, 12))));
    }

    /** Toshkent bo'yicha 7:30 — ertalab; 8:30 — endi emas. */
    @Test
    void earlyQuizzesUseTashkentClock() {
        assertEquals(1, AchievementService.earlyQuizzes(List.of(
                quizAt("a", 1, 5, 2026, 9, 21, 7), quizAt("b", 1, 5, 2026, 9, 21, 8))));
    }

    /** V339: eng uzun ketma-ket to'g'ri javoblar — barcha testlar orasidagi maksimum. */
    @Test
    void bestAnswerStreakIsMaxOverResults() {
        QuizResult a = new QuizResult(1L, "era:temuriylar:easy", 6, 10, 0, 4, false);
        QuizResult b = new QuizResult(1L, "era:temuriylar:hard", 9, 10, 0, 7, true);
        assertEquals(7, AchievementService.bestAnswerStreak(List.of(a, b)));
        assertEquals(0, AchievementService.bestAnswerStreak(List.of()));
        // Eski yozuv (V339 gacha) — 0
        assertEquals(0, AchievementService.bestAnswerStreak(List.of(quiz("era:temuriylar", 5, 5))));
    }

    @Test
    void bestAnswerStreakMetricFeedsAchievement() {
        when(definitions.findAllByOrderByOrdinalAsc()).thenReturn(List.of(
                def("on-ketma-ket", "BEST_ANSWER_STREAK", 10)));
        AchievementService.Inputs nine = new AchievementService.Inputs(0, 0, 0, 0, 0, 0, 0, false,
                0, 0, false, 0, 0, 0, 0, false, 9);
        AchievementService.Inputs twelve = new AchievementService.Inputs(0, 0, 0, 0, 0, 0, 0, false,
                0, 0, false, 0, 0, 0, 0, false, 12);

        assertFalse(service.compute(nine).get(0).earned());
        assertEquals(9, service.compute(nine).get(0).progress());
        assertTrue(service.compute(twelve).get(0).earned());
        assertEquals(10, service.compute(twelve).get(0).progress(), "progress chegaralanadi");
    }

    /** inputsFor profil natijalaridan eng uzun seriyani oladi. */
    @Test
    void inputsForTakesBestStreakFromResults() {
        LearnerProfile me = new LearnerProfile("me");
        ReflectionTestUtils.setField(me, "id", 1L);
        List<QuizResult> results = List.of(
                new QuizResult(1L, "era:temuriylar:easy", 6, 10, 0, 3, false),
                new QuizResult(1L, "era:temuriylar:hard", 8, 10, 0, 8, false));

        assertEquals(8, service.inputsFor(me, results, List.of()).bestAnswerStreak());
    }

    // ============================ compute ============================

    @Test
    void progressIsCappedAndUnknownMetricIsZero() {
        when(definitions.findAllByOrderByOrdinalAsc()).thenReturn(List.of(
                def("kino", "FILMS_COMPLETED", 3), def("bahodir", "DUEL_WINS", 1), def("eski", "NO_SUCH", 1)));
        AchievementService.Inputs in = new AchievementService.Inputs(0, 0, 0, 0, 0, 0, 0, false,
                7, 1, false, 0, 0, 0, 0, false, 0);

        List<AchievementService.Achievement> out = service.compute(in);

        assertTrue(out.get(0).earned());
        assertEquals(3, out.get(0).progress());
        assertTrue(out.get(1).earned());
        assertFalse(out.get(2).earned());
        assertEquals(0, out.get(2).progress());
    }

    // ============================ inputsFor ============================

    /** Sinfdagi bola: filmlar so'rovdan, sinf a'zoligi profildan, hafta g'olibi — sinfdoshlarga qarab. */
    @Test
    void inputsForReadsFilmsClassAndWeeklyWinner() {
        LearnerProfile me = new LearnerProfile("me");
        ReflectionTestUtils.setField(me, "id", 1L);
        me.setClassroomId(5L);
        LearnerProfile mate = new LearnerProfile("mate");
        ReflectionTestUtils.setField(mate, "id", 2L);
        FilmWatch done = new FilmWatch(1L, 1L);
        done.setCompletedAt(OffsetDateTime.now());
        when(filmWatches.findByProfileId(1L)).thenReturn(List.of(done, new FilmWatch(1L, 2L)));
        when(profiles.findByClassroomIdOrderByXpDesc(5L)).thenReturn(List.of(me, mate));
        // Sinfdosh shu hafta 40 XP; men — 10 (quiz() 10 XP beradi, hozir yechilgan)
        when(quizResults.xpEarnedSince(any())).thenReturn(List.<Object[]>of(new Object[]{2L, 40}));

        AchievementService.Inputs in = service.inputsFor(me, List.of(quiz("era:temuriylar", 5, 5)), List.of());

        assertEquals(1, in.filmsCompleted());
        assertTrue(in.classJoined());
        assertFalse(in.topOfClassWeek(), "sinfdosh ko'proq XP to'plagan");
        assertEquals(1, in.perfectStreak());
        assertEquals(1, in.erasExplored());

        // Sinfdosh 10 XP — teng natija: ikkalasi ham g'olib
        when(quizResults.xpEarnedSince(any())).thenReturn(List.<Object[]>of(new Object[]{2L, 10}));
        assertTrue(service.inputsFor(me, List.of(quiz("era:temuriylar", 5, 5)), List.of()).topOfClassWeek());
    }

    /** Sinfsiz bola hech qachon «hafta g'olibi» emas — solishtiradigan sinf yo'q. */
    @Test
    void pupilWithoutClassIsNeverWeeklyWinner() {
        LearnerProfile me = new LearnerProfile("me");
        ReflectionTestUtils.setField(me, "id", 1L);

        AchievementService.Inputs in = service.inputsFor(me, List.of(quiz("era:temuriylar", 5, 5)), List.of());

        assertFalse(in.classJoined());
        assertFalse(in.topOfClassWeek());
    }
}
