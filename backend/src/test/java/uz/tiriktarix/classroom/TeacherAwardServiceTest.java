package uz.tiriktarix.classroom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.auth.AuthService;
import uz.tiriktarix.notification.Notification;
import uz.tiriktarix.notification.NotificationService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;

/** O'qituvchi maqtovi qoidalari: egalik, kunlik cheklov, XP, matn, bolaning ikki harakati. */
class TeacherAwardServiceTest {

    private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");
    /** 2026-11-12 10:00 Toshkent. */
    private static final Instant NOW = Instant.parse("2026-11-12T05:00:00Z");

    private final ClassroomService classrooms = mock(ClassroomService.class);
    private final LearnerProfileRepository profiles = mock(LearnerProfileRepository.class);
    private final TeacherAwardRepository awards = mock(TeacherAwardRepository.class);
    private final AuthService auth = mock(AuthService.class);
    private final NotificationService notifications = mock(NotificationService.class);
    private final TeacherAwardService service = new TeacherAwardService(classrooms, profiles, awards, auth,
            notifications, Clock.fixed(NOW, TASHKENT));

    private static AuthPrincipal teacher(long id) {
        return new AuthPrincipal(id, "client-" + id, "TEACHER");
    }

    private static LearnerProfile pupil(long id, int xp) {
        LearnerProfile p = new LearnerProfile("client-" + id);
        ReflectionTestUtils.setField(p, "id", id);
        ReflectionTestUtils.setField(p, "classroomId", 5L);
        p.addXp(xp);
        return p;
    }

    private Classroom ownClass() {
        Classroom c = new Classroom("K7M3PX", "7-A", 100L, "45-maktab");
        ReflectionTestUtils.setField(c, "id", 5L);
        when(classrooms.ownedClassroom(any(), eq(5L))).thenReturn(c);
        return c;
    }

    private void classOf(LearnerProfile... pupils) {
        ownClass();
        when(profiles.findByClassroomIdOrderByXpDesc(5L)).thenReturn(List.of(pupils));
    }

    private static ResponseStatusException failure(org.junit.jupiter.api.function.Executable e) {
        return assertThrows(ResponseStatusException.class, e);
    }

    // ============================== Yuborish ==============================

    @Test
    void awardsTwoPupilsWithSkillXpAndRecords() {
        LearnerProfile a = pupil(11, 0);
        LearnerProfile b = pupil(12, 20);
        classOf(a, b);

        TeacherAwardService.AwardResult r = service.award(teacher(100),
                5L, new TeacherAwardService.AwardRequest(List.of(11L, 12L), "BARAKALLA", "  Zo'r!  "));

        assertEquals(2, r.awarded());
        assertEquals(0, r.skipped());
        assertTrue(r.skippedProfileIds().isEmpty());
        assertEquals(10, a.getXp());
        assertEquals(30, b.getXp());
        ArgumentCaptor<TeacherAward> saved = ArgumentCaptor.forClass(TeacherAward.class);
        verify(awards, times(2)).save(saved.capture());
        TeacherAward first = saved.getAllValues().get(0);
        assertEquals(100L, first.getTeacherUserId());
        assertEquals(11L, first.getProfileId());
        assertEquals(5L, first.getClassroomId());
        assertEquals("BARAKALLA", first.getSkillCode());
        assertEquals(10, first.getXp());
        assertEquals("Zo'r!", first.getTextUz(), "matn kesiladi");
        assertNull(first.getSeenAt());
        verify(notifications, times(2)).notifyPupil(anyLong(), eq(Notification.PRAISE), any());
    }

    /** Maqtov XP si to'g'ridan-to'g'ri qo'shiladi: seriya «bugun faol» bo'lib qolmasin. */
    @Test
    void awardDoesNotTouchStreak() {
        LearnerProfile a = pupil(11, 0);
        classOf(a);

        service.award(teacher(100), 5L, new TeacherAwardService.AwardRequest(List.of(11L), "FAOL", null));

        assertEquals(5, a.getXp());
        assertEquals(0, a.getStreakDays());
        assertNull(a.getLastActiveDate());
    }

    @Test
    void secondAwardTheSameDayFromTheSameTeacherIsSkipped() {
        LearnerProfile a = pupil(11, 0);
        LearnerProfile b = pupil(12, 0);
        classOf(a, b);
        when(awards.existsByProfileIdAndTeacherUserIdAndCreatedAtAfter(eq(11L), eq(100L), any())).thenReturn(true);

        TeacherAwardService.AwardResult r = service.award(teacher(100),
                5L, new TeacherAwardService.AwardRequest(List.of(11L, 12L), "FAOL", null));

        assertEquals(1, r.awarded());
        assertEquals(1, r.skipped());
        assertEquals(List.of(11L), r.skippedProfileIds());
        assertEquals(0, a.getXp(), "takroriy maqtovga XP yo'q");
        assertEquals(5, b.getXp());
        verify(awards, times(1)).save(any(TeacherAward.class));
    }

    /** «Bugun» — Toshkent kuni: tekshiruv 00:00 (+05:00) dan keyingi vaqt bilan so'raladi. */
    @Test
    void dailyLimitUsesTashkentMidnight() {
        classOf(pupil(11, 0));
        ArgumentCaptor<OffsetDateTime> after = ArgumentCaptor.forClass(OffsetDateTime.class);

        service.award(teacher(100), 5L, new TeacherAwardService.AwardRequest(List.of(11L), "FAOL", null));

        verify(awards).existsByProfileIdAndTeacherUserIdAndCreatedAtAfter(eq(11L), eq(100L), after.capture());
        assertEquals(OffsetDateTime.parse("2026-11-12T00:00:00+05:00").toInstant(), after.getValue().toInstant());
    }

    @Test
    void nullProfileIdsMeansWholeClassAndEmptyIsRejected() {
        LearnerProfile a = pupil(11, 0);
        LearnerProfile b = pupil(12, 0);
        LearnerProfile c = pupil(13, 0);
        classOf(a, b, c);

        assertEquals(3, service.award(teacher(100), 5L,
                new TeacherAwardService.AwardRequest(null, "TEZ_OSDI", null)).awarded());
        assertEquals(10, a.getXp());
        assertEquals(10, c.getXp());
        assertEquals(400, failure(() -> service.award(teacher(100), 5L,
                new TeacherAwardService.AwardRequest(List.of(), "TEZ_OSDI", null))).getStatusCode().value());
    }

    @Test
    void duplicateIdsAreAwardedOnce() {
        LearnerProfile a = pupil(11, 0);
        classOf(a);

        TeacherAwardService.AwardResult r = service.award(teacher(100), 5L,
                new TeacherAwardService.AwardRequest(List.of(11L, 11L), "FAOL", null));

        assertEquals(1, r.awarded());
        assertEquals(5, a.getXp());
    }

    @Test
    void pupilOfAnotherClassIs404AndNobodyIsAwarded() {
        LearnerProfile a = pupil(11, 0);
        classOf(a);

        ResponseStatusException ex = failure(() -> service.award(teacher(100), 5L,
                new TeacherAwardService.AwardRequest(List.of(11L, 99L), "FAOL", null)));

        assertEquals(404, ex.getStatusCode().value());
        assertEquals(0, a.getXp());
        verify(awards, never()).save(any());
    }

    @Test
    void foreignClassIs404() {
        when(classrooms.ownedClassroom(any(), eq(5L)))
                .thenThrow(new ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND, "Sinf topilmadi"));

        ResponseStatusException ex = failure(() -> service.award(teacher(200), 5L,
                new TeacherAwardService.AwardRequest(null, "FAOL", null)));

        assertEquals(404, ex.getStatusCode().value());
        verify(awards, never()).save(any());
    }

    @Test
    void unknownSkillIs400() {
        classOf(pupil(11, 0));

        assertEquals(400, failure(() -> service.award(teacher(100), 5L,
                new TeacherAwardService.AwardRequest(null, "SUPER", null))).getStatusCode().value());
        assertEquals(400, failure(() -> service.award(teacher(100), 5L,
                new TeacherAwardService.AwardRequest(null, null, null))).getStatusCode().value());
    }

    @Test
    void textLongerThan300Is400AndExactly300Passes() {
        LearnerProfile a = pupil(11, 0);
        classOf(a);

        ResponseStatusException ex = failure(() -> service.award(teacher(100), 5L,
                new TeacherAwardService.AwardRequest(List.of(11L), "FAOL", "x".repeat(301))));
        assertEquals(400, ex.getStatusCode().value());
        assertEquals("Matn 300 belgidan oshmasin", ex.getReason());

        assertEquals(1, service.award(teacher(100), 5L,
                new TeacherAwardService.AwardRequest(List.of(11L), "FAOL", "x".repeat(300))).awarded());
    }

    @Test
    void blankTextIsStoredAsNull() {
        classOf(pupil(11, 0));

        service.award(teacher(100), 5L, new TeacherAwardService.AwardRequest(List.of(11L), "FAOL", "   "));

        ArgumentCaptor<TeacherAward> saved = ArgumentCaptor.forClass(TeacherAward.class);
        verify(awards).save(saved.capture());
        assertNull(saved.getValue().getTextUz());
    }

    @Test
    void skillCatalogHasSixTilesWithFiveOrTenXp() {
        assertEquals(6, AwardSkill.values().length);
        for (AwardSkill s : AwardSkill.values()) {
            assertTrue(s.xp() == 5 || s.xp() == 10, s + " XP si 5 yoki 10 bo'lsin");
            assertFalse(s.titleUz().isBlank());
            assertFalse(s.titleRu().isBlank());
        }
        assertEquals("Barakalla!", AwardSkill.BARAKALLA.titleUz());
    }

    // ================================ Bola ================================

    private TeacherAward awardOf(long id, long profileId, String skill) {
        TeacherAward a = new TeacherAward(100L, profileId, 5L, AwardSkill.parse(skill), "Barakalla",
                OffsetDateTime.parse("2026-11-12T10:00:00+05:00"));
        ReflectionTestUtils.setField(a, "id", id);
        return a;
    }

    @Test
    void forPupilPutsUnseenFirstAndShowsTeacherFirstNameOnly() {
        LearnerProfile p = pupil(11, 0);
        when(profiles.findByClientId("client-11")).thenReturn(Optional.of(p));
        TeacherAward seen = awardOf(1, 11, "FAOL");
        seen.markSeen(OffsetDateTime.now());
        TeacherAward fresh = awardOf(2, 11, "BARAKALLA");
        // yangisi birinchi tartibda keladi: avval ko'rilgan, keyin ochilmagan
        when(awards.findByProfileIdOrderByCreatedAtDesc(11L)).thenReturn(List.of(seen, fresh));
        when(auth.teacherFirstNameOf(100L)).thenReturn("Aziza");

        List<TeacherAwardService.AwardView> views = service.forPupil("client-11");

        assertEquals(2, views.size());
        assertEquals(2L, views.get(0).id(), "ochilmagani birinchi");
        assertFalse(views.get(0).seen());
        assertTrue(views.get(1).seen());
        assertEquals("Aziza", views.get(0).teacherName());
        assertEquals("🌟", views.get(0).emoji());
        assertEquals("Молодец!", views.get(0).titleRu());
        verify(auth, times(1)).teacherFirstNameOf(100L);
    }

    @Test
    void forUnknownProfileIsEmpty() {
        when(profiles.findByClientId("yoq")).thenReturn(Optional.empty());

        assertTrue(service.forPupil("yoq").isEmpty());
    }

    @Test
    void markSeenIsIdempotentAndKeepsFirstTime() {
        LearnerProfile p = pupil(11, 0);
        when(profiles.findByClientId("client-11")).thenReturn(Optional.of(p));
        TeacherAward a = awardOf(2, 11, "BARAKALLA");
        when(awards.findByIdAndProfileId(2L, 11L)).thenReturn(Optional.of(a));

        TeacherAwardService.AwardView first = service.markSeen("client-11", 2L);
        OffsetDateTime firstSeen = a.getSeenAt();
        TeacherAwardService.AwardView again = service.markSeen("client-11", 2L);

        assertTrue(first.seen());
        assertTrue(again.seen());
        assertNotNull(firstSeen);
        assertEquals(firstSeen, a.getSeenAt());
        assertFalse(again.thanked());
    }

    @Test
    void thankIsIdempotentAndAlsoOpensTheLetter() {
        LearnerProfile p = pupil(11, 0);
        when(profiles.findByClientId("client-11")).thenReturn(Optional.of(p));
        TeacherAward a = awardOf(2, 11, "BARAKALLA");
        when(awards.findByIdAndProfileId(2L, 11L)).thenReturn(Optional.of(a));

        TeacherAwardService.AwardView first = service.thank("client-11", 2L);
        OffsetDateTime thankedAt = a.getThankedAt();
        TeacherAwardService.AwardView again = service.thank("client-11", 2L);

        assertTrue(first.thanked());
        assertTrue(first.seen());
        assertTrue(again.thanked());
        assertEquals(thankedAt, a.getThankedAt());
    }

    /** Boshqa bolaning xati: id va profil birga qidiriladi, topilmasa — 404. */
    @Test
    void otherPupilsAwardIs404() {
        LearnerProfile p = pupil(11, 0);
        when(profiles.findByClientId("client-11")).thenReturn(Optional.of(p));
        when(awards.findByIdAndProfileId(7L, 11L)).thenReturn(Optional.empty());

        assertEquals(404, failure(() -> service.markSeen("client-11", 7L)).getStatusCode().value());
        assertEquals(404, failure(() -> service.thank("client-11", 7L)).getStatusCode().value());
        when(profiles.findByClientId("yoq")).thenReturn(Optional.empty());
        assertEquals(404, failure(() -> service.thank("yoq", 2L)).getStatusCode().value());
    }

    @Test
    void unseenCountAsksTheStore() {
        LearnerProfile p = pupil(11, 0);
        when(awards.countByProfileIdAndSeenAtIsNull(11L)).thenReturn(3L);

        assertEquals(3L, service.unseenCount(p));
        assertEquals(0L, service.unseenCount(null));
    }

    // ======================== Sinfning maqtovlari ========================

    @Test
    void recentForClassClampsDaysAndMapsViews() {
        ownClass();
        TeacherAward a = awardOf(2, 11, "YORDAMCHI");
        when(awards.findByClassroomIdAndCreatedAtAfterOrderByCreatedAtDesc(eq(5L), any())).thenReturn(List.of(a));
        ArgumentCaptor<OffsetDateTime> since = ArgumentCaptor.forClass(OffsetDateTime.class);

        List<TeacherAwardService.ClassAwardView> views = service.recentForClass(teacher(100), 5L, 500);

        assertEquals(1, views.size());
        assertEquals(11L, views.get(0).profileId());
        assertEquals("🤝", views.get(0).emoji());
        assertEquals(10, views.get(0).xp());
        verify(awards).findByClassroomIdAndCreatedAtAfterOrderByCreatedAtDesc(eq(5L), since.capture());
        assertEquals(NOW.minusSeconds(7L * 24 * 3600), since.getValue().toInstant(), "noto'g'ri davr — 7 kun");
    }
}
