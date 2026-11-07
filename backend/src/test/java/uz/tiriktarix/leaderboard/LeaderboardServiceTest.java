package uz.tiriktarix.leaderboard;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.lang.reflect.Field;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.avatar.AvatarService.AvatarLook;
import uz.tiriktarix.classroom.Classroom;
import uz.tiriktarix.classroom.ClassroomRepository;
import uz.tiriktarix.leaderboard.LeaderboardService.ClassPageDto;
import uz.tiriktarix.leaderboard.LeaderboardService.PageDto;
import uz.tiriktarix.leaderboard.LeaderboardService.Period;
import uz.tiriktarix.leaderboard.LeaderboardService.RowDto;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.quiz.QuizResultRepository;

/**
 * Reyting jadvali mantig'i. Baza chaqiruvlari o'rniga mock — bu yerda
 * tekshiriladigan narsa o'rinlarni sanash va joriy o'yinchini topish.
 */
class LeaderboardServiceTest {

    private final LearnerProfileRepository profiles = mock(LearnerProfileRepository.class);
    private final QuizResultRepository results = mock(QuizResultRepository.class);
    private final AvatarService avatars = mock(AvatarService.class);
    private final ClassroomRepository classrooms = mock(ClassroomRepository.class);
    private final LeaderboardService service = new LeaderboardService(profiles, results, avatars, classrooms);

    /** `LearnerProfile` da setter yo'q — test uchun maydonlar to'g'ridan-to'g'ri to'ldiriladi. */
    private static LearnerProfile profile(long id, String clientId, String name, int xp, int streak) {
        try {
            LearnerProfile p = new LearnerProfile(clientId);
            set(p, "id", id);
            set(p, "xp", xp);
            set(p, "streakDays", streak);
            p.setDisplayName(name);
            return p;
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }

    private static void set(Object target, String field, Object value) throws ReflectiveOperationException {
        Field f = LearnerProfile.class.getDeclaredField(field);
        f.setAccessible(true);
        f.set(target, value);
    }

    /** Sinfdagi o'quvchi: `classroomId` ham to'ldiriladi. */
    private static LearnerProfile pupil(long id, String clientId, String name, int xp, long classroomId) {
        try {
            LearnerProfile p = profile(id, clientId, name, xp, 0);
            set(p, "classroomId", classroomId);
            return p;
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Sinf va uchta o'quvchi: Ali (jami 900), Vali (500), Sardor (100, 0 XP haftada). */
    private void givenClassOfThree() {
        LearnerProfile ali = pupil(1, "c-1", "Ali", 900, 5);
        LearnerProfile vali = pupil(2, "c-2", "Vali", 500, 5);
        LearnerProfile sardor = pupil(3, "c-3", "Sardor", 100, 5);
        when(profiles.findByClientId("c-3")).thenReturn(Optional.of(sardor));
        when(profiles.findByClientId("c-1")).thenReturn(Optional.of(ali));
        when(profiles.findByClassroomIdOrderByXpDesc(5L)).thenReturn(List.of(ali, vali, sardor));
        when(profiles.staffProfileIds()).thenReturn(List.of());
        when(classrooms.findById(5L)).thenReturn(Optional.of(new Classroom("K7M3PX", "7-A", 99L, null)));
        when(avatars.lookOf(any())).thenReturn(new AvatarLook("M", "jangchi", java.util.Map.of(), null));
    }

    @Test
    void allTimeRanksByXpDescending() {
        List<LearnerProfile> page = List.of(
                profile(1, "c-1", "Ali", 900, 5),
                profile(2, "c-2", "Vali", 500, 2),
                profile(3, "c-3", "Sardor", 100, 1));
        when(profiles.ranking(any(PageRequest.class)))
                .thenReturn(new PageImpl<>(page, PageRequest.of(0, 50), 3));

        PageDto dto = service.page(Period.ALL, 0, 50, "c-2");

        assertEquals(3, dto.rows().size());
        assertEquals(List.of(1, 2, 3), dto.rows().stream().map(RowDto::rank).toList());
        assertEquals("Ali", dto.rows().get(0).displayName());
        assertEquals(900, dto.rows().get(0).xp());
        assertFalse(dto.hasMore());
    }

    @Test
    void currentPlayerIsMarkedInsideThePage() {
        when(profiles.ranking(any(PageRequest.class))).thenReturn(new PageImpl<>(
                List.of(profile(1, "c-1", "Ali", 900, 5), profile(2, "c-2", "Vali", 500, 2)),
                PageRequest.of(0, 50), 2));

        PageDto dto = service.page(Period.ALL, 0, 50, "c-2");

        assertTrue(dto.rows().get(1).me());
        assertFalse(dto.rows().get(0).me());
        // Sahifada bor ekan — pastda mahkamlanadigan alohida qator kerak emas
        assertNull(dto.me());
    }

    @Test
    void currentPlayerOutsideThePageIsReturnedSeparately() {
        when(profiles.ranking(any(PageRequest.class))).thenReturn(new PageImpl<>(
                List.of(profile(1, "c-1", "Ali", 900, 5)), PageRequest.of(0, 1), 40));
        LearnerProfile mine = profile(7, "c-7", "Bekzod", 120, 3);
        when(profiles.findByClientId("c-7")).thenReturn(Optional.of(mine));
        when(profiles.aheadOf(eq(120), eq(7L))).thenReturn(24L);

        PageDto dto = service.page(Period.ALL, 0, 1, "c-7");

        assertNotNull(dto.me());
        assertEquals(25, dto.me().rank(), "24 kishi oldinda bo'lsa — o'rin 25");
        assertTrue(dto.me().me());
        assertTrue(dto.hasMore());
    }

    @Test
    void anonymousProfileGetsStableGuestLabel() {
        when(profiles.ranking(any(PageRequest.class))).thenReturn(new PageImpl<>(
                List.of(profile(1, "aaaa-bbbb-cc4f2a", null, 300, 1)), PageRequest.of(0, 50), 1));

        PageDto dto = service.page(Period.ALL, 0, 50, null);

        assertEquals("Mehmon-4F2A", dto.rows().get(0).displayName());
    }

    @Test
    void weekPeriodUsesXpEarnedInsideTheWindow() {
        // Davr kesimida XP profildagi jami emas, oraliqda yig'ilgani bo'lishi kerak
        when(results.xpEarnedSince(any(OffsetDateTime.class))).thenReturn(List.of(
                new Object[] {2L, 80},
                new Object[] {1L, 30}));
        when(profiles.findAllById(any())).thenReturn(List.of(
                profile(1, "c-1", "Ali", 900, 5),
                profile(2, "c-2", "Vali", 500, 2)));

        PageDto dto = service.page(Period.WEEK, 0, 50, "c-1");

        assertEquals(2, dto.rows().size());
        assertEquals("Vali", dto.rows().get(0).displayName());
        assertEquals(80, dto.rows().get(0).xp(), "haftalik XP — 80, jami 500 emas");
        assertEquals(30, dto.rows().get(1).xp());
        assertTrue(dto.rows().get(1).me());
    }

    @Test
    void emptyWeekReturnsEmptyBoard() {
        when(results.xpEarnedSince(any(OffsetDateTime.class))).thenReturn(List.of());

        PageDto dto = service.page(Period.WEEK, 0, 50, "c-1");

        assertTrue(dto.rows().isEmpty());
        assertEquals(0, dto.total());
        assertNull(dto.me());
    }

    @Test
    void pageSizeIsClamped() {
        when(profiles.ranking(any(PageRequest.class))).thenReturn(new PageImpl<>(List.of()));

        service.page(Period.ALL, -5, 5_000, null);

        // Manfiy sahifa 0 ga, haddan tashqari hajm 100 ga qisqaradi
        org.mockito.ArgumentCaptor<PageRequest> captor =
                org.mockito.ArgumentCaptor.forClass(PageRequest.class);
        org.mockito.Mockito.verify(profiles).ranking(captor.capture());
        assertEquals(0, captor.getValue().getPageNumber());
        assertEquals(100, captor.getValue().getPageSize());
    }

    // ============================== Sinfim (B25) ==============================

    @Test
    void classPageSortsByPeriodXpAndKeepsPupilsWithoutXp() {
        givenClassOfThree();
        // Haftada Vali 80, Ali 30 oldi; Sardor — hech narsa (jami XP undan past)
        when(results.xpEarnedSince(any(OffsetDateTime.class))).thenReturn(List.of(
                new Object[] {2L, 80}, new Object[] {1L, 30}));

        ClassPageDto dto = service.classPage(Period.WEEK, "c-3");

        assertNotNull(dto);
        assertEquals(3, dto.classSize());
        assertEquals("7-A", dto.classroomName());
        assertEquals(List.of("Vali", "Ali", "Sardor"), dto.rows().stream().map(RowDto::displayName).toList());
        assertEquals(List.of(80, 30, 0), dto.rows().stream().map(RowDto::xp).toList());
        // Sardor 0 XP bilan ham ro'yxatda va «men» qatori bor
        assertEquals(3, dto.classRank());
        assertNotNull(dto.me());
        assertEquals(0, dto.me().xp());
        assertTrue(dto.me().me());
    }

    /** Sinfdoshlarning clientId si javobda yo'q (u boshqa endpointlarda «kalit»); faqat «men» qatorida bor. */
    @Test
    void classPageHidesClassmatesClientIds() {
        givenClassOfThree();
        when(results.xpEarnedSince(any(OffsetDateTime.class))).thenReturn(List.of(
                new Object[] {2L, 80}, new Object[] {1L, 30}));

        ClassPageDto dto = service.classPage(Period.WEEK, "c-3");

        assertEquals("c-3", dto.me().clientId());
        for (RowDto r : dto.rows()) {
            assertEquals(r.me() ? "c-3" : "", r.clientId());
        }
        for (RowDto r : dto.podium()) {
            assertEquals("", r.clientId());
        }
    }

    @Test
    void classPageAllTimeUsesTotalXpButPodiumStaysWeekly() {
        givenClassOfThree();
        when(results.xpEarnedSince(any(OffsetDateTime.class))).thenReturn(List.of(
                new Object[] {2L, 80}, new Object[] {1L, 30}));

        ClassPageDto dto = service.classPage(Period.ALL, "c-1");

        assertEquals(List.of("Ali", "Vali", "Sardor"), dto.rows().stream().map(RowDto::displayName).toList());
        assertEquals(900, dto.rows().get(0).xp());
        assertEquals(1, dto.classRank());
        // Podium — haftalik: Vali birinchi, Sardor (0 XP) kirmaydi
        assertEquals(List.of("Vali", "Ali"), dto.podium().stream().map(RowDto::displayName).toList());
        assertEquals(List.of(1, 2), dto.podium().stream().map(RowDto::rank).toList());
        assertNotNull(dto.podium().get(0).avatar());
    }

    @Test
    void classPodiumHoldsAtMostThreeWithPositiveXp() {
        LearnerProfile a = pupil(1, "c-1", "A", 10, 5);
        LearnerProfile b = pupil(2, "c-2", "B", 20, 5);
        LearnerProfile c = pupil(3, "c-3", "C", 30, 5);
        LearnerProfile d = pupil(4, "c-4", "D", 40, 5);
        when(profiles.findByClientId("c-1")).thenReturn(Optional.of(a));
        when(profiles.findByClassroomIdOrderByXpDesc(5L)).thenReturn(List.of(d, c, b, a));
        when(profiles.staffProfileIds()).thenReturn(List.of());
        when(results.xpEarnedSince(any(OffsetDateTime.class))).thenReturn(List.of(
                new Object[] {4L, 40}, new Object[] {3L, 30}, new Object[] {2L, 20}, new Object[] {1L, 10}));

        ClassPageDto dto = service.classPage(Period.WEEK, "c-1");

        assertEquals(3, dto.podium().size());
        assertEquals(List.of("D", "C", "B"), dto.podium().stream().map(RowDto::displayName).toList());
        assertEquals(4, dto.classRank());
    }

    @Test
    void classPageEmptyWeekHasEmptyPodium() {
        givenClassOfThree();
        when(results.xpEarnedSince(any(OffsetDateTime.class))).thenReturn(List.of());

        ClassPageDto dto = service.classPage(Period.WEEK, "c-3");

        assertTrue(dto.podium().isEmpty());
        assertEquals(3, dto.rows().size());
        // Teng (0) XP da jami XP hal qiladi: Ali, Vali, Sardor
        assertEquals("Ali", dto.rows().get(0).displayName());
    }

    @Test
    void classPageIsNullWithoutClassroomOrProfile() {
        when(profiles.findByClientId("c-9")).thenReturn(Optional.of(profile(9, "c-9", "Yolg'iz", 50, 0)));

        assertNull(service.classPage(Period.WEEK, "c-9"));
        assertNull(service.classPage(Period.WEEK, "nobody"));
        assertNull(service.classPage(Period.WEEK, null));
        assertNull(service.classPage(Period.WEEK, " "));
    }

    @Test
    void weekBoardDropsStaffProfiles() {
        when(profiles.staffProfileIds()).thenReturn(List.of(7L));
        when(results.xpEarnedSince(any(OffsetDateTime.class))).thenReturn(List.of(
                new Object[] {7L, 500}, new Object[] {1L, 30}));
        when(profiles.findAllById(any())).thenReturn(List.of(profile(1, "c-1", "Ali", 900, 5)));

        PageDto dto = service.page(Period.WEEK, 0, 50, null);

        assertEquals(1, dto.rows().size());
        assertEquals("Ali", dto.rows().get(0).displayName());
        assertEquals(1, dto.total());
        assertNull(dto.rows().get(0).avatar(), "umumiy jadvalda avatar yo'q");
    }

    @Test
    void classPageHidesStaffProfilesButKeepsTheViewer() {
        LearnerProfile teacher = pupil(10, "c-t", "Ustoz", 9999, 5);
        LearnerProfile kid = pupil(1, "c-1", "Ali", 50, 5);
        when(profiles.findByClientId("c-1")).thenReturn(Optional.of(kid));
        when(profiles.findByClassroomIdOrderByXpDesc(5L)).thenReturn(List.of(teacher, kid));
        when(profiles.staffProfileIds()).thenReturn(List.of(10L));
        when(results.xpEarnedSince(any(OffsetDateTime.class))).thenReturn(List.of());

        ClassPageDto dto = service.classPage(Period.ALL, "c-1");

        assertEquals(1, dto.classSize());
        assertEquals(List.of("Ali"), dto.rows().stream().map(RowDto::displayName).toList());
    }

    /** B52: o'qituvchi arizachisi (roli hali USER) hafta jadvaliga tushmaydi, o'rinlarda «teshik» yo'q. */
    @Test
    void weekBoardSkipsProfilesExcludedFromRanking() {
        LearnerProfile applicant = profile(7, "c-7", "Ustoz", 500, 0);
        applicant.setExcludedFromRanking(true);
        when(profiles.staffProfileIds()).thenReturn(List.of());
        when(results.xpEarnedSince(any(OffsetDateTime.class))).thenReturn(List.of(
                new Object[] {7L, 500}, new Object[] {1L, 30}));
        when(profiles.findAllById(any())).thenReturn(List.of(applicant, profile(1, "c-1", "Ali", 900, 5)));

        PageDto dto = service.page(Period.WEEK, 0, 50, "c-7");

        assertEquals(1, dto.rows().size());
        assertEquals("Ali", dto.rows().get(0).displayName());
        assertEquals(1, dto.rows().get(0).rank(), "o'qituvchi tashlab ketilgach o'rin 1 dan boshlanadi");
        assertEquals(1, dto.total());
        assertNull(dto.me(), "reytingdan chiqarilgan hisobda «men» qatori yo'q");
    }

    @Test
    void allTimeMeRowIsNullForExcludedProfile() {
        when(profiles.ranking(any(PageRequest.class))).thenReturn(new PageImpl<>(
                List.of(profile(1, "c-1", "Ali", 900, 5)), PageRequest.of(0, 1), 1));
        LearnerProfile applicant = profile(7, "c-7", "Ustoz", 500, 0);
        applicant.setExcludedFromRanking(true);
        when(profiles.findByClientId("c-7")).thenReturn(Optional.of(applicant));

        assertNull(service.page(Period.ALL, 0, 1, "c-7").me());
    }
}
