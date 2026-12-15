package uz.tiriktarix.notification;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.atomic.AtomicLong;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.chat.ConversationRepository;
import uz.tiriktarix.notification.NotificationMessages.Message;
import uz.tiriktarix.profile.AchievementService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.quiz.QuizResultRepository;

/** Qo'ng'iroqcha (B29): adresat, 60 soniyalik kesh, «o'qildi», takrorni rad etish, yutuqlar. */
class NotificationServiceTest {

    private final NotificationRepository repository = mock(NotificationRepository.class);
    private final LearnerProfileRepository profiles = mock(LearnerProfileRepository.class);
    private final AchievementService achievements = mock(AchievementService.class);
    private final AtomicLong clock = new AtomicLong(1_000_000L);
    private final NotificationService service = new NotificationService(repository, profiles, achievements,
            mock(QuizResultRepository.class), mock(ConversationRepository.class), clock::get);

    private static final Message MSG = Message.of("Salom", "Привет", "/vazifalar");

    private static AuthPrincipal pupil() {
        return new AuthPrincipal(7L, "client-7", "USER");
    }

    private static LearnerProfile profile(long id) {
        LearnerProfile p = new LearnerProfile("client-" + id);
        ReflectionTestUtils.setField(p, "id", id);
        return p;
    }

    private void pupilHasProfile(long id) {
        when(profiles.findByClientId("client-7")).thenReturn(Optional.of(profile(id)));
    }

    // ============================== Kesh ==============================

    @Test
    void unreadIsCachedForSixtySeconds() {
        pupilHasProfile(11L);
        when(repository.countByProfileIdAndReadAtIsNull(11L)).thenReturn(3L);

        assertEquals(3, service.unread(pupil()).unread());
        assertEquals(3, service.unread(pupil()).unread());
        clock.addAndGet(NotificationService.UNREAD_TTL_MS - 1);
        assertEquals(3, service.unread(pupil()).unread());
        verify(repository, times(1)).countByProfileIdAndReadAtIsNull(11L);

        // muddat o'tgach — qayta o'qiladi
        when(repository.countByProfileIdAndReadAtIsNull(11L)).thenReturn(5L);
        clock.addAndGet(2);
        assertEquals(5, service.unread(pupil()).unread());
        verify(repository, times(2)).countByProfileIdAndReadAtIsNull(11L);
    }

    @Test
    void seenInvalidatesCacheSoCountDropsAtOnce() {
        pupilHasProfile(11L);
        when(repository.countByProfileIdAndReadAtIsNull(11L)).thenReturn(3L);
        assertEquals(3, service.unread(pupil()).unread());

        when(repository.countByProfileIdAndReadAtIsNull(11L)).thenReturn(0L);
        service.seen(pupil(), null);

        verify(repository).markAllReadForProfile(eq(11L), any());
        assertEquals(0, service.unread(pupil()).unread());
    }

    @Test
    void writingInvalidatesCacheToo() {
        pupilHasProfile(11L);
        when(repository.countByProfileIdAndReadAtIsNull(11L)).thenReturn(0L);
        assertEquals(0, service.unread(pupil()).unread());

        when(repository.countByProfileIdAndReadAtIsNull(11L)).thenReturn(1L);
        service.notifyPupil(11L, Notification.ASSIGNMENT_NEW, MSG);

        assertEquals(1, service.unread(pupil()).unread());
    }

    @Test
    void feedReadsFreshCountAndRefreshesCache() {
        pupilHasProfile(11L);
        when(repository.countByProfileIdAndReadAtIsNull(11L)).thenReturn(2L);
        Notification n = Notification.forPupil(11L, Notification.ACHIEVEMENT, "Yutuq", "Достижение", null, null, "/profil");
        ReflectionTestUtils.setField(n, "id", 5L);
        when(repository.findByProfileIdOrderByCreatedAtDescIdDesc(eq(11L), any(Pageable.class))).thenReturn(List.of(n));

        NotificationService.Feed feed = service.feed(pupil(), 500);

        assertEquals(2, feed.unread());
        assertEquals(1, feed.items().size());
        assertEquals("ACHIEVEMENT", feed.items().get(0).kind());
        assertFalse(feed.items().get(0).read());
        // limit 30 dan oshmaydi
        ArgumentCaptor<Pageable> page = ArgumentCaptor.forClass(Pageable.class);
        verify(repository).findByProfileIdOrderByCreatedAtDescIdDesc(eq(11L), page.capture());
        assertEquals(NotificationService.MAX_FEED, page.getValue().getPageSize());
        // keyingi count() keshdan — repoga qayta bormaydi
        service.unread(pupil());
        verify(repository, times(1)).countByProfileIdAndReadAtIsNull(11L);
    }

    // ============================== Adresat ==============================

    @Test
    void notifyPupilsWritesOneRowPerProfile() {
        service.notifyPupils(List.of(1L, 2L, 2L, 3L), Notification.ASSIGNMENT_NEW, MSG);

        ArgumentCaptor<Notification> saved = ArgumentCaptor.forClass(Notification.class);
        verify(repository, times(3)).save(saved.capture());
        assertEquals(List.of(1L, 2L, 3L), saved.getAllValues().stream().map(Notification::getProfileId).toList());
        assertTrue(saved.getAllValues().stream().allMatch(n -> n.getTeacherUserId() == null));
        assertEquals("/vazifalar", saved.getAllValues().get(0).getLink());
    }

    @Test
    void teacherIsAddressedByUserIdNotByProfile() {
        AuthPrincipal teacher = new AuthPrincipal(77L, "client-77", "TEACHER");
        when(repository.countByTeacherUserIdAndReadAtIsNull(77L)).thenReturn(4L);

        assertEquals(4, service.unread(teacher).unread());
        verifyNoInteractions(profiles);

        service.notifyTeacher(77L, Notification.TEACHER_NEW_PUPIL, MSG);
        ArgumentCaptor<Notification> saved = ArgumentCaptor.forClass(Notification.class);
        verify(repository).save(saved.capture());
        assertEquals(77L, saved.getValue().getTeacherUserId());
        assertEquals(null, saved.getValue().getProfileId());
    }

    @Test
    void userWithoutProfileGetsEmptyFeedNotAnException() {
        when(profiles.findByClientId("client-7")).thenReturn(Optional.empty());

        NotificationService.Feed feed = service.feed(pupil(), 30);

        assertEquals(0, feed.unread());
        assertTrue(feed.items().isEmpty());
        assertEquals(0, service.unread(pupil()).unread());
        service.seen(pupil(), null);
        verify(repository, never()).markAllReadForProfile(anyLong(), any());
    }

    @Test
    void anonymousPrincipalGetsNothing() {
        assertTrue(service.feed(null, 30).items().isEmpty());
        assertEquals(0, service.unread(null).unread());
    }

    // ============================== «O'qildi» ==============================

    @Test
    void seenWithIdsMarksOnlyThoseAndEmptyListDoesNothing() {
        pupilHasProfile(11L);

        service.seen(pupil(), List.of(4L, 4L, 9L));
        ArgumentCaptor<java.util.Collection<Long>> ids = ArgumentCaptor.forClass(java.util.Collection.class);
        verify(repository).markReadForProfile(eq(11L), ids.capture(), any());
        assertEquals(List.of(4L, 9L), new ArrayList<>(ids.getValue()));

        service.seen(pupil(), List.of());
        verify(repository, times(1)).markReadForProfile(anyLong(), anyCollection(), any());
        verify(repository, never()).markAllReadForProfile(anyLong(), any());
    }

    // ============================== Takror ==============================

    @Test
    void dueTomorrowIsNotWrittenTwice() {
        OffsetDateTime since = OffsetDateTime.now().minusDays(1);
        Message m = NotificationMessages.dueTomorrow(9L, "Amir Temur", "Амир Темур");
        when(repository.existsByProfileIdAndKindAndLinkAndCreatedAtAfter(11L, Notification.DUE_TOMORROW, m.link(), since))
                .thenReturn(true);

        assertFalse(service.notifyPupilOnce(11L, Notification.DUE_TOMORROW, m, since));
        verify(repository, never()).save(any());

        // boshqa o'quvchida yo'q — yoziladi
        assertTrue(service.notifyPupilOnce(12L, Notification.DUE_TOMORROW, m, since));
        verify(repository, times(1)).save(any());
    }

    @Test
    void differentAssignmentsHaveDifferentLinksSoDedupDoesNotMergeThem() {
        assertFalse(NotificationMessages.dueTomorrow(1L, "A", null).link()
                .equals(NotificationMessages.dueTomorrow(2L, "A", null).link()));
    }

    // ============================== Yutuqlar ==============================

    private static AchievementService.Achievement ach(String code, boolean earned) {
        return new AchievementService.Achievement(code, "Nom " + code, "tavsif", "🏆", earned, 1, 1,
                "Имя " + code, "описание", null, null);
    }

    @Test
    void newAchievementProducesNotificationAndOldOnesDoNot() {
        LearnerProfile p = profile(11L);
        p.attachTo(7L);
        when(achievements.compute(any())).thenReturn(List.of(ach("A", true), ach("B", false)));
        Set<String> before = service.earnedAchievements(p);
        assertEquals(Set.of("A"), before);

        when(achievements.compute(any())).thenReturn(List.of(ach("A", true), ach("B", true)));
        service.notifyNewAchievements(p, before);

        ArgumentCaptor<Notification> saved = ArgumentCaptor.forClass(Notification.class);
        verify(repository, times(1)).save(saved.capture());
        assertEquals("ACHIEVEMENT", saved.getValue().getKind());
        assertEquals("Yutuq: Nom B", saved.getValue().getTitleUz());
        assertEquals("Достижение: Имя B", saved.getValue().getTitleRu());
        assertEquals("/profil", saved.getValue().getLink());
    }

    @Test
    void guestProfileAndFailedBaselineAreSkipped() {
        LearnerProfile guest = profile(12L);
        when(achievements.compute(any())).thenReturn(List.of(ach("A", true)));
        service.notifyNewAchievements(guest, Set.of());
        service.notifyNewAchievements(guest, null);
        verify(repository, never()).save(any());

        LearnerProfile account = profile(13L);
        account.attachTo(8L);
        service.notifyNewAchievements(account, null);
        verify(repository, never()).save(any());
    }

    @Test
    void achievementFailureNeverBreaksTheQuiz() {
        LearnerProfile p = profile(11L);
        p.attachTo(7L);
        when(achievements.compute(any())).thenThrow(new IllegalStateException("boom"));

        assertEquals(null, service.earnedAchievements(p));
        service.notifyNewAchievements(p, Set.of());
        verify(repository, never()).save(any());
    }

    // ============================== Matnlar ==============================

    @Test
    void messagesAreBilingualAndLinkToTheRightPlace() {
        Message n = NotificationMessages.newPupil("Ali Valiyev", 4L);
        assertEquals("Yangi o'quvchi: Ali Valiyev", n.titleUz());
        assertEquals("Новый ученик: Ali Valiyev", n.titleRu());
        assertEquals("/oqituvchi/sinf/4", n.link());

        Message o = NotificationMessages.overdue(4L, 9L, "Amir Temur", "Амир Темур", 3);
        assertEquals("Amir Temur: 3 o'quvchi bajarmadi", o.titleUz());
        assertEquals("Амир Темур: 3 не сделали", o.titleRu());
        assertTrue(o.link().startsWith("/oqituvchi/sinf/4"));

        // ruscha sarlavha yo'q — o'zbekchasi
        assertEquals("Новое задание: Mening mavzum", NotificationMessages.assignmentNew("Mening mavzum", null).titleRu());
        assertEquals("Yangi topshiriq: Mening mavzum", NotificationMessages.assignmentNew("Mening mavzum", null).titleUz());
    }

    @Test
    void russianPluralsAreCorrect() {
        assertEquals("тест", NotificationMessages.ruTests(1));
        assertEquals("теста", NotificationMessages.ruTests(3));
        assertEquals("тестов", NotificationMessages.ruTests(5));
        assertEquals("тестов", NotificationMessages.ruTests(11));
        assertEquals("теста", NotificationMessages.ruTests(22));
        assertEquals("не сделал", NotificationMessages.ruNotDone(1));
        assertEquals("не сделали", NotificationMessages.ruNotDone(11));
        assertEquals("не сделали", NotificationMessages.ruNotDone(2));
    }
}
