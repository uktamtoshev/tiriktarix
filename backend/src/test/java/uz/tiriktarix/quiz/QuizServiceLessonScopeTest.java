package uz.tiriktarix.quiz;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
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
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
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
import uz.tiriktarix.quiz.QuizService.Difficulty;
import uz.tiriktarix.quiz.QuizService.SubmitResult;
import uz.tiriktarix.review.ReviewService;

/**
 * B71 «Mikro-dars»: {@code lesson:{kind}:{key}:{index}} scope i. XP faqat shu
 * darsning birinchi urinishida (to'g'ri javob × lesson-xp-per-correct), takrorda 0;
 * savol dars mavzusiga (davr) tegishli bo'lishi shart; noto'g'ri manzil 400 beradi.
 */
class QuizServiceLessonScopeTest {

    private static final long PROFILE_ID = 5L;
    private static final long ERA_ID = 3L;
    private static final long OTHER_ERA_ID = 4L;
    private static final String SCOPE = "lesson:era:temuriylar:2";

    private final QuizQuestionRepository questions = mock(QuizQuestionRepository.class);
    private final QuizResultRepository results = mock(QuizResultRepository.class);
    private final QuizAnswerRepository answers = mock(QuizAnswerRepository.class);
    private final EraRepository eras = mock(EraRepository.class);
    private final ProfileService profiles = mock(ProfileService.class);
    private final QuizService service = new QuizService(questions, results, answers,
            mock(HeroRepository.class), eras, mock(FilmRepository.class), mock(FilmWatchService.class),
            profiles, mock(AvatarService.class),
            new AppProperties(null, null, new AppProperties.Quiz(5, 10, 5, 10, 5, 3, 5), null, null, null, null),
            mock(ReviewService.class));

    private final LearnerProfile profile = new LearnerProfile("client-7");

    QuizServiceLessonScopeTest() {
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

    private void question(long id, long eraId) {
        QuizQuestion q = new QuizQuestion();
        ReflectionTestUtils.setField(q, "id", id);
        q.setEraId(eraId);
        q.setOptions(List.of("a", "b", "c"));
        q.setCorrectIndex(1);
        when(questions.findById(id)).thenReturn(Optional.of(q));
    }

    /** {@code pattern}: 'x' — to'g'ri, '.' — xato. */
    private SubmitResult submitLesson(String scope, String pattern) {
        List<AnswerItem> items = new ArrayList<>();
        for (int i = 0; i < pattern.length(); i++) {
            question(i + 1, ERA_ID);
            items.add(new AnswerItem((long) (i + 1), pattern.charAt(i) == 'x' ? 1 : 0, null));
        }
        return service.submit("client-7", scope, Difficulty.EASY, items);
    }

    private static void assertBadRequest(Runnable action) {
        ResponseStatusException e = assertThrows(ResponseStatusException.class, action::run);
        assertEquals(HttpStatus.BAD_REQUEST, e.getStatusCode());
    }

    // ============================ XP ============================

    @Test
    void firstAttemptPaysScoreTimesLessonXp() {
        SubmitResult result = submitLesson(SCOPE, "xx.");

        assertTrue(result.firstAttempt());
        assertEquals(2, result.score());
        assertEquals(10, result.xpEarned(), "2 to'g'ri × 5 XP");
        assertEquals(0, result.streakBonusXp());
        assertFalse(result.recordBeaten());
    }

    @Test
    void perfectLessonIsCappedAtFifteen() {
        assertEquals(15, submitLesson(SCOPE, "xxx").xpEarned());
    }

    @Test
    void repeatOfSameLessonPaysNothingEvenWhenBetter() {
        when(results.findByProfileIdAndScope(PROFILE_ID, SCOPE))
                .thenReturn(List.of(new QuizResult(PROFILE_ID, SCOPE, 1, 3, 5)));

        SubmitResult result = submitLesson(SCOPE, "xxx");

        assertFalse(result.firstAttempt());
        assertEquals(0, result.xpEarned());
        assertFalse(result.recordBeaten(), "darsda rekord XP si yo'q");
    }

    @Test
    void anotherLessonOfSameEraIsStillFirstAttempt() {
        when(results.findByProfileIdAndScope(PROFILE_ID, SCOPE))
                .thenReturn(List.of(new QuizResult(PROFILE_ID, SCOPE, 3, 3, 15)));

        SubmitResult result = submitLesson("lesson:era:temuriylar:3", "xx.");

        assertTrue(result.firstAttempt());
        assertEquals(10, result.xpEarned());
    }

    @Test
    void lessonLeavesTheEraRecordUntouched() {
        // era:temuriylar:easy dagi eski natija darsga ta'sir qilmaydi va aksincha
        when(results.findByProfileIdAndScopeStartingWith(PROFILE_ID, "era:temuriylar:"))
                .thenReturn(List.of(new QuizResult(PROFILE_ID, "era:temuriylar:easy", 10, 10, 15)));

        assertTrue(submitLesson(SCOPE, "x.").firstAttempt());
    }

    // ============================ Saqlash ============================

    @Test
    void resultAndAnswersAreStoredUnderTheLessonScopeAsIs() {
        submitLesson(SCOPE, "x.");

        ArgumentCaptor<QuizResult> result = ArgumentCaptor.forClass(QuizResult.class);
        verify(results).saveAndFlush(result.capture());
        assertEquals(SCOPE, result.getValue().getScope(), "qiyinlik qo'shimchasisiz");

        @SuppressWarnings("unchecked")
        ArgumentCaptor<Iterable<QuizAnswer>> rows = ArgumentCaptor.forClass(Iterable.class);
        verify(answers).saveAll(rows.capture());
        rows.getValue().forEach(row -> {
            assertEquals(SCOPE, row.getScope());
            assertEquals(QuizAnswer.SOURCE_QUIZ, row.getSource());
        });
    }

    // ============================ Tegishlilik va manzil ============================

    @Test
    void questionOfAnotherEraIsRejected() {
        question(1, OTHER_ERA_ID);

        assertBadRequest(() -> service.submit("client-7", SCOPE, Difficulty.EASY,
                List.of(new AnswerItem(1L, 1, null))));
    }

    @Test
    void malformedLessonAddressIsBadRequest() {
        for (String bad : List.of("lesson:era:temuriylar:abc", "lesson:era:temuriylar:-1",
                "lesson:era:temuriylar", "lesson:era::2", "lesson:film:3:1", "lesson:riddle:x:1",
                "lesson:era:temuriylar:2:extra", "lesson:era:yoq:0", "lesson:")) {
            assertBadRequest(() -> service.submit("client-7", bad, Difficulty.EASY,
                    List.of(new AnswerItem(1L, 1, null))));
        }
    }

    @Test
    void lessonsDoNotShowUpInBestScores() {
        List<QuizService.BestScore> best = QuizService.bestScoresOf(List.of(
                new QuizResult(PROFILE_ID, SCOPE, 3, 3, 15),
                new QuizResult(PROFILE_ID, "era:temuriylar:easy", 6, 10, 5)));

        assertEquals(1, best.size());
        assertEquals("era:temuriylar", best.get(0).baseScope());
        assertEquals(60, best.get(0).bestPct());
    }
}
