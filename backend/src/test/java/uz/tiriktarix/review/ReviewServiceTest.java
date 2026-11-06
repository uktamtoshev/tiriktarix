package uz.tiriktarix.review;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.quiz.QuizQuestion;
import uz.tiriktarix.quiz.QuizQuestionRepository;
import uz.tiriktarix.quiz.QuizService.AnswerItem;
import uz.tiriktarix.quiz.QuizService.AnswerReview;
import uz.tiriktarix.review.ReviewService.ReviewSubmitResult;
import uz.tiriktarix.review.ReviewService.ReviewSummary;

/**
 * Xatolar daftari (B11): yozuvlarning hayot sikli va oraliqlar. Sof mantiq
 * {@link ReviewItem} da, xizmat esa uni repozitoriy va XP bilan bog'laydi.
 */
class ReviewServiceTest {

    private static final long PROFILE_ID = 5L;
    private static final String CLIENT = "client-7";

    private final ReviewItemRepository items = mock(ReviewItemRepository.class);
    private final QuizQuestionRepository questions = mock(QuizQuestionRepository.class);
    private final ProfileService profiles = mock(ProfileService.class);
    private final ReviewService service = new ReviewService(items, questions, profiles);

    private final LearnerProfile profile = new LearnerProfile(CLIENT);

    ReviewServiceTest() {
        ReflectionTestUtils.setField(profile, "id", PROFILE_ID);
        when(profiles.getOrCreate(CLIENT)).thenReturn(profile);
        when(profiles.find(CLIENT)).thenReturn(Optional.of(profile));
        when(profiles.recordActivity(eq(CLIENT), anyInt())).thenReturn(profile);
    }

    private static AnswerReview wrong(long questionId) {
        return new AnswerReview(questionId, 0, 1, false, null, null);
    }

    private static AnswerReview right(long questionId) {
        return new AnswerReview(questionId, 1, 1, true, null, null);
    }

    /** To'g'ri javob — 1-variant. */
    private QuizQuestion question(long id) {
        QuizQuestion q = new QuizQuestion();
        ReflectionTestUtils.setField(q, "id", id);
        q.setOptions(List.of("a", "b", "c"));
        q.setCorrectIndex(1);
        when(questions.findById(id)).thenReturn(Optional.of(q));
        return q;
    }

    private ReviewItem item(long questionId) {
        ReviewItem it = new ReviewItem(PROFILE_ID, questionId, OffsetDateTime.now());
        when(items.findByProfileIdAndQuestionId(PROFILE_ID, questionId)).thenReturn(Optional.of(it));
        return it;
    }

    // ============================ recordFromQuiz ============================

    @Test
    void recordFromQuizCreatesItemOnlyForWrongAnswers() {
        when(items.findByProfileIdAndQuestionId(anyLong(), anyLong())).thenReturn(Optional.empty());

        service.recordFromQuiz(PROFILE_ID, List.of(wrong(1L), right(2L), wrong(3L)));

        ArgumentCaptor<ReviewItem> captor = ArgumentCaptor.forClass(ReviewItem.class);
        verify(items, org.mockito.Mockito.times(2)).save(captor.capture());
        List<ReviewItem> saved = captor.getAllValues();
        assertEquals(List.of(1L, 3L), saved.stream().map(ReviewItem::getQuestionId).toList());
        for (ReviewItem it : saved) {
            assertEquals(0, it.getBox());
            assertEquals(1, it.getWrongCount());
            assertTrue(it.isOpen());
            assertFalse(it.getDueAt().isAfter(OffsetDateTime.now()));
        }
    }

    @Test
    void recordFromQuizIncrementsWrongCountWithoutDuplicate() {
        ReviewItem existing = item(1L);
        existing.recordCorrect(OffsetDateTime.now()); // quti 1, muddat ertaga

        service.recordFromQuiz(PROFILE_ID, List.of(wrong(1L)));

        assertEquals(2, existing.getWrongCount());
        assertEquals(0, existing.getBox());
        assertEquals(0, existing.getCorrectStreak());
        assertFalse(existing.getDueAt().isAfter(OffsetDateTime.now()));
        verify(items).save(existing);
    }

    @Test
    void recordFromQuizReopensClosedItem() {
        ReviewItem closed = item(1L);
        closed.recordCorrect(OffsetDateTime.now());
        assertTrue(closed.recordCorrect(OffsetDateTime.now()));
        assertFalse(closed.isOpen());

        service.recordFromQuiz(PROFILE_ID, List.of(wrong(1L)));

        assertTrue(closed.isOpen());
        assertNull(closed.getClosedAt());
        assertEquals(0, closed.getBox());
        assertEquals(2, closed.getWrongCount());
    }

    // ============================ Oraliqlar ============================

    @Test
    void intervalsAreOneThreeSevenFourteen() {
        assertEquals(List.of(1, 3, 7, 14), java.util.Arrays.stream(ReviewItem.INTERVAL_DAYS).boxed().toList());
    }

    @Test
    void correctAnswerSetsDueByBoxInterval() {
        OffsetDateTime now = OffsetDateTime.parse("2026-01-10T10:00:00Z");
        ReviewItem it = new ReviewItem(PROFILE_ID, 1L, now);

        assertFalse(it.recordCorrect(now));
        assertEquals(1, it.getBox());
        assertEquals(now.plusDays(1), it.getDueAt());
    }

    /** Quti 2 ga yetgan yozuv: keyingi to'g'ri javobdan so'ng quti 3 → 7 kun. */
    @Test
    void boxTwoThenCorrectGivesSevenDays() {
        OffsetDateTime now = OffsetDateTime.parse("2026-01-10T10:00:00Z");
        ReviewItem it = new ReviewItem(PROFILE_ID, 1L, now);
        ReflectionTestUtils.setField(it, "box", 2);

        it.recordCorrect(now);

        assertEquals(3, it.getBox());
        assertEquals(now.plusDays(7), it.getDueAt());
    }

    @Test
    void boxNeverExceedsFourAndUsesFourteenDays() {
        OffsetDateTime now = OffsetDateTime.parse("2026-01-10T10:00:00Z");
        ReviewItem it = new ReviewItem(PROFILE_ID, 1L, now);
        ReflectionTestUtils.setField(it, "box", 4);

        it.recordCorrect(now);

        assertEquals(4, it.getBox());
        assertEquals(now.plusDays(14), it.getDueAt());
    }

    // ============================ submit ============================

    @Test
    void firstCorrectMovesToBoxOneAndGivesNoXp() {
        question(1L);
        ReviewItem it = item(1L);

        ReviewSubmitResult r = service.submit(CLIENT, List.of(new AnswerItem(1L, 1, null)));

        assertEquals(1, r.score());
        assertEquals(1, r.total());
        assertEquals(0, r.closedCount());
        assertEquals(0, r.xpEarned());
        assertFalse(r.firstAttempt());
        assertTrue(r.newlyUnlocked().isEmpty());
        assertEquals(1, it.getBox());
        assertTrue(it.isOpen());
        Duration untilDue = Duration.between(OffsetDateTime.now(), it.getDueAt());
        assertTrue(untilDue.compareTo(Duration.ofHours(23)) > 0 && untilDue.compareTo(Duration.ofHours(25)) < 0);
        verify(profiles).recordActivity(CLIENT, 0);
    }

    @Test
    void secondCorrectInARowClosesAndGivesFiveXp() {
        question(1L);
        ReviewItem it = item(1L);
        it.recordCorrect(OffsetDateTime.now().minusDays(1)); // bitta to'g'ri javob allaqachon bor

        ReviewSubmitResult r = service.submit(CLIENT, List.of(new AnswerItem(1L, 1, null)));

        assertEquals(1, r.closedCount());
        assertEquals(5, r.xpEarned());
        assertNotNull(it.getClosedAt());
        verify(profiles).recordActivity(CLIENT, 5);
    }

    /** Cheat: xato yuborish → qayta ochish → ikki to'g'ri javob tsikli XP ni qayta bermaydi. */
    @Test
    void reopenedItemClosesAgainWithoutSecondPayout() {
        question(1L);
        ReviewItem it = item(1L);
        it.recordCorrect(OffsetDateTime.now().minusDays(1));
        assertEquals(5, service.submit(CLIENT, List.of(new AnswerItem(1L, 1, null))).xpEarned());
        assertTrue(it.isXpPaid());

        it.recordWrong(OffsetDateTime.now()); // sinov yana noto'g'ri yuborildi: yozuv qayta ochildi
        assertTrue(it.isOpen());
        assertTrue(it.isXpPaid(), "qayta ochilish bayroqni o'zgartirmaydi");

        service.submit(CLIENT, List.of(new AnswerItem(1L, 1, null)));
        ReviewSubmitResult second = service.submit(CLIENT, List.of(new AnswerItem(1L, 1, null)));

        assertEquals(1, second.closedCount(), "yozuv yopildi");
        assertEquals(0, second.xpEarned(), "lekin XP qayta berilmadi");
    }

    @Test
    void ownerCheckBlocksLinkedProfileForOthersButNotGuests() {
        LearnerProfile linked = new LearnerProfile("owner-1");
        ReflectionTestUtils.setField(linked, "userId", 9L);
        when(profiles.find("owner-1")).thenReturn(Optional.of(linked));
        when(profiles.find("guest-1")).thenReturn(Optional.of(new LearnerProfile("guest-1")));

        assertThrows(ResponseStatusException.class, () -> service.requireOwnerIfLinked("owner-1", null));
        assertThrows(ResponseStatusException.class, () -> service.requireOwnerIfLinked("owner-1", "other"));
        service.requireOwnerIfLinked("owner-1", "owner-1");
        service.requireOwnerIfLinked("guest-1", null);
        service.requireOwnerIfLinked("nobody", null);
    }

    @Test
    void clampLimitWithIdsKeepsAllRequestedQuestions() {
        List<Long> ids = new ArrayList<>();
        for (long i = 1; i <= 30; i++) {
            ids.add(i);
        }
        assertEquals(30, ReviewService.clampLimit(null, ids));
        assertEquals(ReviewService.DEFAULT_LIMIT, ReviewService.clampLimit(null, null));
        assertEquals(5, ReviewService.clampLimit(5, ids));
    }

    @Test
    void wrongAnswerResetsBoxAndStreak() {
        question(1L);
        ReviewItem it = item(1L);
        it.recordCorrect(OffsetDateTime.now());

        ReviewSubmitResult r = service.submit(CLIENT, List.of(new AnswerItem(1L, 0, null)));

        assertEquals(0, r.score());
        assertEquals(0, r.xpEarned());
        assertEquals(0, it.getBox());
        assertEquals(0, it.getCorrectStreak());
        assertEquals(2, it.getWrongCount());
        assertTrue(it.isOpen());
        assertFalse(r.reviews().get(0).correct());
        assertEquals(1, r.reviews().get(0).correctIndex());
    }

    @Test
    void questionNotInNotebookIsRejected() {
        question(1L);
        when(items.findByProfileIdAndQuestionId(PROFILE_ID, 1L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.submit(CLIENT, List.of(new AnswerItem(1L, 1, null))));

        assertEquals(400, ex.getStatusCode().value());
        verify(profiles, never()).recordActivity(any(), anyInt());
    }

    @Test
    void closedQuestionIsRejected() {
        question(1L);
        ReviewItem it = item(1L);
        it.recordCorrect(OffsetDateTime.now());
        it.recordCorrect(OffsetDateTime.now());

        assertThrows(ResponseStatusException.class,
                () -> service.submit(CLIENT, List.of(new AnswerItem(1L, 1, null))));
    }

    @Test
    void duplicateAndEmptyAnswersAreRejected() {
        assertThrows(ResponseStatusException.class, () -> service.submit(CLIENT, List.of()));
        assertThrows(ResponseStatusException.class, () -> service.submit(CLIENT,
                List.of(new AnswerItem(1L, 1, null), new AnswerItem(1L, 1, null))));
    }

    // ============================ quiz / summary ============================

    @Test
    void quizReturnsOnlyDueItems() {
        QuizQuestion q1 = question(1L);
        ReviewItem due = new ReviewItem(PROFILE_ID, 1L, OffsetDateTime.now().minusHours(1));
        when(items.findByProfileIdAndClosedAtIsNullAndDueAtLessThanEqualOrderByDueAtAsc(eq(PROFILE_ID), any()))
                .thenReturn(List.of(due));
        when(questions.findAllById(List.of(1L))).thenReturn(List.of(q1));

        var result = service.quiz(CLIENT, 10, null);

        assertEquals(1, result.size());
        assertEquals(1L, result.get(0).id());
        verify(items, never()).findByProfileIdAndQuestionIdInAndClosedAtIsNull(anyLong(), any());
    }

    @Test
    void quizWithIdsUsesThemWithoutDueCheck() {
        QuizQuestion q2 = question(2L);
        when(items.findByProfileIdAndQuestionIdInAndClosedAtIsNull(eq(PROFILE_ID), any()))
                .thenReturn(List.of(new ReviewItem(PROFILE_ID, 2L, OffsetDateTime.now().plusDays(3))));
        when(questions.findAllById(List.of(2L))).thenReturn(List.of(q2));

        var result = service.quiz(CLIENT, 10, List.of(2L, 9L));

        assertEquals(List.of(2L), result.stream().map(d -> d.id()).toList());
    }

    @Test
    void quizRespectsLimit() {
        List<ReviewItem> many = new ArrayList<>();
        List<QuizQuestion> qs = new ArrayList<>();
        for (long id = 1; id <= 15; id++) {
            many.add(new ReviewItem(PROFILE_ID, id, OffsetDateTime.now().minusHours(1)));
        }
        when(items.findByProfileIdAndClosedAtIsNullAndDueAtLessThanEqualOrderByDueAtAsc(eq(PROFILE_ID), any()))
                .thenReturn(many);
        when(questions.findAllById(any())).thenAnswer(inv -> {
            qs.clear();
            for (Long id : (Iterable<Long>) inv.getArgument(0)) {
                QuizQuestion q = new QuizQuestion();
                ReflectionTestUtils.setField(q, "id", id);
                q.setOptions(List.of("a"));
                qs.add(q);
            }
            return qs;
        });

        assertEquals(10, service.quiz(CLIENT, 10, null).size());
        assertEquals(ReviewService.DEFAULT_LIMIT, ReviewService.clampLimit(null));
        assertEquals(ReviewService.MAX_LIMIT, ReviewService.clampLimit(500));
        assertEquals(1, ReviewService.clampLimit(0));
    }

    @Test
    void summaryCountsOpenDueAndClosed() {
        when(items.countByProfileIdAndClosedAtIsNull(PROFILE_ID)).thenReturn(7L);
        when(items.countByProfileIdAndClosedAtIsNullAndDueAtLessThanEqual(eq(PROFILE_ID), any())).thenReturn(3L);
        when(items.countByProfileIdAndClosedAtIsNotNull(PROFILE_ID)).thenReturn(4L);

        assertEquals(new ReviewSummary(7, 3, 4), service.summary(CLIENT));
    }

    @Test
    void summaryForUnknownProfileIsEmptyAndDoesNotCreateProfile() {
        when(profiles.find("new")).thenReturn(Optional.empty());

        assertEquals(new ReviewSummary(0, 0, 0), service.summary("new"));
        verify(profiles, never()).getOrCreate("new");
    }

    @Test
    void controllerParsesIds() {
        assertEquals(List.of(1L, 2L, 3L), ReviewController.parseIds("1, 2,x,3,2"));
        assertNull(ReviewController.parseIds(null));
        assertNull(ReviewController.parseIds("  "));
        assertTrue(ReviewController.parseIds("abc").isEmpty());
    }
}
