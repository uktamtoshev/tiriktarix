package uz.tiriktarix.quiz;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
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
import uz.tiriktarix.film.Film;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmWatchService;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.review.ReviewService;
import uz.tiriktarix.quiz.QuizService.AnswerItem;
import uz.tiriktarix.quiz.QuizService.Difficulty;

/**
 * V335: submit har bir savol uchun quiz_answers yozuvini qoldiradi. Bu yozuvlar
 * keyin xatolar daftari va o'qituvchi hisobotiga asos bo'ladi — shuning uchun
 * resultId, scope, source va correct aynan to'g'ri bo'lishi tekshiriladi.
 */
class QuizServiceSubmitAnswersTest {

    private static final long PROFILE_ID = 5L;
    private static final long RESULT_ID = 77L;
    private static final long ERA_ID = 3L;

    private final QuizQuestionRepository questions = mock(QuizQuestionRepository.class);
    private final QuizResultRepository results = mock(QuizResultRepository.class);
    private final QuizAnswerRepository answers = mock(QuizAnswerRepository.class);
    private final EraRepository eras = mock(EraRepository.class);
    private final FilmRepository films = mock(FilmRepository.class);
    private final FilmWatchService filmWatches = mock(FilmWatchService.class);
    private final ProfileService profiles = mock(ProfileService.class);
    private final AvatarService avatars = mock(AvatarService.class);
    private final ReviewService reviews = mock(ReviewService.class);
    private final QuizService service = new QuizService(questions, results, answers,
            mock(HeroRepository.class), eras, films, filmWatches, profiles, avatars,
            new AppProperties(null, null, new AppProperties.Quiz(5, 10, 5, 10), null, null, null, null),
            reviews);

    private final LearnerProfile profile = new LearnerProfile("client-7");

    QuizServiceSubmitAnswersTest() {
        ReflectionTestUtils.setField(profile, "id", PROFILE_ID);
        when(profiles.getOrCreate("client-7")).thenReturn(profile);
        when(profiles.recordActivity(any(), anyInt())).thenReturn(profile);
        when(profiles.recordActivityDetailed(any(), anyInt())).thenReturn(
                new ProfileService.Activity(profile, new LearnerProfile.TouchResult(false, false, 0, false)));
        // saveAndFlush bazadagi kabi id beradi — javoblar shu id ga bog'lanadi
        when(results.saveAndFlush(any())).thenAnswer(inv -> {
            QuizResult r = inv.getArgument(0);
            ReflectionTestUtils.setField(r, "id", RESULT_ID);
            return r;
        });
        Era era = new Era();
        ReflectionTestUtils.setField(era, "id", ERA_ID);
        when(eras.findByCode("temuriylar")).thenReturn(Optional.of(era));
    }

    /** Davr savoli: to'g'ri javob — 1-variant. */
    private QuizQuestion question(long id) {
        QuizQuestion q = new QuizQuestion();
        ReflectionTestUtils.setField(q, "id", id);
        q.setEraId(ERA_ID);
        q.setOptions(List.of("a", "b", "c"));
        q.setCorrectIndex(1);
        when(questions.findById(id)).thenReturn(Optional.of(q));
        return q;
    }

    private List<QuizAnswer> saved() {
        @SuppressWarnings("unchecked")
        ArgumentCaptor<Iterable<QuizAnswer>> captor = ArgumentCaptor.forClass(Iterable.class);
        verify(answers).saveAll(captor.capture());
        List<QuizAnswer> list = new ArrayList<>();
        captor.getValue().forEach(list::add);
        return list;
    }

    // ============================ Davr sinovi ============================

    /** 3 javob → 3 yozuv: resultId, profileId, scope (qiyinlik bilan), source QUIZ, correct. */
    @Test
    void eraSubmitWritesOneRowPerQuestion() {
        question(1L);
        question(2L);
        question(3L);

        service.submit("client-7", "era:temuriylar", Difficulty.MEDIUM, List.of(
                new AnswerItem(1L, 1, null),
                new AnswerItem(2L, 0, null),
                new AnswerItem(3L, 1, Boolean.TRUE)));

        List<QuizAnswer> rows = saved();
        assertEquals(3, rows.size());
        for (QuizAnswer row : rows) {
            assertEquals(RESULT_ID, row.getResultId());
            assertEquals(PROFILE_ID, row.getProfileId());
            assertEquals("era:temuriylar:medium", row.getScope());
            assertEquals(QuizAnswer.SOURCE_QUIZ, row.getSource());
        }
        assertEquals(1L, rows.get(0).getQuestionId());
        assertTrue(rows.get(0).isCorrect());
        assertEquals(1, rows.get(0).getChosenIndex());
        assertFalse(rows.get(1).isCorrect());
        assertEquals(0, rows.get(1).getChosenIndex());
        // hintUsed: null → false, true → true
        assertFalse(rows.get(0).isHintUsed());
        assertTrue(rows.get(2).isHintUsed());
    }

    /** Qayta urinish (XP yo'q) ham yoziladi — xatolar daftariga to'liq tarix kerak. */
    @Test
    void repeatAttemptIsRecordedToo() {
        question(1L);
        // Avvalgi natija 100% — bu urinish uni oshira olmaydi (V339: XP rekord uchun)
        when(results.findByProfileIdAndScopeStartingWith(PROFILE_ID, "era:temuriylar:"))
                .thenReturn(List.of(new QuizResult(PROFILE_ID, "era:temuriylar:easy", 1, 1, 15)));

        var result = service.submit("client-7", "era:temuriylar", Difficulty.EASY,
                List.of(new AnswerItem(1L, 1, null)));

        assertFalse(result.firstAttempt());
        assertEquals(1, saved().size());
    }

    /** Xatolar daftari (V338): submit natijadagi javoblarni daftarga uzatadi. */
    @Test
    void submitPassesReviewsToNotebook() {
        question(1L);
        question(2L);

        service.submit("client-7", "era:temuriylar", Difficulty.EASY, List.of(
                new AnswerItem(1L, 1, null), new AnswerItem(2L, 0, null)));

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<QuizService.AnswerReview>> captor = ArgumentCaptor.forClass(List.class);
        verify(reviews).recordFromQuiz(org.mockito.ArgumentMatchers.eq(PROFILE_ID), captor.capture());
        assertEquals(2, captor.getValue().size());
        assertTrue(captor.getValue().get(0).correct());
        assertFalse(captor.getValue().get(1).correct());
    }

    // ============================ Film va topishmoq ============================

    @Test
    void filmSubmitHasSourceFilm() {
        question(1L);
        Film film = new Film();
        ReflectionTestUtils.setField(film, "id", 9L);
        ReflectionTestUtils.setField(film, "eraId", ERA_ID);
        when(films.findById(9L)).thenReturn(Optional.of(film));
        when(filmWatches.hasCompletedWatch(anyLong(), anyLong())).thenReturn(false);

        service.submit("client-7", "film:9", null, List.of(new AnswerItem(1L, 2, null)));

        QuizAnswer row = saved().get(0);
        assertEquals(QuizAnswer.SOURCE_FILM, row.getSource());
        assertEquals("film:9", row.getScope());
        assertFalse(row.isCorrect());
        assertEquals(RESULT_ID, row.getResultId());
    }

    @Test
    void riddleSubmitHasSourceRiddle() {
        question(1L);

        service.submit("client-7", "riddle", null, List.of(new AnswerItem(1L, 1, null)));

        List<QuizAnswer> rows = saved();
        assertEquals(1, rows.size());
        assertEquals(QuizAnswer.SOURCE_RIDDLE, rows.get(0).getSource());
        assertEquals("riddle", rows.get(0).getScope());
        assertTrue(rows.get(0).isCorrect());
    }

    // ============================ Sof mantiq ============================

    @Test
    void sourceOfMapsEveryScope() {
        assertEquals(QuizAnswer.SOURCE_RIDDLE, QuizService.sourceOf(new QuizService.Scope.Riddle()));
        assertEquals(QuizAnswer.SOURCE_FILM, QuizService.sourceOf(new QuizService.Scope.FilmScope(new Film())));
        assertEquals(QuizAnswer.SOURCE_QUIZ, QuizService.sourceOf(new QuizService.Scope.EraScope(1L)));
        assertEquals(QuizAnswer.SOURCE_QUIZ, QuizService.sourceOf(new QuizService.Scope.HeroScope(1L)));
    }

    /** Eski mijoz hintUsed yubormaydi — record null qabul qiladi. */
    @Test
    void answerItemAcceptsMissingHint() {
        AnswerItem item = new AnswerItem(1L, 0, null);
        assertNull(item.hintUsed());
    }

    // ======================= Hajm va takrorlarga qarshi =======================

    @Test
    void duplicateQuestionIdsAreRejected() {
        question(1L);

        org.springframework.web.server.ResponseStatusException ex = org.junit.jupiter.api.Assertions.assertThrows(
                org.springframework.web.server.ResponseStatusException.class,
                () -> service.submit("client-7", "era:temuriylar", Difficulty.EASY, List.of(
                        new AnswerItem(1L, 1, null), new AnswerItem(1L, 1, null))));
        assertEquals(400, ex.getStatusCode().value());
        org.mockito.Mockito.verify(answers, org.mockito.Mockito.never()).saveAll(any());
    }

    @Test
    void tooManyAnswersAreRejected() {
        List<AnswerItem> many = new ArrayList<>();
        for (long i = 1; i <= QuizService.MAX_ANSWERS + 1; i++) {
            many.add(new AnswerItem(i, 0, null));
        }

        org.springframework.web.server.ResponseStatusException ex = org.junit.jupiter.api.Assertions.assertThrows(
                org.springframework.web.server.ResponseStatusException.class,
                () -> service.submit("client-7", "era:temuriylar", Difficulty.EASY, many));
        assertEquals(400, ex.getStatusCode().value());
        org.mockito.Mockito.verify(questions, org.mockito.Mockito.never()).findById(anyLong());
    }

    @Test
    void riddleAcceptsOnlyOneAnswer() {
        question(1L);
        question(2L);

        org.springframework.web.server.ResponseStatusException ex = org.junit.jupiter.api.Assertions.assertThrows(
                org.springframework.web.server.ResponseStatusException.class,
                () -> service.submit("client-7", "riddle", Difficulty.EASY, List.of(
                        new AnswerItem(1L, 1, null), new AnswerItem(2L, 1, null))));
        assertEquals(400, ex.getStatusCode().value());
    }
}
