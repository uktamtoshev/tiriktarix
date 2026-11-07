package uz.tiriktarix.quiz;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.config.AppProperties;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmWatchService;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.quiz.QuizService.AnswerItem;
import uz.tiriktarix.quiz.QuizService.AnswerReview;
import uz.tiriktarix.quiz.QuizService.Difficulty;
import uz.tiriktarix.quiz.QuizService.SubmitResult;
import uz.tiriktarix.review.ReviewService;

/**
 * V339 «Ikkinchi imkoniyat»: XP birinchi urinishda to'liq band, rekord
 * yangilansa — yarmi, aks holda 0; har 5 ta ketma-ket to'g'ri javobga +1 XP
 * (ko'pi bilan +5). Topishmoq qoidasi o'zgarmagan: kuniga bir marta.
 */
class QuizServiceXpTest {

    private static final long PROFILE_ID = 5L;
    private static final long ERA_ID = 3L;
    private static final String PREFIX = "era:temuriylar:";

    private final QuizQuestionRepository questions = mock(QuizQuestionRepository.class);
    private final QuizResultRepository results = mock(QuizResultRepository.class);
    private final EraRepository eras = mock(EraRepository.class);
    private final ProfileService profiles = mock(ProfileService.class);
    private final QuizService service = new QuizService(questions, results, mock(QuizAnswerRepository.class),
            mock(HeroRepository.class), eras, mock(FilmRepository.class), mock(FilmWatchService.class),
            profiles, mock(AvatarService.class),
            new AppProperties(null, null, new AppProperties.Quiz(5, 10, 5, 10), null, null, null, null),
            mock(ReviewService.class));

    private final LearnerProfile profile = new LearnerProfile("client-7");

    QuizServiceXpTest() {
        ReflectionTestUtils.setField(profile, "id", PROFILE_ID);
        when(profiles.getOrCreate("client-7")).thenReturn(profile);
        when(profiles.recordActivity(any(), anyInt())).thenReturn(profile);
        when(profiles.recordActivityDetailed(any(), anyInt())).thenReturn(
                new ProfileService.Activity(profile, new LearnerProfile.TouchResult(false, false, 0, false)));
        when(results.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));
        Era era = new Era();
        ReflectionTestUtils.setField(era, "id", ERA_ID);
        when(eras.findByCode("temuriylar")).thenReturn(Optional.of(era));
    }

    private void questions(int count) {
        for (long id = 1; id <= count; id++) {
            QuizQuestion q = new QuizQuestion();
            ReflectionTestUtils.setField(q, "id", id);
            q.setEraId(ERA_ID);
            q.setOptions(List.of("a", "b", "c"));
            q.setCorrectIndex(1);
            when(questions.findById(id)).thenReturn(Optional.of(q));
        }
    }

    /** {@code pattern}: 'x' — to'g'ri, '.' — xato; javoblar tartibi shu bo'yicha. */
    private SubmitResult submitEra(Difficulty difficulty, String pattern) {
        questions(pattern.length());
        List<AnswerItem> answers = new ArrayList<>();
        for (int i = 0; i < pattern.length(); i++) {
            answers.add(new AnswerItem((long) (i + 1), pattern.charAt(i) == 'x' ? 1 : 0, null));
        }
        return service.submit("client-7", "era:temuriylar", difficulty, answers);
    }

    private void previous(String scope, int score, int total) {
        when(results.findByProfileIdAndScopeStartingWith(PROFILE_ID, PREFIX))
                .thenReturn(List.of(new QuizResult(PROFILE_ID, scope, score, total, 0)));
    }

    // ============================ Sof qoidalar ============================

    private static List<AnswerReview> reviews(String pattern) {
        List<AnswerReview> list = new ArrayList<>();
        for (int i = 0; i < pattern.length(); i++) {
            list.add(new AnswerReview((long) i, 0, 0, pattern.charAt(i) == 'x', null, null));
        }
        return list;
    }

    @Test
    void bestStreakIsLongestRunInAnswerOrder() {
        assertEquals(0, QuizService.bestStreak(List.of()));
        assertEquals(0, QuizService.bestStreak(reviews("...")));
        assertEquals(3, QuizService.bestStreak(reviews("xx.xxx.x")));
        assertEquals(5, QuizService.bestStreak(reviews("xxxxx")));
    }

    @Test
    void streakBonusIsOnePerFiveCappedAtFive() {
        assertEquals(0, QuizService.streakBonus(0));
        assertEquals(0, QuizService.streakBonus(4));
        assertEquals(1, QuizService.streakBonus(5));
        assertEquals(1, QuizService.streakBonus(9));
        assertEquals(2, QuizService.streakBonus(10));
        assertEquals(5, QuizService.streakBonus(25));
        assertEquals(5, QuizService.streakBonus(30));
    }

    @Test
    void xpOutcomeFirstRecordAndPractice() {
        QuizService.XpOutcome first = QuizService.xpOutcome(null, 80, 35);
        assertEquals(35, first.baseXp());
        assertTrue(first.firstAttempt());
        assertFalse(first.recordBeaten());

        QuizService.XpOutcome record = QuizService.xpOutcome(60, 70, 25);
        assertEquals(13, record.baseXp(), "ceil(25/2)");
        assertFalse(record.firstAttempt());
        assertTrue(record.recordBeaten());

        QuizService.XpOutcome same = QuizService.xpOutcome(70, 70, 25);
        assertEquals(0, same.baseXp());
        assertFalse(same.recordBeaten());
        assertEquals(0, QuizService.xpOutcome(90, 40, 25).baseXp());
    }

    @Test
    void baseScopeMergesDifficulties() {
        assertEquals("era:temuriylar", QuizService.baseScope("era:temuriylar:hard"));
        assertEquals("era:temuriylar", QuizService.baseScope("era:temuriylar"));
        assertEquals("hero:amir-temur", QuizService.baseScope("hero:amir-temur:easy"));
        assertEquals("film:9", QuizService.baseScope("film:9"));
    }

    @Test
    void bestScoresGroupsAllDifficultiesAndSkipsRiddle() {
        List<QuizService.BestScore> best = QuizService.bestScoresOf(List.of(
                new QuizResult(1L, "era:temuriylar:easy", 14, 20, 0),
                new QuizResult(1L, "era:temuriylar:hard", 16, 20, 0),
                new QuizResult(1L, "era:temuriylar:easy", 10, 20, 0),
                new QuizResult(1L, "hero:amir-temur:easy", 3, 5, 0),
                new QuizResult(1L, "riddle", 1, 1, 0)));

        assertEquals(2, best.size());
        QuizService.BestScore era = best.stream().filter(b -> b.baseScope().equals("era:temuriylar"))
                .findFirst().orElseThrow();
        assertEquals(16, era.bestScore());
        assertEquals(20, era.total());
        assertEquals(80, era.bestPct());
        assertEquals(3, era.attempts());
    }

    // ============================ submit: XP qoidasi ============================

    /** Birinchi urinish: to'liq band (QIYIN 5/5 = 35) + 5 ketma-ket uchun +1. */
    @Test
    void firstAttemptGivesFullBandPlusStreak() {
        SubmitResult r = submitEra(Difficulty.HARD, "xxxxx");

        assertTrue(r.firstAttempt());
        assertFalse(r.recordBeaten());
        assertNull(r.bestBeforePct());
        assertEquals(5, r.bestStreak());
        assertEquals(1, r.streakBonusXp());
        assertEquals(36, r.xpEarned());
    }

    /** Rekord: avval 60%, endi 100% → ceil(35/2) = 18 (+1 seriya). Saqlangan yozuv ham belgilanadi. */
    @Test
    void beatingRecordGivesHalfBand() {
        previous("era:temuriylar:easy", 3, 5);

        SubmitResult r = submitEra(Difficulty.HARD, "xxxxx");

        assertFalse(r.firstAttempt());
        assertTrue(r.recordBeaten());
        assertEquals(60, r.bestBeforePct());
        assertEquals(19, r.xpEarned());

        ArgumentCaptor<QuizResult> saved = ArgumentCaptor.forClass(QuizResult.class);
        verify(results).saveAndFlush(saved.capture());
        assertTrue(saved.getValue().isRecordBeaten());
        assertEquals(5, saved.getValue().getBestStreak());
    }

    /** Yaxshilanmasa: bazaviy XP 0 va seriya bonusi ham 0 (aks holda qayta yuborib XP yig'ilardi). */
    @Test
    void noImprovementGivesNothingEvenWithStreak() {
        previous("era:temuriylar:hard", 5, 5);

        SubmitResult r = submitEra(Difficulty.HARD, "xxxxx");

        assertFalse(r.firstAttempt());
        assertFalse(r.recordBeaten());
        assertEquals(100, r.bestBeforePct());
        assertEquals(5, r.bestStreak());
        assertEquals(0, r.streakBonusXp());
        assertEquals(0, r.xpEarned());
    }

    /** Mavzuda avval olingan XP hisobga olinadi: rekord XP si band - earnedBefore dan oshmaydi. */
    @Test
    void recordXpIsCappedByXpAlreadyEarnedOnTheScope() {
        assertEquals(18, QuizService.xpOutcome(60, 100, 35, 0).baseXp());
        assertEquals(10, QuizService.xpOutcome(60, 100, 35, 25).baseXp());
        assertEquals(0, QuizService.xpOutcome(60, 100, 35, 35).baseXp());
        assertEquals(0, QuizService.xpOutcome(60, 100, 35, 50).baseXp());
        assertEquals(35, QuizService.xpOutcome(null, 100, 35, 50).baseXp(), "birinchi urinish chegaralanmaydi");
    }

    @Test
    void submitCapsRecordXpByEarnedBefore() {
        QuizResult old = new QuizResult(PROFILE_ID, "era:temuriylar:hard", 3, 5, 30);
        when(results.findByProfileIdAndScopeStartingWith(PROFILE_ID, PREFIX)).thenReturn(List.of(old));

        SubmitResult r = submitEra(Difficulty.HARD, "xxxxx");

        assertTrue(r.recordBeaten());
        // band 35, avval 30 olingan → qolgani 5; seriya bonusi (+1) qo'shiladi
        assertEquals(6, r.xpEarned());
    }

    /** Qisqa seriya (4) bonus bermaydi: takroriy urinish, rekord yo'q → 0 XP. */
    @Test
    void shortStreakAndNoRecordGivesNothing() {
        previous("era:temuriylar:easy", 5, 5);

        SubmitResult r = submitEra(Difficulty.EASY, "xxxx.");

        assertEquals(4, r.bestStreak());
        assertEquals(0, r.streakBonusXp());
        assertEquals(0, r.xpEarned());
    }

    /** Eng yaxshi natija barcha qiyinliklar bo'yicha qidiriladi: «era:temuriylar:» prefiksi. */
    @Test
    void bestIsLookedUpAcrossDifficulties() {
        previous("era:temuriylar:easy", 5, 5);
        submitEra(Difficulty.HARD, "xxxxx");

        verify(results).findByProfileIdAndScopeStartingWith(PROFILE_ID, PREFIX);
    }

    // ============================ Topishmoq o'zgarmaydi ============================

    @Test
    void riddleFirstOfDayGivesXpWithoutStreakBonus() {
        questions(1);
        when(results.existsByProfileIdAndScopeAndCreatedAtAfter(any(), any(), any())).thenReturn(false);

        SubmitResult r = service.submit("client-7", "riddle", null, List.of(new AnswerItem(1L, 1, null)));

        assertTrue(r.firstAttempt());
        assertEquals(10, r.xpEarned());
        assertEquals(0, r.streakBonusXp());
    }

    @Test
    void riddleRepeatSameDayGivesNoXp() {
        questions(1);
        when(results.existsByProfileIdAndScopeAndCreatedAtAfter(any(), any(), any())).thenReturn(true);

        SubmitResult r = service.submit("client-7", "riddle", null, List.of(new AnswerItem(1L, 1, null)));

        assertFalse(r.firstAttempt());
        assertFalse(r.recordBeaten());
        assertEquals(0, r.xpEarned());
    }
}
