package uz.tiriktarix.quiz;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.config.AppProperties;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.factcard.FactCardRepository;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmWatchService;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.notification.NotificationService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.quiz.QuizService.AnswerItem;
import uz.tiriktarix.quiz.QuizService.SubmitResult;
import uz.tiriktarix.review.ReviewService;

/** B05: xatosiz test (kamida 3 savol) seriya qalqonini beradi; xatoli yoki qisqa test — yo'q. */
class QuizServiceShieldTest {

    private static final long PROFILE_ID = 5L;
    private static final long ERA_ID = 3L;

    private final QuizQuestionRepository questions = mock(QuizQuestionRepository.class);
    private final QuizResultRepository results = mock(QuizResultRepository.class);
    private final EraRepository eras = mock(EraRepository.class);
    private final ProfileService profiles = mock(ProfileService.class);
    private final ReviewService reviews = mock(ReviewService.class);
    private final QuizService service = new QuizService(questions, results, mock(QuizAnswerRepository.class),
            mock(HeroRepository.class), eras, mock(FilmRepository.class), mock(FilmWatchService.class),
            profiles, mock(AvatarService.class),
            new AppProperties(null, null, new AppProperties.Quiz(5, 10, 5, 10), null, null, null, null),
            reviews);

    private final LearnerProfile profile = new LearnerProfile("client-7");

    QuizServiceShieldTest() {
        ReflectionTestUtils.setField(profile, "id", PROFILE_ID);
        when(profiles.getOrCreate("client-7")).thenReturn(profile);
        when(results.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));
        Era era = new Era();
        ReflectionTestUtils.setField(era, "id", ERA_ID);
        when(eras.findByCode("temuriylar")).thenReturn(Optional.of(era));
    }

    private SubmitResult submit(String pattern, LearnerProfile.TouchResult touch) {
        return service.submit("client-7", "era:temuriylar", QuizService.Difficulty.EASY, answers(pattern, touch));
    }

    private List<AnswerItem> answers(String pattern, LearnerProfile.TouchResult touch) {
        when(profiles.recordActivityDetailed(any(), anyInt()))
                .thenReturn(new ProfileService.Activity(profile, touch));
        List<AnswerItem> answers = new ArrayList<>();
        for (int i = 0; i < pattern.length(); i++) {
            long id = i + 1;
            QuizQuestion q = new QuizQuestion();
            ReflectionTestUtils.setField(q, "id", id);
            q.setEraId(ERA_ID);
            q.setOptions(List.of("a", "b", "c"));
            q.setCorrectIndex(1);
            when(questions.findById(id)).thenReturn(Optional.of(q));
            answers.add(new AnswerItem(id, pattern.charAt(i) == 'x' ? 1 : 0, null));
        }
        return answers;
    }

    private static LearnerProfile.TouchResult quiet() {
        return new LearnerProfile.TouchResult(true, false, 0, false);
    }

    @Test
    void perfectTestGrantsShield() {
        SubmitResult r = submit("xxx", quiet());
        assertEquals(1, profile.getStreakShields());
        assertEquals(1, r.streakShields());
        assertTrue(r.shieldGranted());
    }

    @Test
    void repeatedSameQuestionDoesNotCountAsThreeQuestions() {
        List<AnswerItem> same = List.of(new AnswerItem(1L, 1, null), new AnswerItem(1L, 1, null),
                new AnswerItem(1L, 1, null));
        assertEquals(1, QuizService.distinctQuestions(same));
        assertEquals(3, QuizService.distinctQuestions(List.of(new AnswerItem(1L, 1, null),
                new AnswerItem(2L, 1, null), new AnswerItem(3L, 1, null))));
    }

    @Test
    void testWithMistakeGrantsNothing() {
        SubmitResult r = submit("xx.", quiet());
        assertEquals(0, profile.getStreakShields());
        assertEquals(0, r.streakShields());
        assertFalse(r.shieldGranted());
    }

    @Test
    void tooShortPerfectTestGrantsNothing() {
        submit("xx", quiet());
        assertEquals(0, profile.getStreakShields());
    }

    @Test
    void shieldsNeverExceedTwo() {
        submit("xxx", quiet());
        submit("xxx", quiet());
        SubmitResult r = submit("xxx", quiet());
        assertEquals(2, profile.getStreakShields());
        assertEquals(2, r.streakShields());
    }

    @Test
    void resultCarriesShieldUsedAndMilestone() {
        SubmitResult r = submit("x.x", new LearnerProfile.TouchResult(true, true, 7, false));
        assertTrue(r.shieldUsed());
        assertEquals(7, r.milestone());
        SubmitResult plain = submit("x.x", quiet());
        assertFalse(plain.shieldUsed());
        assertEquals(0, plain.milestone());
    }

    // ============================ Halol nazorat (B91) ============================

    private static final Set<Long> TEN = Set.of(1L, 2L, 3L, 4L, 5L, 6L, 7L, 8L, 9L, 10L);

    @Test
    void sealedAssignmentGrantsNoShieldAndSkipsNotebook() {
        SubmitResult r = service.submitAssignment("client-7", 12L, TEN, answers("xxxxxxxxxx", quiet()), true);
        assertEquals(10, r.score());
        assertFalse(r.shieldGranted());
        assertEquals(0, profile.getStreakShields());
        verify(reviews, never()).recordFromQuiz(anyLong(), anyList());
    }

    @Test
    void openAssignmentKeepsOldBehaviour() {
        SubmitResult r = service.submitAssignment("client-7", 12L, TEN, answers("xxxxxxxxx.", quiet()), false);
        assertEquals(9, r.score());
        verify(reviews).recordFromQuiz(org.mockito.ArgumentMatchers.eq(PROFILE_ID), anyList());
        SubmitResult perfect = service.submitAssignment("client-7", 12L, TEN, answers("xxxxxxxxxx", quiet()));
        assertTrue(perfect.shieldGranted());
    }

    @Test
    void bestScoresSkipAssignmentScopes() {
        List<QuizResult> rows = List.of(new QuizResult(PROFILE_ID, "assignment:12", 9, 10, 0),
                new QuizResult(PROFILE_ID, "era:temuriylar:easy", 7, 10, 15));
        List<QuizService.BestScore> best = QuizService.bestScoresOf(rows);
        assertEquals(1, best.size());
        assertEquals("era:temuriylar", best.get(0).baseScope());
    }

    private QuizService serviceWith(HeroRepository heroes, FactCardRepository cards, NotificationService bell) {
        return new QuizService(questions, results, mock(QuizAnswerRepository.class), heroes, eras,
                mock(FilmRepository.class), mock(FilmWatchService.class), profiles, mock(AvatarService.class),
                new AppProperties(null, null, new AppProperties.Quiz(5, 10, 5, 10), null, null, null, null),
                reviews, cards, bell);
    }

    /** Yopiq natijada «Yutuq: Xatosiz test» qo'ng'iroqchasi yo'q — 100 % muddatgacha oshkor bo'lmasin. */
    @Test
    void sealedAssignmentSendsNoAchievementNotification() {
        NotificationService bell = mock(NotificationService.class);
        QuizService withBell = serviceWith(mock(HeroRepository.class), mock(FactCardRepository.class), bell);
        withBell.submitAssignment("client-7", 12L, TEN, answers("xxxxxxxxxx", quiet()), true);
        verify(bell, never()).notifyNewAchievements(any(), any());
        withBell.submitAssignment("client-7", 12L, TEN, answers("xxxxxxxxxx", quiet()), false);
        verify(bell, times(1)).notifyNewAchievements(any(), any());
    }

    /** Tahlil sahifasi: kartochka va qahramon bitta findAllById bilan, findById chaqirilmaydi. */
    @Test
    void reviewAllLoadsCardsAndHeroesInOneQuery() {
        HeroRepository heroes = mock(HeroRepository.class);
        FactCardRepository cards = mock(FactCardRepository.class);
        QuizService svc = serviceWith(heroes, cards, null);
        QuizQuestion q1 = new QuizQuestion();
        ReflectionTestUtils.setField(q1, "id", 1L);
        q1.setCorrectIndex(1);
        q1.setFactCardId(50L);
        q1.setHeroId(70L);
        QuizQuestion q2 = new QuizQuestion();
        ReflectionTestUtils.setField(q2, "id", 2L);
        q2.setCorrectIndex(0);
        q2.setFactCardId(51L);
        FactCard verified = new FactCard();
        ReflectionTestUtils.setField(verified, "id", 50L);
        verified.setVerified(true);
        verified.setFactUz("Fakt");
        FactCard draft = new FactCard();
        ReflectionTestUtils.setField(draft, "id", 51L);
        Hero hero = new Hero();
        ReflectionTestUtils.setField(hero, "id", 70L);
        hero.setSlug("amir-temur");
        when(cards.findAllById(any())).thenReturn(List.of(verified, draft));
        when(heroes.findAllById(any())).thenReturn(List.of(hero));

        List<QuizService.AnswerReview> out = svc.reviewAll(List.of(q1, q2), List.of(
                new QuizAnswer(9L, PROFILE_ID, 1L, "assignment:12", "ASSIGNMENT", 1, true, true),
                new QuizAnswer(9L, PROFILE_ID, 2L, "assignment:12", "ASSIGNMENT", 2, false, false)));

        assertEquals(2, out.size());
        assertTrue(out.get(0).correct());
        assertTrue(out.get(0).hintUsed());
        assertEquals("Fakt", out.get(0).factUz());
        assertEquals("amir-temur", out.get(0).heroSlug());
        assertFalse(out.get(1).correct());
        assertEquals(null, out.get(1).factUz(), "tasdiqlanmagan kartochka berilmaydi");
        verify(questions, never()).findById(anyLong());
        verify(cards, never()).findById(anyLong());
        verify(heroes, never()).findById(anyLong());
    }
}
