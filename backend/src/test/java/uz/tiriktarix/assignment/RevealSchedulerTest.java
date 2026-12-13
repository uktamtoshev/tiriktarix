package uz.tiriktarix.assignment;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import uz.tiriktarix.notification.Notification;
import uz.tiriktarix.notification.NotificationMessages;
import uz.tiriktarix.notification.NotificationService;
import uz.tiriktarix.quiz.QuizAnswer;
import uz.tiriktarix.quiz.QuizService;
import uz.tiriktarix.review.ReviewService;

/** Halol nazorat (B91): muddatdan keyin xatolar daftari va «Javoblar ochildi» bildirishnomasi. */
class RevealSchedulerTest {

    private final AssignmentService assignments = mock(AssignmentService.class);
    private final ReviewService reviews = mock(ReviewService.class);
    private final NotificationService notifications = mock(NotificationService.class);
    private final RevealScheduler scheduler = new RevealScheduler(assignments, reviews, notifications);
    private final OffsetDateTime now = OffsetDateTime.now();

    private static QuizAnswer answer(long profile, long question, boolean correct) {
        return new QuizAnswer(1L, profile, question, "assignment:42", "ASSIGNMENT", correct ? 0 : 2, correct, false);
    }

    @Test
    @SuppressWarnings("unchecked")
    void recordsOnlyWrongAnswersAndNotifiesSubmitters() {
        Map<Long, List<QuizAnswer>> byProfile = new LinkedHashMap<>();
        byProfile.put(7L, List.of(answer(7, 10, true), answer(7, 11, false)));
        byProfile.put(8L, List.of(answer(8, 10, false), answer(8, 12, false)));
        reveals(new AssignmentService.Revealed(42L, "Temuriylar", "Тимуриды", byProfile));

        scheduler.revealDue(now);

        ArgumentCaptor<List<QuizService.AnswerReview>> seven = ArgumentCaptor.forClass(List.class);
        verify(reviews).recordFromQuiz(eq(7L), seven.capture());
        assertEquals(List.of(11L), seven.getValue().stream().map(QuizService.AnswerReview::questionId).toList());
        assertTrue(seven.getValue().stream().noneMatch(QuizService.AnswerReview::correct));
        ArgumentCaptor<List<QuizService.AnswerReview>> eight = ArgumentCaptor.forClass(List.class);
        verify(reviews).recordFromQuiz(eq(8L), eight.capture());
        assertEquals(List.of(10L, 12L), eight.getValue().stream().map(QuizService.AnswerReview::questionId).toList());

        ArgumentCaptor<Collection<Long>> who = ArgumentCaptor.forClass(Collection.class);
        ArgumentCaptor<NotificationMessages.Message> msg = ArgumentCaptor.forClass(NotificationMessages.Message.class);
        verify(notifications).notifyPupils(who.capture(), eq(Notification.ASSIGNMENT_REVEALED), msg.capture());
        assertEquals(Set.of(7L, 8L), Set.copyOf(who.getValue()));
        assertEquals("/vazifalar/savollar/42", msg.getValue().link());
        assertEquals("Javoblar ochildi: Temuriylar", msg.getValue().titleUz());
        assertEquals("Ответы открыты: Тимуриды", msg.getValue().titleRu());
    }

    @Test
    void allCorrectPupilGetsNotificationButNoNotebookEntry() {
        Map<Long, List<QuizAnswer>> byProfile = Map.of(7L, List.of(answer(7, 10, true)));
        reveals(new AssignmentService.Revealed(42L, "Temuriylar", null, byProfile));
        scheduler.revealDue(now);
        verify(reviews, never()).recordFromQuiz(anyLong(), anyList());
        verify(notifications).notifyPupils(any(), eq(Notification.ASSIGNMENT_REVEALED), any());
    }

    @Test
    void nothingToRevealDoesNothing() {
        when(assignments.dueRevealIds(now)).thenReturn(List.of());
        scheduler.revealDue(now);
        verifyNoInteractions(reviews, notifications);
    }

    @Test
    void scheduledEntryDoesNotThrow() {
        when(assignments.dueRevealIds(any())).thenThrow(new IllegalStateException("db"));
        assertDoesNotThrow(() -> scheduler.revealDue());
    }

    /** Bitta topshiriq yiqilsa, qolganlari baribir ochiladi (har biri o'z tranzaksiyasida). */
    @Test
    void failureOfOneAssignmentDoesNotBlockOthers() {
        when(assignments.dueRevealIds(now)).thenReturn(List.of(41L, 42L));
        when(assignments.claimReveal(41L, now)).thenThrow(new IllegalStateException("db"));
        when(assignments.claimReveal(42L, now)).thenReturn(Optional.of(
                new AssignmentService.Revealed(42L, "Temuriylar", null, Map.of(7L, List.of(answer(7, 10, false))))));

        assertDoesNotThrow(() -> scheduler.revealDue(now));

        verify(reviews).recordFromQuiz(eq(7L), anyList());
        verify(notifications).notifyPupils(any(), eq(Notification.ASSIGNMENT_REVEALED), any());
    }

    private void reveals(AssignmentService.Revealed r) {
        when(assignments.dueRevealIds(now)).thenReturn(List.of(r.assignmentId()));
        when(assignments.claimReveal(r.assignmentId(), now)).thenReturn(Optional.of(r));
    }
}
