package uz.tiriktarix.assignment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.assignment.AssignmentService.Status;
import uz.tiriktarix.assignment.ClassroomAssignment.Kind;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.chat.Conversation;
import uz.tiriktarix.chat.ConversationRepository;
import uz.tiriktarix.classroom.Classroom;
import uz.tiriktarix.classroom.ClassroomRepository;
import uz.tiriktarix.classroom.ClassroomService;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmWatch;
import uz.tiriktarix.film.FilmWatchRepository;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.profile.AchievementService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;

/**
 * Topshiriqlar qoidalari: natija topshiriqdan KEYIN bo'lishi, chegaradan past
 * natija bonus bermasligi, bonus bir martaligi, kechikkanda yarmi, begona
 * sinfga kirib bo'lmasligi. Sinf egaligi haqiqiy {@link ClassroomService} orqali.
 */
class AssignmentServiceTest {

    private static final long CLASS_ID = 5L;
    private static final long PROFILE_ID = 7L;

    private final ClassroomRepository classrooms = mock(ClassroomRepository.class);
    private final LearnerProfileRepository profiles = mock(LearnerProfileRepository.class);
    private final QuizResultRepository quizResults = mock(QuizResultRepository.class);
    private final ConversationRepository conversations = mock(ConversationRepository.class);
    private final HeroRepository heroes = mock(HeroRepository.class);
    private final EraRepository eras = mock(EraRepository.class);
    private final FilmRepository films = mock(FilmRepository.class);
    private final FilmWatchRepository filmWatches = mock(FilmWatchRepository.class);
    private final ClassroomAssignmentRepository assignments = mock(ClassroomAssignmentRepository.class);
    private final AssignmentTargetRepository targets = mock(AssignmentTargetRepository.class);
    private final AssignmentCompletionRepository completions = mock(AssignmentCompletionRepository.class);
    private final CardSessionRepository cardSessions = mock(CardSessionRepository.class);

    private final ClassroomService classroomService = new ClassroomService(classrooms, profiles, quizResults,
            conversations, heroes, eras, films, filmWatches, mock(AchievementService.class), mock(AvatarService.class));
    private final AssignmentService service = new AssignmentService(assignments, targets, completions, cardSessions,
            classroomService, profiles, quizResults, filmWatches, conversations, heroes, eras, films);

    private final OffsetDateTime now = OffsetDateTime.now();
    private final OffsetDateTime created = now.minusDays(2);
    private final OffsetDateTime due = now.plusDays(3);
    private LearnerProfile pupil;

    @BeforeEach
    void setUp() {
        pupil = new LearnerProfile("client-7");
        ReflectionTestUtils.setField(pupil, "id", PROFILE_ID);
        pupil.setClassroomId(CLASS_ID);
        when(profiles.findByClientId("client-7")).thenReturn(Optional.of(pupil));
        when(classrooms.findById(CLASS_ID)).thenReturn(Optional.of(new Classroom("K7M3PX", "7-A", 100L, null)));
        when(assignments.save(any())).thenAnswer(inv -> {
            ClassroomAssignment a = inv.getArgument(0);
            ReflectionTestUtils.setField(a, "id", 1L);
            return a;
        });
    }

    private static AuthPrincipal teacher(long userId) {
        return new AuthPrincipal(userId, "client-" + userId, "TEACHER");
    }

    private static final AuthPrincipal PUPIL = new AuthPrincipal(70L, "client-7", "USER");

    private ClassroomAssignment assignment(Kind kind, String scope, Integer minScore) {
        ClassroomAssignment a = new ClassroomAssignment(CLASS_ID, 100L, kind, scope, "Mavzu", null,
                due, minScore, null, 20);
        ReflectionTestUtils.setField(a, "id", 1L);
        ReflectionTestUtils.setField(a, "createdAt", created);
        when(assignments.findByClassroomIdAndClosedAtIsNull(CLASS_ID)).thenReturn(List.of(a));
        when(assignments.findById(1L)).thenReturn(Optional.of(a));
        return a;
    }

    private static QuizResult result(int score, int total, OffsetDateTime at) {
        QuizResult r = mock(QuizResult.class);
        when(r.getScore()).thenReturn(score);
        when(r.getTotal()).thenReturn(total);
        when(r.getCreatedAt()).thenReturn(at);
        return r;
    }

    private void quizResultsAre(QuizResult... rs) {
        when(quizResults.findByProfileIdAndScopeStartingWithAndCreatedAtAfter(eq(PROFILE_ID),
                eq("era:temuriylar:"), any())).thenReturn(List.of(rs));
    }

    // ============================ Sinov: avtomatik hisob ============================

    /** Natija topshiriqdan oldin bo'lsa baza uni qaytarmaydi — so'rov aynan createdAt bilan beriladi. */
    @Test
    void onlyResultsAfterCreationAreAsked() {
        assignment(Kind.QUIZ_ERA, "era:temuriylar", 80);

        List<AssignmentService.MyAssignment> mine = service.mine(PUPIL);

        verify(quizResults).findByProfileIdAndScopeStartingWithAndCreatedAtAfter(PROFILE_ID, "era:temuriylar:", created);
        assertEquals(Status.NOT_STARTED, mine.get(0).status());
        verify(completions, never()).insertIfAbsent(any(), any(), any(), any(), anyBoolean(), anyInt());
    }

    @Test
    void belowThresholdIsDoneWithoutCompletionOrBonus() {
        assignment(Kind.QUIZ_ERA, "era:temuriylar", 80);
        quizResultsAre(result(3, 5, now.minusHours(1)));

        AssignmentService.MyAssignment m = service.mine(PUPIL).get(0);

        assertEquals(Status.DONE, m.status());
        assertEquals(60, m.bestScorePct());
        verify(completions, never()).insertIfAbsent(any(), any(), any(), any(), anyBoolean(), anyInt());
        assertEquals(0, pupil.getXp());
    }

    @Test
    void aboveThresholdWritesCompletionAndGivesFullBonusOnTime() {
        assignment(Kind.QUIZ_ERA, "era:temuriylar", 80);
        OffsetDateTime at = now.minusHours(1);
        quizResultsAre(result(3, 5, now.minusHours(3)), result(5, 5, at));
        when(completions.insertIfAbsent(any(), any(), any(), any(), anyBoolean(), anyInt())).thenReturn(1);

        AssignmentService.MyAssignment m = service.mine(PUPIL).get(0);

        assertEquals(Status.DONE_THRESHOLD, m.status());
        assertEquals(100, m.bestScorePct());
        assertFalse(m.late());
        assertEquals("/testlar?era=temuriylar", m.href());
        verify(completions).insertIfAbsent(1L, PROFILE_ID, at, 100, false, 20);
        assertEquals(20, pupil.getXp());
    }

    /** Talabni bajargan natija muddatdan keyin bo'lsa — kech, bonus yarmi. */
    @Test
    void completionAfterDeadlineIsLateAndGivesHalfBonus() {
        ClassroomAssignment a = assignment(Kind.QUIZ_ERA, "era:temuriylar", 80);
        a.setDueAt(now.minusDays(1));
        quizResultsAre(result(4, 5, now.minusHours(2)));
        when(completions.insertIfAbsent(any(), any(), any(), any(), anyBoolean(), anyInt())).thenReturn(1);

        AssignmentService.MyAssignment m = service.mine(PUPIL).get(0);

        assertEquals(Status.DONE_THRESHOLD, m.status());
        assertTrue(m.late());
        verify(completions).insertIfAbsent(eq(1L), eq(PROFILE_ID), any(), eq(80), eq(true), eq(10));
        assertEquals(10, pupil.getXp());
    }

    /** Bajarilish allaqachon yozilgan — qayta hisoblanmaydi, XP qo'shilmaydi. */
    @Test
    void repeatedCallDoesNotDoubleBonus() {
        assignment(Kind.QUIZ_ERA, "era:temuriylar", 80);
        when(completions.findByProfileId(PROFILE_ID)).thenReturn(List.of(
                new AssignmentCompletion(1L, PROFILE_ID, now.minusHours(1), 100, false, 20)));

        AssignmentService.MyAssignment m = service.mine(PUPIL).get(0);

        assertEquals(Status.DONE_THRESHOLD, m.status());
        verify(completions, never()).insertIfAbsent(any(), any(), any(), any(), anyBoolean(), anyInt());
        assertEquals(0, pupil.getXp());
    }

    /** Parallel so'rov oldin yozib qo'ygan (0 satr) — bonus berilmaydi. */
    @Test
    void concurrentInsertGivesNoSecondBonus() {
        assignment(Kind.QUIZ_ERA, "era:temuriylar", 80);
        quizResultsAre(result(5, 5, now.minusHours(1)));
        when(completions.insertIfAbsent(any(), any(), any(), any(), anyBoolean(), anyInt())).thenReturn(0);

        service.mine(PUPIL);

        assertEquals(0, pupil.getXp());
    }

    @Test
    void withoutThresholdAnyAttemptCounts() {
        assignment(Kind.QUIZ_ERA, "era:temuriylar", null);
        quizResultsAre(result(1, 5, now.minusHours(1)));
        when(completions.insertIfAbsent(any(), any(), any(), any(), anyBoolean(), anyInt())).thenReturn(1);

        assertEquals(Status.DONE_THRESHOLD, service.mine(PUPIL).get(0).status());
        assertEquals(20, pupil.getXp());
    }

    // ============================ Boshqa turlar ============================

    @Test
    void heroTalkCountsConversationAfterCreation() {
        assignment(Kind.HERO_TALK, "hero:amir-temur", null);
        Hero hero = mock(Hero.class);
        when(hero.getId()).thenReturn(3L);
        when(heroes.findBySlug("amir-temur")).thenReturn(Optional.of(hero));
        Conversation talk = mock(Conversation.class);
        when(talk.getStartedAt()).thenReturn(now.minusHours(1));
        when(conversations.findFirstByClientIdAndHeroIdAndStartedAtAfterOrderByStartedAtAsc("client-7", 3L, created))
                .thenReturn(Optional.of(talk));
        when(completions.insertIfAbsent(any(), any(), any(), any(), anyBoolean(), anyInt())).thenReturn(1);

        AssignmentService.MyAssignment m = service.mine(PUPIL).get(0);

        assertEquals(Status.DONE_THRESHOLD, m.status());
        assertEquals("/qahramonlar/amir-temur", m.href());
    }

    @Test
    void heroTalkWithoutConversationIsNotStarted() {
        assignment(Kind.HERO_TALK, "hero:amir-temur", null);
        Hero hero = mock(Hero.class);
        when(hero.getId()).thenReturn(3L);
        when(heroes.findBySlug("amir-temur")).thenReturn(Optional.of(hero));

        assertEquals(Status.NOT_STARTED, service.mine(PUPIL).get(0).status());
    }

    /** Chegarasiz film: to'liq ko'rish yetarli; ko'rish topshiriqdan oldin bo'lsa — hisobga olinmaydi. */
    @Test
    void filmWatchCountsOnlyAfterCreationWhenNoThreshold() {
        assignment(Kind.FILM, "film:9", null);
        FilmWatch old = new FilmWatch(PROFILE_ID, 9L);
        old.setCompletedAt(created.minusDays(5));
        when(filmWatches.findByProfileIdAndFilmId(PROFILE_ID, 9L)).thenReturn(Optional.of(old));

        assertEquals(Status.NOT_STARTED, service.mine(PUPIL).get(0).status());

        FilmWatch fresh = new FilmWatch(PROFILE_ID, 9L);
        fresh.setCompletedAt(now.minusHours(1));
        when(filmWatches.findByProfileIdAndFilmId(PROFILE_ID, 9L)).thenReturn(Optional.of(fresh));
        when(completions.insertIfAbsent(any(), any(), any(), any(), anyBoolean(), anyInt())).thenReturn(1);

        AssignmentService.MyAssignment m = service.mine(PUPIL).get(0);
        assertEquals(Status.DONE_THRESHOLD, m.status());
        assertEquals("/filmlar?film=9", m.href());
    }

    /** Chegarali filmda faqat ko'rish — qisman; film testi chegaradan o'tsa — to'liq. */
    @Test
    void filmWithThresholdNeedsQuiz() {
        assignment(Kind.FILM, "film:9", 70);
        FilmWatch fresh = new FilmWatch(PROFILE_ID, 9L);
        fresh.setCompletedAt(now.minusHours(2));
        when(filmWatches.findByProfileIdAndFilmId(PROFILE_ID, 9L)).thenReturn(Optional.of(fresh));

        assertEquals(Status.DONE, service.mine(PUPIL).get(0).status());

        QuizResult filmQuiz = result(4, 5, now.minusHours(1));
        when(quizResults.findByProfileIdAndScopeAndCreatedAtAfter(PROFILE_ID, "film:9", created))
                .thenReturn(List.of(filmQuiz));
        when(completions.insertIfAbsent(any(), any(), any(), any(), anyBoolean(), anyInt())).thenReturn(1);

        assertEquals(Status.DONE_THRESHOLD, service.mine(PUPIL).get(0).status());
    }

    @Test
    void cardsCountsCardSessionAfterCreation() {
        assignment(Kind.CARDS, "era:temuriylar", null);
        assertEquals(Status.NOT_STARTED, service.mine(PUPIL).get(0).status());

        CardSession s = new CardSession(PROFILE_ID, "era:temuriylar", 12);
        when(cardSessions.findFirstByProfileIdAndScopeAndCreatedAtAfterOrderByCreatedAtAsc(PROFILE_ID, "era:temuriylar", created))
                .thenReturn(Optional.of(s));
        when(completions.insertIfAbsent(any(), any(), any(), any(), anyBoolean(), anyInt())).thenReturn(1);

        AssignmentService.MyAssignment m = service.mine(PUPIL).get(0);
        assertEquals(Status.DONE_THRESHOLD, m.status());
        assertEquals("/kutubxona?davr=temuriylar", m.href());
    }

    // ============================ O'quvchi ro'yxati ============================

    @Test
    void assignmentForOtherPupilsIsHidden() {
        assignment(Kind.CARDS, "era:temuriylar", null);
        when(targets.findByAssignmentIdIn(any())).thenReturn(List.of(new AssignmentTarget(1L, 99L)));

        assertTrue(service.mine(PUPIL).isEmpty());
    }

    @Test
    void pupilWithoutClassroomSeesNothing() {
        pupil.setClassroomId(null);

        assertTrue(service.mine(PUPIL).isEmpty());
        verify(assignments, never()).findByClassroomIdAndClosedAtIsNull(any());
    }

    // ============================ O'qituvchi: yaratish ============================

    private AssignmentService.CreateRequest request(Kind kind, String scope, OffsetDateTime dueAt) {
        return new AssignmentService.CreateRequest(kind, scope, null, dueAt, 80, null, null);
    }

    @Test
    void foreignTeacherGets404() {
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.create(teacher(200L), CLASS_ID, request(Kind.QUIZ_ERA, "era:temuriylar", due)));
        assertEquals(404, ex.getStatusCode().value());
        verify(assignments, never()).save(any());
    }

    @Test
    void foreignTeacherCannotOpenGrid() {
        assignment(Kind.CARDS, "era:temuriylar", null);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.grid(teacher(200L), 1L));
        assertEquals(404, ex.getStatusCode().value());
    }

    @Test
    void dueDateInThePastIs400() {
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.create(teacher(100L), CLASS_ID, request(Kind.QUIZ_ERA, "era:temuriylar", now.minusMinutes(1))));
        assertEquals(400, ex.getStatusCode().value());
    }

    @Test
    void unknownScopeIs400() {
        when(eras.findByCode("yoq")).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.create(teacher(100L), CLASS_ID, request(Kind.QUIZ_ERA, "era:yoq", due)));
        assertEquals(400, ex.getStatusCode().value());
        // tur va mavzu mos kelmasa ham rad etiladi: davr sinovi ajdod mavzusi bilan
        assertThrows(ResponseStatusException.class,
                () -> service.create(teacher(100L), CLASS_ID, request(Kind.QUIZ_ERA, "hero:amir-temur", due)));
    }

    @Test
    void createFillsDefaultTitlesInBothLanguages() {
        Era era = mock(Era.class);
        when(era.getNameUz()).thenReturn("Temuriylar davri");
        when(era.getNameRu()).thenReturn("Эпоха Тимуридов");
        when(eras.findByCode("temuriylar")).thenReturn(Optional.of(era));

        AssignmentService.AssignmentView v = service.create(teacher(100L), CLASS_ID,
                request(Kind.QUIZ_ERA, "era:temuriylar", due));

        assertEquals("Temuriylar davri", v.titleUz());
        assertEquals("Эпоха Тимуридов", v.titleRu());
        assertEquals(80, v.minScore());
        assertEquals(20, v.bonusXp());
        assertNull(v.targets());
    }

    /** O'qituvchi sarlavhani o'zgartirsa — uning so'zi qoladi, ruscha avto-sarlavha qo'shilmaydi. */
    @Test
    void customTitleHasNoAutoRussianTitle() {
        Era era = mock(Era.class);
        when(era.getNameUz()).thenReturn("Temuriylar davri");
        when(era.getNameRu()).thenReturn("Эпоха Тимуридов");
        when(eras.findByCode("temuriylar")).thenReturn(Optional.of(era));

        AssignmentService.AssignmentView v = service.create(teacher(100L), CLASS_ID,
                new AssignmentService.CreateRequest(Kind.QUIZ_ERA, "era:temuriylar", "  Uyga vazifa  ", due, null, null, null));

        assertEquals("Uyga vazifa", v.titleUz());
        assertNull(v.titleRu());
        assertNull(v.minScore());
    }

    /** Nishonga faqat shu sinfdagi bolalar tushadi; hech kim topilmasa — butun sinfga emas, xato. */
    @Test
    void targetsKeepOnlyPupilsOfThisClass() {
        Era era = mock(Era.class);
        when(eras.findByCode("temuriylar")).thenReturn(Optional.of(era));
        LearnerProfile stranger = new LearnerProfile("client-8");
        ReflectionTestUtils.setField(stranger, "id", 8L);
        stranger.setClassroomId(77L);
        when(profiles.findAllById(any())).thenReturn(List.of(pupil, stranger));

        service.create(teacher(100L), CLASS_ID,
                new AssignmentService.CreateRequest(Kind.QUIZ_ERA, "era:temuriylar", null, due, 80, null, List.of(7L, 8L)));

        verify(targets).save(any(AssignmentTarget.class));
        verify(targets, never()).save(org.mockito.ArgumentMatchers.argThat(t -> t.getProfileId().equals(8L)));

        when(profiles.findAllById(any())).thenReturn(List.of(stranger));
        assertThrows(ResponseStatusException.class, () -> service.create(teacher(100L), CLASS_ID,
                new AssignmentService.CreateRequest(Kind.QUIZ_ERA, "era:temuriylar", null, due, 80, null, List.of(8L))));
    }

    // ============================ O'qituvchi: jadval ============================

    /** Jadvalda uch holat farqlanadi va hisoblagichlar mos keladi. */
    @Test
    void gridDistinguishesThreeStates() {
        assignment(Kind.QUIZ_ERA, "era:temuriylar", 80);
        LearnerProfile good = new LearnerProfile("c-a");
        ReflectionTestUtils.setField(good, "id", 21L);
        LearnerProfile weak = new LearnerProfile("c-b");
        ReflectionTestUtils.setField(weak, "id", 22L);
        LearnerProfile idle = new LearnerProfile("c-c");
        ReflectionTestUtils.setField(idle, "id", 23L);
        when(profiles.findByClassroomIdOrderByXpDesc(CLASS_ID)).thenReturn(List.of(good, weak, idle));
        QuizResult perfect = result(5, 5, now.minusHours(1));
        QuizResult poor = result(2, 5, now.minusHours(1));
        when(perfect.getProfileId()).thenReturn(21L);
        when(poor.getProfileId()).thenReturn(22L);
        // butun sinf uchun BITTA so'rov (N+1 yo'q)
        when(quizResults.findByProfileIdInAndScopeStartingWithAndCreatedAtAfter(any(), eq("era:temuriylar:"), any()))
                .thenReturn(List.of(perfect, poor));

        AssignmentService.AssignmentGrid grid = service.grid(teacher(100L), 1L);

        assertEquals(List.of(Status.DONE_THRESHOLD, Status.DONE, Status.NOT_STARTED),
                grid.rows().stream().map(AssignmentService.GridRow::status).toList());
        assertEquals(3, grid.assignment().total());
        assertEquals(2, grid.assignment().done());
        assertEquals(1, grid.assignment().doneWithThreshold());
        assertEquals(1, grid.assignment().notStarted());
        verify(quizResults, times(1)).findByProfileIdInAndScopeStartingWithAndCreatedAtAfter(any(), any(), any());
        verify(quizResults, never()).findByProfileIdAndScopeStartingWithAndCreatedAtAfter(any(), any(), any());
        verify(targets, times(1)).findByAssignmentId(1L);
    }

    @Test
    void createRejectsTooManyOpenDuplicatesAndHugeTargetLists() {
        Era era = mock(Era.class);
        when(eras.findByCode("temuriylar")).thenReturn(Optional.of(era));

        when(assignments.countByClassroomIdAndClosedAtIsNull(CLASS_ID))
                .thenReturn((long) AssignmentService.MAX_OPEN_PER_CLASS);
        assertThrows(ResponseStatusException.class, () -> service.create(teacher(100L), CLASS_ID,
                request(Kind.QUIZ_ERA, "era:temuriylar", due)));
        when(assignments.countByClassroomIdAndClosedAtIsNull(CLASS_ID)).thenReturn(0L);

        when(assignments.existsByClassroomIdAndKindAndScopeAndClosedAtIsNullAndDueAtAfter(
                eq(CLASS_ID), eq(Kind.QUIZ_ERA), eq("era:temuriylar"), any())).thenReturn(true);
        assertThrows(ResponseStatusException.class, () -> service.create(teacher(100L), CLASS_ID,
                request(Kind.QUIZ_ERA, "era:temuriylar", due)));
        when(assignments.existsByClassroomIdAndKindAndScopeAndClosedAtIsNullAndDueAtAfter(
                any(), any(), any(), any())).thenReturn(false);

        List<Long> many = new java.util.ArrayList<>();
        for (long i = 1; i <= AssignmentService.MAX_TARGET_PUPILS + 1; i++) {
            many.add(i);
        }
        assertThrows(ResponseStatusException.class, () -> service.create(teacher(100L), CLASS_ID,
                new AssignmentService.CreateRequest(Kind.QUIZ_ERA, "era:temuriylar", null, due, 80, null, many)));
    }

    @Test
    void extendRequiresFutureDateAndCloseSetsClosedAt() {
        ClassroomAssignment a = assignment(Kind.CARDS, "era:temuriylar", null);

        assertThrows(ResponseStatusException.class, () -> service.extend(teacher(100L), 1L, now.minusDays(1)));
        OffsetDateTime later = now.plusDays(10);
        assertEquals(later, service.extend(teacher(100L), 1L, later).dueAt());

        service.close(teacher(100L), 1L);
        assertTrue(a.getClosedAt() != null);
    }

    // ============================ Kartalar to'plami ============================

    @Test
    void cardSessionIsValidatedAndSaved() {
        service.recordCardSession(PUPIL, "era:temuriylar", 12);
        verify(cardSessions).save(any(CardSession.class));

        assertThrows(ResponseStatusException.class, () -> service.recordCardSession(PUPIL, "riddle", 12));
        assertThrows(ResponseStatusException.class, () -> service.recordCardSession(PUPIL, "era:temuriylar", 0));
        assertThrows(ResponseStatusException.class, () -> service.recordCardSession(PUPIL, "era:temuriylar", 1),
                "bitta karta to'plam hisoblanmaydi");
    }

    @Test
    void cardSessionRightAfterAnotherIsIgnored() {
        CardSession recent = mock(CardSession.class);
        when(recent.getCreatedAt()).thenReturn(OffsetDateTime.now().minusSeconds(20));
        when(cardSessions.findFirstByProfileIdAndScopeOrderByCreatedAtDesc(PROFILE_ID, "era:temuriylar"))
                .thenReturn(Optional.of(recent));

        service.recordCardSession(PUPIL, "era:temuriylar", 12);

        verify(cardSessions, never()).save(any(CardSession.class));
    }

    @Test
    void hrefPerKind() {
        assertEquals("/testlar?era=x", AssignmentService.hrefFor(1L, Kind.QUIZ_ERA, "era:x"));
        assertEquals("/qahramonlar/y?mini=1", AssignmentService.hrefFor(1L, Kind.QUIZ_HERO, "hero:y"));
        assertEquals("/qahramonlar/y", AssignmentService.hrefFor(1L, Kind.HERO_TALK, "hero:y"));
        assertEquals("/filmlar?film=3", AssignmentService.hrefFor(1L, Kind.FILM, "film:3"));
        assertEquals("/kutubxona?ajdod=y", AssignmentService.hrefFor(1L, Kind.CARDS, "hero:y"));
        assertEquals("/kutubxona?davr=x", AssignmentService.hrefFor(1L, Kind.CARDS, "era:x"));
    }
}
