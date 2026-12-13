package uz.tiriktarix.parent;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.classroom.AwardSkill;
import uz.tiriktarix.classroom.TeacherAward;
import uz.tiriktarix.classroom.TeacherAwardRepository;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.pair.PairStreak;
import uz.tiriktarix.pair.PairStreakRepository;
import uz.tiriktarix.parent.ParentLinkService.LinkState;
import uz.tiriktarix.parent.ParentLinkService.ParentCard;
import uz.tiriktarix.profile.ActivityDay;
import uz.tiriktarix.profile.ActivityDayRepository;
import uz.tiriktarix.profile.AlbumService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;

/** «Ota-onamga ko'rsat» (B50): havola hayoti, ota-ona kartasi hisobi va maxfiylik. */
class ParentLinkServiceTest {

    private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");
    /** 2026-12-10 10:00 Toshkent. */
    private static final Instant NOW = Instant.parse("2026-12-10T05:00:00Z");
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 10);
    private static final long CLASS = 5L;
    private static final String TOKEN = "T".repeat(43);

    private final ParentLinkRepository links = mock(ParentLinkRepository.class);
    private final LearnerProfileRepository profiles = mock(LearnerProfileRepository.class);
    private final ProfileService profileService = mock(ProfileService.class);
    private final QuizResultRepository quizResults = mock(QuizResultRepository.class);
    private final TeacherAwardRepository awards = mock(TeacherAwardRepository.class);
    private final EraRepository eras = mock(EraRepository.class);
    private final HeroRepository heroes = mock(HeroRepository.class);
    private final AlbumService albumService = mock(AlbumService.class);
    private final PairStreakRepository pairs = mock(PairStreakRepository.class);
    private final ActivityDayRepository activityDays = mock(ActivityDayRepository.class);
    private final ParentLinkService service = new ParentLinkService(links, profiles, profileService, quizResults,
            awards, eras, heroes, albumService, pairs, activityDays, Clock.fixed(NOW, TASHKENT));

    private long nextLinkId = 100;

    @BeforeEach
    void setUp() {
        when(links.saveAndFlush(any())).thenAnswer(i -> {
            ParentLink l = i.getArgument(0);
            if (l.getId() == null) {
                ReflectionTestUtils.setField(l, "id", nextLinkId++);
            }
            return l;
        });
        when(links.findFirstByProfileIdAndRevokedAtIsNull(anyLong())).thenReturn(Optional.empty());
        when(links.findByTokenAndRevokedAtIsNull(anyString())).thenReturn(Optional.empty());
        when(profileService.weekDays(any(), any())).thenReturn(List.of(false, false, false, false, false, false, false));
        when(quizResults.findByProfileIdAndCreatedAtAfterOrderByCreatedAtDesc(anyLong(), any())).thenReturn(List.of());
        when(awards.findByProfileIdAndCreatedAtAfterOrderByCreatedAtDesc(anyLong(), any())).thenReturn(List.of());
        when(albumService.albumOf(any(), any(), any())).thenReturn(new AlbumService.Album("UZ", 12, 121, Map.of()));
        when(pairs.findInvolving(anyLong(), eq(PairStreak.ACTIVE))).thenReturn(List.of());
        when(activityDays.findByProfileIdAndDayAfterOrderByDay(anyLong(), any())).thenReturn(List.of());
    }

    private static AuthPrincipal user(long id) {
        return new AuthPrincipal(id, "client-" + id, "USER");
    }

    private LearnerProfile pupil(long id, Long classroomId) {
        LearnerProfile p = new LearnerProfile("client-" + id);
        ReflectionTestUtils.setField(p, "id", id);
        ReflectionTestUtils.setField(p, "classroomId", classroomId);
        ReflectionTestUtils.setField(p, "userId", id);
        ReflectionTestUtils.setField(p, "displayName", "  Bola" + id + " ");
        ReflectionTestUtils.setField(p, "firstName", "Anvar");
        ReflectionTestUtils.setField(p, "lastName", "Karimov");
        ReflectionTestUtils.setField(p, "schoolUz", "12-maktab");
        when(profiles.findById(id)).thenReturn(Optional.of(p));
        when(profiles.findByClientId("client-" + id)).thenReturn(Optional.of(p));
        return p;
    }

    private ParentLink link(long profileId, String token) {
        ParentLink l = new ParentLink(profileId, token, OffsetDateTime.now(Clock.fixed(NOW, TASHKENT)).minusDays(3));
        ReflectionTestUtils.setField(l, "id", nextLinkId++);
        when(links.findFirstByProfileIdAndRevokedAtIsNull(profileId)).thenReturn(Optional.of(l));
        when(links.findByTokenAndRevokedAtIsNull(token)).thenReturn(Optional.of(l));
        return l;
    }

    private static int status(org.junit.jupiter.api.function.Executable e) {
        return assertThrows(ResponseStatusException.class, e).getStatusCode().value();
    }

    // ============================== Havola ==============================

    @Test
    void createWithoutActiveSavesLinkWith43CharToken() {
        pupil(1, CLASS);
        LinkState s = service.create(user(1), false);
        assertNotNull(s.token());
        assertEquals(43, s.token().length());
        assertTrue(ParentCardMath.tokenShape(s.token()));
        assertEquals(0, s.viewCount());
        verify(links).saveAndFlush(any(ParentLink.class));
    }

    @Test
    void repeatedCreateReturnsSameLinkWithoutSave() {
        pupil(1, CLASS);
        link(1, TOKEN);
        LinkState s = service.create(user(1), false);
        assertEquals(TOKEN, s.token());
        verify(links, never()).saveAndFlush(any());
        verify(links, never()).save(any());
    }

    @Test
    void rotateRevokesOldAndCreatesNew() {
        pupil(1, CLASS);
        ParentLink old = link(1, TOKEN);
        LinkState s = service.create(user(1), true);
        assertNotEquals(TOKEN, s.token());
        assertFalse(old.isActive());
        assertNotNull(old.getRevokedAt());
        ArgumentCaptor<ParentLink> saved = ArgumentCaptor.forClass(ParentLink.class);
        verify(links, org.mockito.Mockito.times(2)).saveAndFlush(saved.capture());
        assertEquals(old, saved.getAllValues().get(0));
        assertTrue(saved.getAllValues().get(1).isActive());
    }

    @Test
    void eleventhLinkOfTheDayIsTooManyRequests() {
        pupil(1, CLASS);
        ParentLink old = link(1, TOKEN);
        OffsetDateTime startOfDay = TODAY.atStartOfDay(TASHKENT).toOffsetDateTime();
        when(links.countByProfileIdAndCreatedAtAfter(1L, startOfDay)).thenReturn(10L);
        assertEquals(429, status(() -> service.create(user(1), true)));
        // Chegarada eski havola bekor qilinmaydi — bola havolasiz qolmaydi
        assertTrue(old.isActive());
        verify(links, never()).saveAndFlush(any());
    }

    @Test
    void teacherAndAnonymousAreRejected() {
        assertEquals(403, status(() -> service.create(new AuthPrincipal(9L, "client-9", "TEACHER"), false)));
        assertEquals(403, status(() -> service.mine(new AuthPrincipal(9L, null, "ADMIN"))));
        assertEquals(401, status(() -> service.create(null, false)));
        assertEquals(404, status(() -> service.mine(user(77))));
    }

    @Test
    void revokeWithoutActiveIsNone() {
        pupil(1, CLASS);
        assertEquals(LinkState.none(), service.revoke(user(1)));
        verify(links, never()).saveAndFlush(any());
    }

    @Test
    void revokeDisablesActiveLink() {
        pupil(1, CLASS);
        ParentLink l = link(1, TOKEN);
        assertNull(service.revoke(user(1)).token());
        assertFalse(l.isActive());
        verify(links).saveAndFlush(l);
    }

    @Test
    void mineReturnsActiveLinkOrNone() {
        pupil(1, CLASS);
        assertNull(service.mine(user(1)).token());
        link(1, TOKEN);
        assertEquals(TOKEN, service.mine(user(1)).token());
    }

    // ============================== Karta ==============================

    @Test
    void badTokenShapeIsNotFoundWithoutDatabase() {
        assertEquals(404, status(() -> service.card("short", false)));
        assertEquals(404, status(() -> service.card(null, false)));
        assertEquals(404, status(() -> service.card("A".repeat(42) + "/", false)));
        verifyNoInteractions(links);
    }

    @Test
    void revokedOrUnknownTokenIsNotFound() {
        // findByTokenAndRevokedAtIsNull bekor qilinganni ham topmaydi
        assertEquals(404, status(() -> service.card(TOKEN, false)));
        verify(links, never()).markViewed(anyLong(), any());
    }

    @Test
    void parentViewCountsButPreviewDoesNot() {
        pupil(1, CLASS);
        ParentLink l = link(1, TOKEN);
        service.card(TOKEN, true);
        verify(links, never()).markViewed(anyLong(), any());
        service.card(TOKEN, false);
        verify(links).markViewed(eq(l.getId()), eq(OffsetDateTime.now(Clock.fixed(NOW, TASHKENT))));
    }

    @Test
    void weekWindowStartsSixDaysAgoAtTashkentMidnight() {
        pupil(1, CLASS);
        link(1, TOKEN);
        when(profileService.weekDays(any(), eq(TODAY)))
                .thenReturn(List.of(true, false, true, true, false, false, true));
        ParentCard card = service.card(TOKEN, false);

        ArgumentCaptor<OffsetDateTime> since = ArgumentCaptor.forClass(OffsetDateTime.class);
        verify(quizResults).findByProfileIdAndCreatedAtAfterOrderByCreatedAtDesc(eq(1L), since.capture());
        assertEquals(OffsetDateTime.parse("2026-12-04T00:00+05:00").toInstant(), since.getValue().toInstant());
        verify(awards).findByProfileIdAndCreatedAtAfterOrderByCreatedAtDesc(eq(1L), eq(since.getValue()));

        assertEquals(LocalDate.of(2026, 12, 4), card.weekFrom());
        assertEquals(TODAY, card.weekTo());
        assertEquals(7, card.days().size());
        assertEquals(LocalDate.of(2026, 12, 4), card.days().get(0).date());
        assertTrue(card.days().get(0).active());
        assertEquals(TODAY, card.days().get(6).date());
        assertEquals(4, card.activeDays());
        assertEquals("Bola1", card.displayName());
    }

    @Test
    void weekXpQuizzesAccuracyAndBestEra() {
        pupil(1, CLASS);
        link(1, TOKEN);
        when(quizResults.findByProfileIdAndCreatedAtAfterOrderByCreatedAtDesc(eq(1L), any())).thenReturn(List.of(
                new QuizResult(1L, "era:temuriylar:easy", 4, 5, 20),
                new QuizResult(1L, "hero:amir-temur", 3, 5, 15),
                new QuizResult(1L, "era:arab", 5, 10, 10),
                // Halol nazorat (yopiq ball) va «Kim bu?» (urinish kodi) — testlar/aniqlik/davrga kirmaydi
                new QuizResult(1L, "assignment:7", 10, 10, 0),
                new QuizResult(1L, "kimbu:amir-temur", 1, 4, 0)));
        when(awards.findByProfileIdAndCreatedAtAfterOrderByCreatedAtDesc(eq(1L), any())).thenReturn(List.of(
                new TeacherAward(9L, 1L, CLASS, AwardSkill.BARAKALLA, null, OffsetDateTime.now())));
        Hero temur = new Hero();
        ReflectionTestUtils.setField(temur, "eraId", 3L);
        when(heroes.findBySlug("amir-temur")).thenReturn(Optional.of(temur));
        Era temuriylar = new Era();
        ReflectionTestUtils.setField(temuriylar, "code", "temuriylar");
        ReflectionTestUtils.setField(temuriylar, "nameUz", "Temuriylar davri");
        when(eras.findById(3L)).thenReturn(Optional.of(temuriylar));
        when(eras.findByCode("temuriylar")).thenReturn(Optional.of(temuriylar));

        ParentCard card = service.card(TOKEN, false);
        assertEquals(20 + 15 + 10 + AwardSkill.BARAKALLA.xp(), card.weekXp());
        assertEquals(3, card.quizzes());
        assertEquals(60, card.accuracyPct());
        assertEquals("temuriylar", card.bestEra().code());
        assertEquals(7, card.bestEra().correct());
        // Ruscha nom bo'sh — o'zbekchasi
        assertEquals("Temuriylar davri", card.bestEra().nameRu());
    }

    @Test
    void praisesAreCappedAtFiveAndUnknownSkillSkipped() {
        pupil(1, CLASS);
        link(1, TOKEN);
        List<TeacherAward> list = new ArrayList<>();
        TeacherAward retired = new TeacherAward(9L, 1L, CLASS, AwardSkill.FAOL, null, OffsetDateTime.now());
        ReflectionTestUtils.setField(retired, "skillCode", "ESKI_PLITKA");
        list.add(retired);
        for (int i = 0; i < 6; i++) {
            list.add(new TeacherAward(9L, 1L, CLASS, AwardSkill.TEZ_OSDI, null, OffsetDateTime.now()));
        }
        when(awards.findByProfileIdAndCreatedAtAfterOrderByCreatedAtDesc(eq(1L), any())).thenReturn(list);
        ParentCard card = service.card(TOKEN, false);
        assertEquals(5, card.praises().size());
        assertEquals(AwardSkill.TEZ_OSDI.emoji(), card.praises().get(0).emoji());
        assertEquals(AwardSkill.TEZ_OSDI.titleRu(), card.praises().get(0).titleRu());
    }

    @Test
    void albumIsNullWhenEmpty() {
        pupil(1, CLASS);
        link(1, TOKEN);
        assertEquals(new ParentLinkService.AlbumProgress(12, 121), service.card(TOKEN, false).album());
        when(albumService.albumOf(any(), any(), any())).thenReturn(new AlbumService.Album("UZ", 0, 0, Map.of()));
        assertNull(service.card(TOKEN, false).album());
    }

    @Test
    void staleStreakIsZeroAfterTwoIdleDaysWithoutShield() {
        LearnerProfile p = pupil(1, CLASS);
        link(1, TOKEN);
        ReflectionTestUtils.setField(p, "streakDays", 12);
        ReflectionTestUtils.setField(p, "bestStreak", 15);
        ReflectionTestUtils.setField(p, "lastActiveDate", TODAY.minusDays(5));
        ParentCard card = service.card(TOKEN, false);
        assertEquals(0, card.streakDays());
        assertEquals(15, card.bestStreak());
        assertTrue(card.praises().isEmpty());
        assertNull(card.bestEra());
        assertNull(card.accuracyPct());

        ReflectionTestUtils.setField(p, "lastActiveDate", TODAY.minusDays(1));
        assertEquals(12, service.card(TOKEN, false).streakDays());
    }

    @Test
    void pairWithPartnerInOtherClassIsHiddenAndNothingIsClosed() {
        pupil(1, CLASS);
        pupil(2, 6L); // sherik boshqa sinfga o'tgan
        link(1, TOKEN);
        PairStreak pair = new PairStreak(CLASS, 1L, 2L);
        pair.accept(TODAY.minusDays(10), OffsetDateTime.now());
        when(pairs.findInvolving(1L, PairStreak.ACTIVE)).thenReturn(List.of(pair));
        assertNull(service.card(TOKEN, false).pair());
        verify(pairs, never()).save(any());
        assertEquals(PairStreak.ACTIVE, pair.getStatus());
    }

    @Test
    void pairStreakCountsSharedDays() {
        LearnerProfile me = pupil(1, CLASS);
        LearnerProfile partner = pupil(2, CLASS);
        link(1, TOKEN);
        PairStreak pair = new PairStreak(CLASS, 2L, 1L);
        pair.accept(TODAY.minusDays(10), OffsetDateTime.now());
        when(pairs.findInvolving(1L, PairStreak.ACTIVE)).thenReturn(List.of(pair));
        ReflectionTestUtils.setField(me, "lastActiveDate", TODAY);
        ReflectionTestUtils.setField(partner, "lastActiveDate", TODAY);
        when(activityDays.findByProfileIdAndDayAfterOrderByDay(eq(1L), any())).thenReturn(days(1L, 1, 2, 3, 4));
        when(activityDays.findByProfileIdAndDayAfterOrderByDay(eq(2L), any())).thenReturn(days(2L, 1, 2, 3));
        ParentLinkService.PairInfo info = service.card(TOKEN, false).pair();
        assertEquals(4, info.streakDays());
        assertTrue(info.bothToday());
    }

    private static List<ActivityDay> days(long profileId, int... ago) {
        return Arrays.stream(ago).mapToObj(n -> new ActivityDay(profileId, TODAY.minusDays(n))).toList();
    }

    @Test
    void parentCardHasNoIdentifyingFields() {
        Set<String> names = Arrays.stream(ParentCard.class.getRecordComponents())
                .map(c -> c.getName()).collect(Collectors.toSet());
        for (String forbidden : List.of("firstName", "lastName", "birthDate", "regionUz", "districtUz",
                "schoolUz", "grade", "classroomId", "clientId", "teacherName", "partnerName", "profileId")) {
            assertFalse(names.contains(forbidden), forbidden);
        }
        Set<String> pairFields = Arrays.stream(ParentLinkService.PairInfo.class.getRecordComponents())
                .map(c -> c.getName()).collect(Collectors.toSet());
        assertEquals(Set.of("streakDays", "bothToday"), pairFields);
    }
}
