package uz.tiriktarix.quiz;

import static org.junit.jupiter.api.Assertions.assertEquals;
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
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.config.AppProperties;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.factcard.FactCardRepository;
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
 * Himoyalar: mikro-dars manzili (indeks darslar sonidan va bolaning navbatidan oshmaydi,
 * savollar soni dars hajmidan oshmaydi) va topshiriq savollari (XP yo'q, faqat o'z ro'yxati).
 */
class QuizServiceGuardsTest {

    private static final long PROFILE_ID = 5L;
    private static final long ERA_ID = 3L;

    private final QuizQuestionRepository questions = mock(QuizQuestionRepository.class);
    private final QuizResultRepository results = mock(QuizResultRepository.class);
    private final QuizAnswerRepository answers = mock(QuizAnswerRepository.class);
    private final EraRepository eras = mock(EraRepository.class);
    private final FactCardRepository cards = mock(FactCardRepository.class);
    private final ProfileService profiles = mock(ProfileService.class);
    private final QuizService service = new QuizService(questions, results, answers,
            mock(HeroRepository.class), eras, mock(FilmRepository.class), mock(FilmWatchService.class),
            profiles, mock(AvatarService.class),
            new AppProperties(null, null, new AppProperties.Quiz(5, 10, 5, 10, 5, 3, 5), null, null, null, null),
            mock(ReviewService.class), cards);

    private final LearnerProfile profile = new LearnerProfile("client-7");

    QuizServiceGuardsTest() {
        ReflectionTestUtils.setField(profile, "id", PROFILE_ID);
        when(profiles.getOrCreate("client-7")).thenReturn(profile);
        when(profiles.recordActivity(any(), anyInt())).thenReturn(profile);
        when(profiles.recordActivityDetailed(any(), anyInt())).thenReturn(
                new ProfileService.Activity(profile, new LearnerProfile.TouchResult(false, false, 0, false)));
        when(results.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));
        Era era = new Era();
        ReflectionTestUtils.setField(era, "id", ERA_ID);
        when(eras.findByCode("temuriylar")).thenReturn(Optional.of(era));
        // 10 ta kartochka, 5 tadan → 2 ta dars
        List<FactCard> fact = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            fact.add(new FactCard());
        }
        when(cards.findByEraIdAndVerifiedTrue(ERA_ID)).thenReturn(fact);
    }

    private void question(long id) {
        QuizQuestion q = new QuizQuestion();
        ReflectionTestUtils.setField(q, "id", id);
        q.setEraId(ERA_ID);
        q.setOptions(List.of("a", "b", "c"));
        q.setCorrectIndex(1);
        when(questions.findById(id)).thenReturn(Optional.of(q));
    }

    private List<AnswerItem> items(int n) {
        List<AnswerItem> list = new ArrayList<>();
        for (int i = 1; i <= n; i++) {
            question(i);
            list.add(new AnswerItem((long) i, 1, null));
        }
        return list;
    }

    private static void assertBad(Runnable action) {
        ResponseStatusException e = assertThrows(ResponseStatusException.class, action::run);
        assertEquals(HttpStatus.BAD_REQUEST, e.getStatusCode());
    }

    // ============================ Mikro-dars ============================

    @Test
    void lessonIndexBeyondTheLessonCountIsRejected() {
        assertBad(() -> service.submit("client-7", "lesson:era:temuriylar:2", Difficulty.EASY, items(3)));
        assertBad(() -> service.submit("client-7", "lesson:era:temuriylar:100000", Difficulty.EASY, items(3)));
    }

    @Test
    void unopenedLessonIsRejectedButNextOneIsPaid() {
        // 0-dars o'tilgan: navbat 1-darsda, 0 va 1 mumkin, boshqasi yo'q
        when(results.countDistinctScopeStartingWith(PROFILE_ID, "lesson:era:temuriylar:")).thenReturn(0L);
        assertBad(() -> service.submit("client-7", "lesson:era:temuriylar:1", Difficulty.EASY, items(3)));

        SubmitResult first = service.submit("client-7", "lesson:era:temuriylar:0", Difficulty.EASY, items(3));
        assertEquals(15, first.xpEarned());
    }

    @Test
    void doneLessonCanBeRepeatedForNothing() {
        when(results.findByProfileIdAndScope(PROFILE_ID, "lesson:era:temuriylar:1"))
                .thenReturn(List.of(new QuizResult(PROFILE_ID, "lesson:era:temuriylar:1", 3, 3, 15)));
        when(results.countDistinctScopeStartingWith(PROFILE_ID, "lesson:era:temuriylar:")).thenReturn(2L);

        SubmitResult again = service.submit("client-7", "lesson:era:temuriylar:1", Difficulty.EASY, items(3));
        assertEquals(0, again.xpEarned());
    }

    @Test
    void lessonWithMoreAnswersThanTheLessonHoldsIsRejected() {
        assertBad(() -> service.submit("client-7", "lesson:era:temuriylar:0", Difficulty.EASY, items(4)));
    }

    // ============================ Topshiriq savollari ============================

    @Test
    void assignmentAnswersPayNoXpAndAreStoredUnderTheAssignmentScope() {
        SubmitResult result = service.submitAssignment("client-7", 9L, Set.of(1L, 2L), items(2));

        assertEquals(2, result.score());
        assertEquals(0, result.xpEarned());
        ArgumentCaptor<QuizResult> saved = ArgumentCaptor.forClass(QuizResult.class);
        verify(results).saveAndFlush(saved.capture());
        assertEquals("assignment:9", saved.getValue().getScope());
        assertTrue(saved.getValue().getXpEarned() == 0);
    }

    @Test
    void assignmentRejectsQuestionsOutsideTheList() {
        assertBad(() -> service.submitAssignment("client-7", 9L, Set.of(1L), items(2)));
    }
}
