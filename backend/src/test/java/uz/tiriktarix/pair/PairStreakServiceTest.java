package uz.tiriktarix.pair;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.classroom.ClassroomRepository;
import uz.tiriktarix.notification.Notification;
import uz.tiriktarix.notification.NotificationMessages;
import uz.tiriktarix.notification.NotificationMessages.Message;
import uz.tiriktarix.notification.NotificationService;
import uz.tiriktarix.pair.PairStreakService.PairState;
import uz.tiriktarix.profile.ActivityDay;
import uz.tiriktarix.profile.ActivityDayRepository;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;

/** Juft seriya qoidalari: egalik, sinf, bitta juft/taklif, kutish, «Turtki», ko'rganda yopish. */
class PairStreakServiceTest {

    private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");
    /** 2026-12-10 10:00 Toshkent. */
    private static final Instant NOW = Instant.parse("2026-12-10T05:00:00Z");
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 10);
    private static final long CLASS = 5L;

    private final PairStreakRepository pairs = mock(PairStreakRepository.class);
    private final LearnerProfileRepository profiles = mock(LearnerProfileRepository.class);
    private final ActivityDayRepository activityDays = mock(ActivityDayRepository.class);
    private final ClassroomRepository classrooms = mock(ClassroomRepository.class);
    private final NotificationService notifications = mock(NotificationService.class);
    private final PairStreakService service = new PairStreakService(pairs, profiles, activityDays, classrooms,
            notifications, Clock.fixed(NOW, TASHKENT));

    private long nextPairId = 100;

    @BeforeEach
    void setUp() {
        when(pairs.save(any())).thenAnswer(i -> i.getArgument(0));
        when(profiles.staffProfileIds()).thenReturn(List.of());
    }

    private static AuthPrincipal user(long id) {
        return new AuthPrincipal(id, "client-" + id, "USER");
    }

    /** Ro'yxatdan o'tgan o'quvchi (userId = id). */
    private LearnerProfile pupil(long id, Long classroomId) {
        return profile(id, classroomId, id);
    }

    private LearnerProfile profile(long id, Long classroomId, Long userId) {
        LearnerProfile p = new LearnerProfile("client-" + id);
        ReflectionTestUtils.setField(p, "id", id);
        ReflectionTestUtils.setField(p, "classroomId", classroomId);
        ReflectionTestUtils.setField(p, "userId", userId);
        ReflectionTestUtils.setField(p, "displayName", "Bola" + id);
        when(profiles.findById(id)).thenReturn(Optional.of(p));
        when(profiles.findByClientId("client-" + id)).thenReturn(Optional.of(p));
        return p;
    }

    private PairStreak row(long inviter, long invitee, String status) {
        PairStreak s = new PairStreak(CLASS, inviter, invitee);
        ReflectionTestUtils.setField(s, "id", nextPairId++);
        if (PairStreak.ACTIVE.equals(status)) {
            s.accept(TODAY.minusDays(10), OffsetDateTime.now());
        } else {
            ReflectionTestUtils.setField(s, "status", status);
        }
        when(pairs.findById(s.getId())).thenReturn(Optional.of(s));
        return s;
    }

    private static ResponseStatusException failure(org.junit.jupiter.api.function.Executable e) {
        return assertThrows(ResponseStatusException.class, e);
    }

    // ============================== Kirish ==============================

    @Test
    void teacherIsForbidden() {
        assertEquals(403, failure(() -> service.state(new AuthPrincipal(9L, "client-9", "TEACHER")))
                .getStatusCode().value());
        assertEquals(403, failure(() -> service.state(new AuthPrincipal(9L, null, "ADMIN")))
                .getStatusCode().value());
    }

    @Test
    void noClassGivesNoClassState() {
        pupil(1, null);
        PairState s = service.state(user(1));
        assertEquals("NO_CLASS", s.status());
        assertTrue(s.candidates().isEmpty());
        assertTrue(s.incoming().isEmpty());
    }

    // ============================== Taklif ==============================

    @Test
    void inviteOutsiderGuestOrStaffIsNotFound() {
        pupil(1, CLASS);
        pupil(2, 6L); // boshqa sinf
        profile(3, CLASS, null); // mehmon
        pupil(4, CLASS);
        when(profiles.staffProfileIds()).thenReturn(List.of(4L));

        assertEquals(404, failure(() -> service.invite(user(1), 2L)).getStatusCode().value());
        assertEquals(404, failure(() -> service.invite(user(1), 3L)).getStatusCode().value());
        assertEquals(404, failure(() -> service.invite(user(1), 4L)).getStatusCode().value());
        assertEquals(404, failure(() -> service.invite(user(1), 99L)).getStatusCode().value());
        verify(pairs, never()).save(any());
    }

    @Test
    void inviteSelfIsBadRequest() {
        pupil(1, CLASS);
        assertEquals(400, failure(() -> service.invite(user(1), 1L)).getStatusCode().value());
    }

    @Test
    void inviteWithoutClassIsBadRequest() {
        pupil(1, null);
        pupil(2, CLASS);
        assertEquals(400, failure(() -> service.invite(user(1), 2L)).getStatusCode().value());
    }

    @Test
    void inviteWhileHavingActivePairIsConflict() {
        pupil(1, CLASS);
        pupil(2, CLASS);
        pupil(3, CLASS);
        PairStreak active = row(1, 2, PairStreak.ACTIVE);
        when(pairs.findInvolving(1L, PairStreak.ACTIVE)).thenReturn(List.of(active));

        ResponseStatusException e = failure(() -> service.invite(user(1), 3L));
        assertEquals(409, e.getStatusCode().value());
        assertTrue(e.getReason().contains("jufting bor"));
    }

    @Test
    void inviteTargetWithActivePairIsConflict() {
        pupil(1, CLASS);
        pupil(2, CLASS);
        pupil(3, CLASS);
        PairStreak active = row(2, 3, PairStreak.ACTIVE);
        when(pairs.findInvolving(2L, PairStreak.ACTIVE)).thenReturn(List.of(active));

        ResponseStatusException e = failure(() -> service.invite(user(1), 2L));
        assertEquals(409, e.getStatusCode().value());
        assertEquals("Bu sinfdoshning jufti bor", e.getReason());
    }

    @Test
    void secondOutgoingInviteIsConflict() {
        pupil(1, CLASS);
        pupil(2, CLASS);
        pupil(4, CLASS);
        PairStreak outgoing = row(1, 4, PairStreak.PENDING);
        when(pairs.findFirstByInviterProfileIdAndStatus(1L, PairStreak.PENDING)).thenReturn(Optional.of(outgoing));

        ResponseStatusException e = failure(() -> service.invite(user(1), 2L));
        assertEquals(409, e.getStatusCode().value());
        assertEquals("Avvalgi taklifni bekor qil", e.getReason());
    }

    @Test
    void counterInviteCreatesPairAtOnce() {
        pupil(1, CLASS);
        pupil(2, CLASS);
        PairStreak theirs = row(2, 1, PairStreak.PENDING);
        when(pairs.findFirstByInviterProfileIdAndInviteeProfileIdAndStatus(2L, 1L, PairStreak.PENDING))
                .thenReturn(Optional.of(theirs));

        service.invite(user(1), 2L);

        assertEquals(PairStreak.ACTIVE, theirs.getStatus());
        assertEquals(TODAY, theirs.getAcceptedOn());
        verify(notifications).notifyPupil(eq(2L), eq(Notification.PAIR_ACCEPTED), any());
        verify(notifications, never()).notifyPupil(anyLong(), eq(Notification.PAIR_INVITE), any());
    }

    @Test
    void successfulInviteLocksSavesAndNotifies() {
        pupil(1, CLASS);
        pupil(2, CLASS);

        service.invite(user(1), 2L);

        verify(classrooms).lockById(CLASS);
        ArgumentCaptor<PairStreak> saved = ArgumentCaptor.forClass(PairStreak.class);
        verify(pairs).save(saved.capture());
        assertEquals(PairStreak.PENDING, saved.getValue().getStatus());
        assertEquals(1L, saved.getValue().getInviterProfileId());
        assertEquals(2L, saved.getValue().getInviteeProfileId());
        assertEquals(CLASS, saved.getValue().getClassroomId());
        ArgumentCaptor<Message> msg = ArgumentCaptor.forClass(Message.class);
        verify(notifications).notifyPupil(eq(2L), eq(Notification.PAIR_INVITE), msg.capture());
        assertEquals("Juft seriya taklifi: Bola1", msg.getValue().titleUz());
        assertEquals("/sinfim#juft-seriya", msg.getValue().link());
    }

    /** Taklif → bekor → taklif aylanmasi: taklif saqlanadi, lekin qo'ng'iroqchaga qayta xabar ketmaydi. */
    @Test
    void reinviteAfterRecentCancelDoesNotNotifyAgain() {
        pupil(1, CLASS);
        pupil(2, CLASS);
        when(pairs.existsByInviterProfileIdAndInviteeProfileIdAndStatusAndRespondedAtAfter(
                eq(1L), eq(2L), eq(PairStreak.CANCELLED), any())).thenReturn(true);

        service.invite(user(1), 2L);

        verify(pairs).save(any(PairStreak.class));
        verify(notifications, never()).notifyPupil(anyLong(), eq(Notification.PAIR_INVITE), any());
    }

    @Test
    void recentDeclineBlocksInviteForAWeek() {
        pupil(1, CLASS);
        pupil(2, CLASS);
        when(pairs.existsByInviterProfileIdAndInviteeProfileIdAndStatusAndRespondedAtAfter(
                eq(1L), eq(2L), eq(PairStreak.DECLINED), any())).thenReturn(true);

        assertEquals(429, failure(() -> service.invite(user(1), 2L)).getStatusCode().value());
        ArgumentCaptor<OffsetDateTime> after = ArgumentCaptor.forClass(OffsetDateTime.class);
        verify(pairs).existsByInviterProfileIdAndInviteeProfileIdAndStatusAndRespondedAtAfter(
                eq(1L), eq(2L), eq(PairStreak.DECLINED), after.capture());
        assertEquals(OffsetDateTime.now(Clock.fixed(NOW, TASHKENT)).minusDays(7).toInstant(),
                after.getValue().toInstant());
    }

    // ============================== Qabul / rad ==============================

    @Test
    void acceptingSomeoneElsesInviteIsNotFound() {
        pupil(1, CLASS);
        pupil(2, CLASS);
        pupil(3, CLASS);
        PairStreak other = row(2, 3, PairStreak.PENDING);
        assertEquals(404, failure(() -> service.accept(user(1), other.getId())).getStatusCode().value());
        assertEquals(PairStreak.PENDING, other.getStatus());
    }

    @Test
    void acceptActivatesPairCancelsOthersAndNotifiesInviter() {
        pupil(1, CLASS);
        pupil(2, CLASS);
        pupil(3, CLASS);
        pupil(4, CLASS);
        PairStreak invite = row(2, 1, PairStreak.PENDING);
        PairStreak mineToThree = row(1, 3, PairStreak.PENDING);
        PairStreak fourToTwo = row(4, 2, PairStreak.PENDING);
        when(pairs.findInvolving(1L, PairStreak.PENDING)).thenReturn(List.of(invite, mineToThree));
        when(pairs.findInvolving(2L, PairStreak.PENDING)).thenReturn(List.of(invite, fourToTwo));

        service.accept(user(1), invite.getId());

        verify(classrooms).lockById(CLASS);
        assertEquals(PairStreak.ACTIVE, invite.getStatus());
        assertEquals(TODAY, invite.getAcceptedOn());
        assertEquals(PairStreak.CANCELLED, mineToThree.getStatus());
        assertEquals(PairStreak.CANCELLED, fourToTwo.getStatus());
        ArgumentCaptor<Message> msg = ArgumentCaptor.forClass(Message.class);
        verify(notifications).notifyPupil(eq(2L), eq(Notification.PAIR_ACCEPTED), msg.capture());
        assertEquals("Bola1 juft seriyaga qo'shildi 🔥", msg.getValue().titleUz());
    }

    @Test
    void acceptStaleInviteCancelsIt() {
        pupil(1, CLASS);
        pupil(2, 6L); // taklif qiluvchi boshqa sinfga o'tgan
        PairStreak invite = row(2, 1, PairStreak.PENDING);
        assertEquals(409, failure(() -> service.accept(user(1), invite.getId())).getStatusCode().value());
        assertEquals(PairStreak.CANCELLED, invite.getStatus());
    }

    @Test
    void declineIsSilent() {
        pupil(1, CLASS);
        pupil(2, CLASS);
        PairStreak invite = row(2, 1, PairStreak.PENDING);
        service.decline(user(1), invite.getId());
        assertEquals(PairStreak.DECLINED, invite.getStatus());
        verify(notifications, never()).notifyPupil(anyLong(), any(), any());
        // Faqat taklif qilingan rad eta oladi
        PairStreak mine = row(1, 2, PairStreak.PENDING);
        assertEquals(404, failure(() -> service.decline(user(1), mine.getId())).getStatusCode().value());
    }

    @Test
    void cancelOnlyOwnOutgoing() {
        pupil(1, CLASS);
        pupil(2, CLASS);
        PairStreak mine = row(1, 2, PairStreak.PENDING);
        PairStreak theirs = row(2, 1, PairStreak.PENDING);
        assertEquals(404, failure(() -> service.cancel(user(1), theirs.getId())).getStatusCode().value());
        service.cancel(user(1), mine.getId());
        assertEquals(PairStreak.CANCELLED, mine.getStatus());
    }

    // ============================== Turtki ==============================

    private PairStreak activePair(LearnerProfile me, LearnerProfile partner) {
        PairStreak pair = row(me.getId(), partner.getId(), PairStreak.ACTIVE);
        when(pairs.findInvolving(me.getId(), PairStreak.ACTIVE)).thenReturn(List.of(pair));
        return pair;
    }

    @Test
    void nudgeWhenPartnerAlreadyActiveIsConflict() {
        LearnerProfile me = pupil(1, CLASS);
        LearnerProfile partner = pupil(2, CLASS);
        ReflectionTestUtils.setField(partner, "lastActiveDate", TODAY);
        activePair(me, partner);
        assertEquals(409, failure(() -> service.nudge(user(1))).getStatusCode().value());
        verify(notifications, never()).notifyPupil(anyLong(), any(), any());
    }

    @Test
    void nudgeSendsOncePerDay() {
        LearnerProfile me = pupil(1, CLASS);
        LearnerProfile partner = pupil(2, CLASS);
        PairStreak pair = activePair(me, partner);
        // Ikkalasi kecha va undan oldingi kun faol — olov 2, bugun xavf ostida
        ReflectionTestUtils.setField(me, "lastActiveDate", TODAY.minusDays(1));
        ReflectionTestUtils.setField(partner, "lastActiveDate", TODAY.minusDays(1));
        when(activityDays.findByProfileIdAndDayAfterOrderByDay(eq(1L), any()))
                .thenReturn(List.of(new ActivityDay(1L, TODAY.minusDays(2))));
        when(activityDays.findByProfileIdAndDayAfterOrderByDay(eq(2L), any()))
                .thenReturn(List.of(new ActivityDay(2L, TODAY.minusDays(2))));

        PairState s = service.nudge(user(1));

        assertEquals(TODAY, pair.nudgedOnBy(1L));
        assertNull(pair.nudgedOnBy(2L));
        assertTrue(s.nudgedToday());
        assertFalse(s.canNudge());
        assertEquals(2, s.streakDays());
        assertTrue(s.atRisk());
        ArgumentCaptor<Message> msg = ArgumentCaptor.forClass(Message.class);
        verify(notifications).notifyPupil(eq(2L), eq(Notification.PAIR_NUDGE), msg.capture());
        assertEquals("Jufting seni kutyapti 👋", msg.getValue().titleUz());
        assertTrue(msg.getValue().bodyUz().contains("2 kun"));

        assertEquals(429, failure(() -> service.nudge(user(1))).getStatusCode().value());
    }

    @Test
    void nudgeWithoutPairIsNotFound() {
        pupil(1, CLASS);
        assertEquals(404, failure(() -> service.nudge(user(1))).getStatusCode().value());
    }

    @Test
    void endIsSilentAndRecordsWhoEnded() {
        LearnerProfile me = pupil(1, CLASS);
        LearnerProfile partner = pupil(2, CLASS);
        PairStreak pair = activePair(me, partner);
        service.end(user(1));
        assertEquals(PairStreak.ENDED, pair.getStatus());
        assertEquals(1L, pair.getEndedByProfileId());
        verify(notifications, never()).notifyPupil(anyLong(), any(), any());
    }

    // ============================== Holat ==============================

    @Test
    void activeStateShowsStreakAndPartner() {
        LearnerProfile me = pupil(1, CLASS);
        LearnerProfile partner = pupil(2, CLASS);
        activePair(me, partner);
        ReflectionTestUtils.setField(me, "lastActiveDate", TODAY);

        PairState s = service.state(user(1));

        assertEquals("ACTIVE", s.status());
        assertEquals(2L, s.partner().profileId());
        assertEquals("Bola2", s.partner().displayName());
        assertTrue(s.meToday());
        assertFalse(s.partnerToday());
        assertTrue(s.canNudge());
        assertEquals(7, s.week().size());
        assertEquals(TODAY.minusDays(10), s.since());
    }

    @Test
    void partnerInOtherClassEndsPairLazily() {
        LearnerProfile me = pupil(1, CLASS);
        LearnerProfile partner = pupil(2, CLASS);
        PairStreak pair = activePair(me, partner);
        ReflectionTestUtils.setField(partner, "classroomId", 6L);

        PairState s = service.state(user(1));

        assertEquals(PairStreak.ENDED, pair.getStatus());
        assertNull(pair.getEndedByProfileId());
        assertEquals("NONE", s.status());
    }

    @Test
    void candidatesExcludeSelfGuestsStaffAndPaired() {
        LearnerProfile me = pupil(1, CLASS);
        LearnerProfile zebo = pupil(2, CLASS);
        ReflectionTestUtils.setField(zebo, "displayName", "zebo");
        LearnerProfile guest = profile(3, CLASS, null);
        LearnerProfile staff = pupil(4, CLASS);
        LearnerProfile paired = pupil(5, CLASS);
        LearnerProfile anvar = pupil(6, CLASS);
        ReflectionTestUtils.setField(anvar, "displayName", "Anvar");
        LearnerProfile noName = pupil(7, CLASS);
        ReflectionTestUtils.setField(noName, "displayName", "  ");
        when(profiles.staffProfileIds()).thenReturn(List.of(4L));
        when(profiles.findByClassroomIdOrderByXpDesc(CLASS))
                .thenReturn(List.of(me, zebo, guest, staff, paired, anvar, noName));
        PairStreak busy = new PairStreak(CLASS, 5L, 8L);
        when(pairs.findByClassroomIdAndStatus(CLASS, PairStreak.ACTIVE)).thenReturn(List.of(busy));

        PairState s = service.state(user(1));

        assertEquals("NONE", s.status());
        assertEquals(List.of(6L, 2L, 7L), s.candidates().stream().map(PairStreakService.Candidate::profileId).toList());
        assertNull(s.candidates().get(2).displayName());
    }

    @Test
    void outgoingInviteHidesCandidates() {
        pupil(1, CLASS);
        pupil(2, CLASS);
        PairStreak outgoing = row(1, 2, PairStreak.PENDING);
        when(pairs.findFirstByInviterProfileIdAndStatus(1L, PairStreak.PENDING)).thenReturn(Optional.of(outgoing));

        PairState s = service.state(user(1));

        assertEquals(2L, s.outgoing().profileId());
        assertTrue(s.candidates().isEmpty());
        verify(profiles, never()).findByClassroomIdOrderByXpDesc(anyLong());
    }

    // ============================== Matnlar ==============================

    @Test
    void nudgeMessageTexts() {
        Message m = NotificationMessages.pairNudge("Ali", 5);
        assertEquals("Jufting seni kutyapti 👋", m.titleUz());
        assertEquals("Твоя пара ждёт тебя 👋", m.titleRu());
        assertTrue(m.bodyUz().contains("5 kun"));
        assertTrue(m.bodyRu().contains("5 дней"));
        assertTrue(NotificationMessages.pairNudge("Ali", 1).bodyRu().contains("1 день"));
        assertTrue(NotificationMessages.pairNudge("Ali", 3).bodyRu().contains("3 дня"));
        assertTrue(NotificationMessages.pairNudge("Ali", 11).bodyRu().contains("11 дней"));
        assertTrue(NotificationMessages.pairNudge("Ali", 22).bodyRu().contains("22 дня"));
        assertEquals("Ali: bugun birga boshlaymiz!", NotificationMessages.pairNudge("Ali", 0).bodyUz());
    }

    @Test
    void blankNameFallsBackToClassmate() {
        assertEquals("Juft seriya taklifi: Sinfdosh", NotificationMessages.pairInvite(" ").titleUz());
        assertEquals("Приглашение в общую серию: Одноклассник", NotificationMessages.pairInvite(null).titleRu());
        assertTrue(NotificationMessages.pairAccepted(null).titleRu().startsWith("Одноклассник"));
        assertTrue(NotificationMessages.pairNudge("", 2).bodyUz().startsWith("Sinfdosh:"));
    }
}
