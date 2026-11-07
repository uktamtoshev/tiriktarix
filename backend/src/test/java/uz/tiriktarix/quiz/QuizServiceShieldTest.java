package uz.tiriktarix.quiz;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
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
    private final QuizService service = new QuizService(questions, results, mock(QuizAnswerRepository.class),
            mock(HeroRepository.class), eras, mock(FilmRepository.class), mock(FilmWatchService.class),
            profiles, mock(AvatarService.class),
            new AppProperties(null, null, new AppProperties.Quiz(5, 10, 5, 10), null, null, null, null),
            mock(ReviewService.class));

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
        return service.submit("client-7", "era:temuriylar", QuizService.Difficulty.EASY, answers);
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
}
