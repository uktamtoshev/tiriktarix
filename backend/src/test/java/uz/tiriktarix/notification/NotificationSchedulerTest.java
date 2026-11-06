package uz.tiriktarix.notification;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;
import uz.tiriktarix.assignment.AssignmentService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;

/** Tungi bildirishnomalar (B29): kimga, qaysi oraliqda, qancha — soat tashqaridan beriladi. */
class NotificationSchedulerTest {

    private final AssignmentService assignments = mock(AssignmentService.class);
    private final NotificationService notifications = mock(NotificationService.class);
    private final NotificationRepository repository = mock(NotificationRepository.class);
    private final LearnerProfileRepository profiles = mock(LearnerProfileRepository.class);
    private final NotificationScheduler scheduler =
            new NotificationScheduler(assignments, notifications, repository, profiles);

    private final ZonedDateTime now = ZonedDateTime.of(2026, 11, 6, 20, 0, 0, 0, NotificationScheduler.TASHKENT);

    private static AssignmentService.Pending pending(long id, List<Long> pupils) {
        return new AssignmentService.Pending(id, 4L, 100L, "Amir Temur", "Амир Темур", pupils);
    }

    @Test
    void dueTomorrowNotifiesOnlyPupilsWhoHaveNotDoneIt() {
        ZonedDateTime from = now.toLocalDate().plusDays(1).atStartOfDay(NotificationScheduler.TASHKENT);
        when(assignments.pendingDueBetween(from.toOffsetDateTime(), from.plusDays(1).toOffsetDateTime()))
                .thenReturn(List.of(pending(9L, List.of(1L, 2L))));
        when(assignments.pendingDueBetween(now.minusDays(1).toOffsetDateTime(), now.toOffsetDateTime()))
                .thenReturn(List.of());

        scheduler.dueTomorrow(now);

        verify(notifications).notifyPupilOnce(eq(1L), eq(Notification.DUE_TOMORROW), any(), any());
        verify(notifications).notifyPupilOnce(eq(2L), eq(Notification.DUE_TOMORROW), any(), any());
        verify(notifications, never()).notifyTeacherOnce(any(), any(), any(), any());
    }

    @Test
    void teacherGetsOverdueWithCountButNotWhenEveryoneDidIt() {
        ZonedDateTime from = now.toLocalDate().plusDays(1).atStartOfDay(NotificationScheduler.TASHKENT);
        when(assignments.pendingDueBetween(from.toOffsetDateTime(), from.plusDays(1).toOffsetDateTime()))
                .thenReturn(List.of());
        when(assignments.pendingDueBetween(now.minusDays(1).toOffsetDateTime(), now.toOffsetDateTime()))
                .thenReturn(List.of(pending(9L, List.of(1L, 2L, 3L)), pending(10L, List.of())));

        scheduler.dueTomorrow(now);

        ArgumentCaptor<NotificationMessages.Message> msg = ArgumentCaptor.forClass(NotificationMessages.Message.class);
        verify(notifications, times(1)).notifyTeacherOnce(eq(100L), eq(Notification.TEACHER_OVERDUE), msg.capture(), any());
        org.junit.jupiter.api.Assertions.assertEquals("Amir Temur: 3 o'quvchi bajarmadi", msg.getValue().titleUz());
    }

    @Test
    void weekSummarySkipsGuestsAndStaff() {
        LearnerProfile pupil = new LearnerProfile("c1");
        ReflectionTestUtils.setField(pupil, "id", 1L);
        pupil.attachTo(10L);
        LearnerProfile guest = new LearnerProfile("c2");
        ReflectionTestUtils.setField(guest, "id", 2L);
        LearnerProfile staff = new LearnerProfile("c3");
        ReflectionTestUtils.setField(staff, "id", 3L);
        staff.attachTo(11L);
        when(repository.weekTotalsSince(any())).thenReturn(List.of(
                new Object[] {1L, 40L, 3L}, new Object[] {2L, 10L, 1L}, new Object[] {3L, 5L, 1L}));
        when(profiles.staffProfileIds()).thenReturn(List.of(3L));
        when(profiles.findAllById(any())).thenReturn(List.of(pupil, guest, staff));

        scheduler.weekSummary(now);

        verify(notifications, times(1)).notifyPupilOnce(eq(1L), eq(Notification.WEEK_SUMMARY), any(), any());
        verify(notifications, never()).notifyPupilOnce(eq(2L), any(), any(), any());
        verify(notifications, never()).notifyPupilOnce(eq(3L), any(), any(), any());
    }

    @Test
    void cleanupDeletesRowsOlderThanNinetyDays() {
        OffsetDateTime t = OffsetDateTime.now();
        scheduler.cleanup(t);
        verify(repository).deleteByCreatedAtBefore(t.minusDays(90));
    }
}
