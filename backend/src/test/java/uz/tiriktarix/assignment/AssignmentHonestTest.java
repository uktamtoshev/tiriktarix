package uz.tiriktarix.assignment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.stream.LongStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.assignment.AssignmentService.Status;
import uz.tiriktarix.assignment.ClassroomAssignment.Kind;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.chat.ConversationRepository;
import uz.tiriktarix.classroom.Classroom;
import uz.tiriktarix.classroom.ClassroomRepository;
import uz.tiriktarix.classroom.ClassroomService;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.film.Film;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmWatchRepository;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.profile.AchievementService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.quiz.QuizAnswer;
import uz.tiriktarix.quiz.QuizAnswerRepository;
import uz.tiriktarix.quiz.QuizQuestion;
import uz.tiriktarix.quiz.QuizQuestionRepository;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;
import uz.tiriktarix.quiz.QuizService;

/** Halol nazorat (B91): variant, yaratish, sahifa holati, yuborish, niqob, ro'yxat, hisob va ochilish. */
class AssignmentHonestTest {

    private static final long CLASS_ID = 5L;
    private static final long ERA_ID = 3L;
    private static final String SCOPE = "assignment:1";

    private final ClassroomRepository classrooms = mock(ClassroomRepository.class);
    private final LearnerProfileRepository profiles = mock(LearnerProfileRepository.class);
    private final ClassroomAssignmentRepository assignments = mock(ClassroomAssignmentRepository.class);
    private final AssignmentTargetRepository targets = mock(AssignmentTargetRepository.class);
    private final AssignmentCompletionRepository completions = mock(AssignmentCompletionRepository.class);
    private final QuizAnswerRepository answers = mock(QuizAnswerRepository.class);
    private final QuizQuestionRepository bank = mock(QuizQuestionRepository.class);
    private final QuizResultRepository quizResults = mock(QuizResultRepository.class);
    private final EraRepository eras = mock(EraRepository.class);
    private final FilmRepository films = mock(FilmRepository.class);

    private final ClassroomService classroomService = new ClassroomService(classrooms, profiles, quizResults,
            mock(ConversationRepository.class), mock(HeroRepository.class), mock(EraRepository.class),
            mock(FilmRepository.class), mock(FilmWatchRepository.class), mock(AchievementService.class),
            mock(AvatarService.class));
    private final AssignmentService service = new AssignmentService(assignments, targets, completions,
            mock(CardSessionRepository.class), classroomService, profiles, quizResults,
            mock(FilmWatchRepository.class), mock(ConversationRepository.class), mock(HeroRepository.class),
            eras, films, null, mock(AssignmentQuestionRepository.class), answers, bank);

    private final OffsetDateTime now = OffsetDateTime.now();
    private final OffsetDateTime created = now.minusDays(2);
    private LearnerProfile anna;
    private LearnerProfile bobur;

    private static AuthPrincipal teacher() {
        return new AuthPrincipal(100L, "client-teacher", "TEACHER");
    }

    private static AuthPrincipal pupilAuth(long id) {
        return new AuthPrincipal(id, "client-" + id, "PUPIL");
    }

    private static LearnerProfile pupil(long id, String first) {
        LearnerProfile p = new LearnerProfile("client-" + id);
        ReflectionTestUtils.setField(p, "id", id);
        p.setClassroomId(CLASS_ID);
        ReflectionTestUtils.setField(p, "firstName", first);
        return p;
    }

    private static QuizQuestion question(long id) {
        QuizQuestion q = new QuizQuestion();
        ReflectionTestUtils.setField(q, "id", id);
        q.setQuestionUz("Savol " + id);
        return q;
    }

    private static List<Long> ids(long from, long count) {
        return LongStream.range(from, from + count).boxed().toList();
    }

    private void pool(int size) {
        Era era = new Era();
        ReflectionTestUtils.setField(era, "id", ERA_ID);
        when(eras.findByCode("temuriylar")).thenReturn(Optional.of(era));
        when(bank.findByEraId(ERA_ID)).thenReturn(ids(100, size).stream().map(AssignmentHonestTest::question).toList());
    }

    private QuizResult result(long profile, int score, int total, OffsetDateTime at) {
        QuizResult r = new QuizResult(profile, SCOPE, score, total, 0);
        ReflectionTestUtils.setField(r, "createdAt", at);
        ReflectionTestUtils.setField(r, "id", 500L + profile);
        return r;
    }

    @BeforeEach
    void setUp() {
        anna = pupil(7, "Anna");
        bobur = pupil(8, "Bobur");
        when(classrooms.findById(CLASS_ID)).thenReturn(Optional.of(new Classroom("K7M3PX", "7-A", 100L, null)));
        when(profiles.findByClassroomIdOrderByXpDesc(CLASS_ID)).thenReturn(List.of(anna, bobur));
        when(profiles.findByClientId("client-7")).thenReturn(Optional.of(anna));
        when(profiles.findByClientId("client-8")).thenReturn(Optional.of(bobur));
        when(assignments.save(any())).thenAnswer(inv -> {
            ClassroomAssignment a = inv.getArgument(0);
            if (a.getId() == null) ReflectionTestUtils.setField(a, "id", 1L);
            return a;
        });
        when(bank.findAllById(anyCollection())).thenAnswer(inv -> {
            Collection<Long> wanted = inv.getArgument(0);
            return wanted.stream().map(AssignmentHonestTest::question).toList();
        });
    }

    private ClassroomAssignment honest(boolean reveal, boolean variant, OffsetDateTime due) {
        ClassroomAssignment a = new ClassroomAssignment(CLASS_ID, 100L, Kind.QUIZ_ERA, "era:temuriylar",
                "Temuriylar", "Тимуриды", due, 80, reveal ? 1 : null, 20);
        ReflectionTestUtils.setField(a, "id", 1L);
        ReflectionTestUtils.setField(a, "createdAt", created);
        a.setRevealAfterDue(reveal);
        a.setPerPupilVariant(variant);
        when(assignments.findById(1L)).thenReturn(Optional.of(a));
        return a;
    }

    private AssignmentService.CreateRequest request(Kind kind, String scope, Boolean reveal, Boolean variant) {
        return new AssignmentService.CreateRequest(kind, scope, null, now.plusDays(3), 80, 5, null, null, null,
                reveal, variant);
    }

    private void sent(LearnerProfile p, boolean yes) {
        when(quizResults.existsByProfileIdAndScopeAndCreatedAtAfter(eq(p.getId()), eq(SCOPE), any())).thenReturn(yes);
    }

    // ============================ Variant ============================

    @Test
    void variantIsDeterministicAndDiffersBetweenPupils() {
        List<Long> poolIds = ids(1, 40);
        List<Long> first = AssignmentService.variantOf(1L, 7L, poolIds, 10);
        assertEquals(first, AssignmentService.variantOf(1L, 7L, poolIds, 10));
        assertNotEquals(first, AssignmentService.variantOf(1L, 8L, poolIds, 10));
        assertEquals(10, first.size());
        assertEquals(10, new HashSet<>(first).size());
        assertTrue(poolIds.containsAll(first));
        // Kichik pul — hammasi (takrorsiz), null lar tashlab yuboriladi
        List<Long> small = new ArrayList<>(ids(1, 6));
        small.add(null);
        small.add(3L);
        assertEquals(6, AssignmentService.variantOf(1L, 7L, small, 10).size());
        // profileId=0 — butun sinfga bitta to'plam
        assertEquals(AssignmentService.variantOf(1L, 0L, poolIds, 10), AssignmentService.variantOf(1L, 0L, poolIds, 10));
        // Boshqa topshiriq — boshqa variant
        assertNotEquals(first, AssignmentService.variantOf(2L, 7L, poolIds, 10));
    }

    // ============================ Yaratish ============================

    @Test
    void createsHonestQuizWithOneAttemptAndPoolSize() {
        pool(34);
        AssignmentService.AssignmentView view = service.create(teacher(), CLASS_ID,
                request(Kind.QUIZ_ERA, "era:temuriylar", true, true));
        assertTrue(view.revealAfterDue());
        assertTrue(view.perPupilVariant());
        assertEquals(1, view.attempts());
        assertEquals(34, view.variantPool());
    }

    @Test
    void honestFlagsRejectedForNonQuizKinds() {
        when(films.findById(12L)).thenReturn(Optional.of(mock(Film.class)));
        ResponseStatusException e = assertThrows(ResponseStatusException.class, () -> service.create(teacher(),
                CLASS_ID, request(Kind.FILM, "film:12", true, null)));
        assertEquals(HttpStatus.BAD_REQUEST, e.getStatusCode());
        assertEquals("Halol nazorat faqat davr va ajdod testlari uchun", e.getReason());
    }

    @Test
    void variantNeedsBigEnoughPool() {
        pool(14);
        ResponseStatusException e = assertThrows(ResponseStatusException.class, () -> service.create(teacher(),
                CLASS_ID, request(Kind.QUIZ_ERA, "era:temuriylar", null, true)));
        assertEquals(HttpStatus.BAD_REQUEST, e.getStatusCode());
        assertTrue(e.getReason().contains("14 ta"));

        pool(15);
        AssignmentService.AssignmentView ok = service.create(teacher(), CLASS_ID,
                request(Kind.QUIZ_ERA, "era:temuriylar", false, true));
        assertFalse(ok.revealAfterDue());
        assertTrue(ok.perPupilVariant());
        assertEquals(5, ok.attempts());
    }

    @Test
    void poolInfoForWizard() {
        pool(34);
        AssignmentService.PoolInfo info = service.poolInfo("era:temuriylar");
        assertEquals(34, info.pool());
        assertEquals(10, info.size());
        assertEquals(15, info.min());
        assertThrows(ResponseStatusException.class, () -> service.poolInfo("film:3"));
    }

    // ============================ Sahifa ============================

    @Test
    void sheetStatesFollowDeadlineAndSubmission() {
        pool(20);
        honest(true, true, now.plusDays(1));
        sent(anna, false);
        AssignmentService.Sheet open = service.sheet(pupilAuth(7), 1L);
        assertEquals("OPEN", open.state());
        assertEquals(10, open.questions().size());
        assertEquals(open.questions().stream().map(QuizService.QuestionDto::id).toList(),
                service.sheet(pupilAuth(7), 1L).questions().stream().map(QuizService.QuestionDto::id).toList());
        assertNotEquals(open.questions().stream().map(QuizService.QuestionDto::id).toList(),
                service.sheet(pupilAuth(8), 1L).questions().stream().map(QuizService.QuestionDto::id).toList());

        sent(anna, true);
        AssignmentService.Sheet submitted = service.sheet(pupilAuth(7), 1L);
        assertEquals("SUBMITTED", submitted.state());
        assertTrue(submitted.questions().isEmpty());

        honest(true, true, now.minusHours(1));
        assertEquals("REVEALED", service.sheet(pupilAuth(7), 1L).state());
        sent(anna, false);
        assertEquals("LOCKED", service.sheet(pupilAuth(7), 1L).state());
    }

    /**
     * Yopiq nazorat varag'ida bank id lari yo'q (ochiq /api/quiz/check orqali javobni bilib bo'lmasin):
     * tokenlar faqat serverda ticket id lariga qaytadi; eskirgan varaq — 409.
     */
    @Test
    void sealedSheetHidesBankIdsAndTokensMapBackToTicket() {
        pool(20);
        honest(true, true, now.plusDays(1));
        sent(anna, false);
        List<QuizService.QuestionDto> qs = service.sheet(pupilAuth(7), 1L).questions();
        AssignmentService.SubmitTicket ticket = service.ticket(pupilAuth(7), 1L, 10);
        assertTrue(qs.stream().map(QuizService.QuestionDto::id).noneMatch(ticket.questionIds()::contains));
        // Matn bo'yicha: i-token — ticket dagi i-savol
        for (int i = 0; i < qs.size(); i++) {
            assertEquals("Savol " + ticket.questionIds().get(i), qs.get(i).questionUz());
        }

        List<QuizService.AnswerItem> sent = qs.stream()
                .map(q -> new QuizService.AnswerItem(q.id(), 1, false)).toList();
        assertEquals(ticket.questionIds(), AssignmentService.fromTokens(1L, ticket.questionIds(), sent).stream()
                .map(QuizService.AnswerItem::questionId).toList());

        // Pul o'zgargan (boshqa ro'yxat) yoki bank id si yuborilgan — 409, javoblar boshqa savolga bog'lanmaydi
        List<Long> changed = new java.util.ArrayList<>(ticket.questionIds());
        changed.set(0, 999L);
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                () -> AssignmentService.fromTokens(1L, changed, sent)).getStatusCode());
        List<QuizService.AnswerItem> raw = ticket.questionIds().stream()
                .map(id -> new QuizService.AnswerItem(id, 1, false)).toList();
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                () -> AssignmentService.fromTokens(1L, ticket.questionIds(), raw)).getStatusCode());
    }

    /** Faqat «har kimga o'z varianti» (javoblar darhol) — varaqda odatdagi id lar. */
    @Test
    void variantOnlySheetKeepsBankIds() {
        pool(20);
        honest(false, true, now.plusDays(1));
        List<Long> ids = service.sheet(pupilAuth(7), 1L).questions().stream().map(QuizService.QuestionDto::id).toList();
        assertEquals(service.ticket(pupilAuth(7), 1L, 10).questionIds(), ids);
    }

    @Test
    void variantOffGivesSameSetToWholeClass() {
        pool(20);
        honest(true, false, now.plusDays(1));
        assertEquals(service.sheet(pupilAuth(7), 1L).questions().stream().map(QuizService.QuestionDto::id).toList(),
                service.sheet(pupilAuth(8), 1L).questions().stream().map(QuizService.QuestionDto::id).toList());
    }

    // ============================ Yuborish ============================

    @Test
    void ticketGuardsOneAttemptAndDeadline() {
        pool(20);
        honest(true, true, now.plusDays(1));
        sent(anna, false);
        ResponseStatusException partial = assertThrows(ResponseStatusException.class,
                () -> service.ticket(pupilAuth(7), 1L, 1));
        assertEquals(HttpStatus.BAD_REQUEST, partial.getStatusCode());

        AssignmentService.SubmitTicket ok = service.ticket(pupilAuth(7), 1L, 10);
        assertTrue(ok.sealed());
        assertEquals(10, ok.questionIds().size());

        sent(anna, true);
        assertEquals(HttpStatus.CONFLICT,
                assertThrows(ResponseStatusException.class, () -> service.ticket(pupilAuth(7), 1L, 10)).getStatusCode());

        honest(true, true, now.minusMinutes(1));
        sent(anna, false);
        ResponseStatusException late = assertThrows(ResponseStatusException.class,
                () -> service.ticket(pupilAuth(7), 1L, 10));
        assertEquals(HttpStatus.CONFLICT, late.getStatusCode());
        assertEquals("Muddat tugadi — nazorat yopildi", late.getReason());
    }

    @Test
    void variantOnlyAllowsRetries() {
        pool(20);
        honest(false, true, now.plusDays(1));
        sent(anna, true);
        AssignmentService.SubmitTicket t = service.ticket(pupilAuth(7), 1L, 10);
        assertFalse(t.sealed());
        assertEquals(10, t.questionIds().size());
    }

    @Test
    void maskedHidesScoreReviewsAndShield() {
        QuizService.SubmitResult raw = new QuizService.SubmitResult(10, 10, 0, 300, 4, false,
                List.of(new QuizService.AnswerReview(1L, 0, 0, true, null, null)),
                List.of(), false, null, 10, 0, false, 2, 0, true);
        QuizService.SubmitResult m = AssignmentService.masked(raw);
        assertEquals(0, m.score());
        assertEquals(10, m.total());
        assertTrue(m.reviews().isEmpty());
        assertTrue(m.newlyUnlocked().isEmpty());
        assertFalse(m.shieldGranted());
        assertEquals(300, m.totalXp());
    }

    // ============================ Ro'yxat ============================

    @Test
    void mineHidesResultUntilDeadline() {
        honest(true, true, now.plusDays(1));
        ClassroomAssignment a = assignments.findById(1L).orElseThrow();
        when(assignments.findByClassroomIdAndClosedAtIsNull(CLASS_ID)).thenReturn(List.of(a));
        when(quizResults.findByProfileIdAndScopeAndCreatedAtAfter(7L, SCOPE, created))
                .thenReturn(List.of(result(7, 9, 10, now.minusHours(2))));

        AssignmentService.MyAssignment mine = service.mine(pupilAuth(7)).get(0);
        assertEquals(Status.DONE, mine.status());
        assertNull(mine.bestScorePct());
        assertTrue(mine.answersHidden());
        assertFalse(mine.reviewReady());
        assertTrue(mine.revealAfterDue());
        assertEquals("/vazifalar/savollar/1", mine.href());
        verify(completions, never()).insertIfAbsent(anyLong(), anyLong(), any(), any(), anyBoolean(), anyInt());
    }

    @Test
    void mineAfterDeadlineRecordsFullBonusAndOpensReview() {
        honest(true, true, now.minusHours(1));
        ClassroomAssignment a = assignments.findById(1L).orElseThrow();
        when(assignments.findByClassroomIdAndClosedAtIsNull(CLASS_ID)).thenReturn(List.of(a));
        OffsetDateTime at = now.minusHours(5);
        when(quizResults.findByProfileIdAndScopeAndCreatedAtAfter(7L, SCOPE, created))
                .thenReturn(List.of(result(7, 9, 10, at)));
        when(completions.insertIfAbsent(1L, 7L, at, 90, false, 20)).thenReturn(1);

        AssignmentService.MyAssignment mine = service.mine(pupilAuth(7)).get(0);
        assertEquals(Status.DONE_THRESHOLD, mine.status());
        assertEquals(90, mine.bestScorePct());
        assertFalse(mine.answersHidden());
        assertTrue(mine.reviewReady());
        verify(completions).insertIfAbsent(1L, 7L, at, 90, false, 20);
        verify(quizResults, never()).findByProfileIdAndScopeStartingWithAndCreatedAtAfter(anyLong(), any(), any());
    }

    @Test
    void ordinaryQuizStillUsesTopicPrefix() {
        ClassroomAssignment a = honest(false, false, now.plusDays(1));
        when(assignments.findByClassroomIdAndClosedAtIsNull(CLASS_ID)).thenReturn(List.of(a));
        AssignmentService.MyAssignment mine = service.mine(pupilAuth(7)).get(0);
        assertEquals("/testlar?era=temuriylar", mine.href());
        assertFalse(mine.revealAfterDue());
        verify(quizResults).findByProfileIdAndScopeStartingWithAndCreatedAtAfter(7L, "era:temuriylar:", created);

        service.grid(teacher(), 1L);
        verify(quizResults).findByProfileIdInAndScopeStartingWithAndCreatedAtAfter(List.of(7L, 8L), "era:temuriylar:", created);
    }

    // ============================ O'qituvchi hisobi ============================

    @Test
    void teacherGridAndQuestionGridUseExactAssignmentScope() {
        honest(true, true, now.plusDays(1));
        when(quizResults.findByProfileIdInAndScopeAndCreatedAtAfter(List.of(7L, 8L), SCOPE, created))
                .thenReturn(List.of(result(7, 9, 10, now.minusHours(2))));
        AssignmentService.AssignmentGrid grid = service.grid(teacher(), 1L);
        // O'qituvchi hammasini darrov ko'radi
        assertEquals(90, grid.rows().get(0).bestScorePct());
        verify(quizResults, never()).findByProfileIdInAndScopeStartingWithAndCreatedAtAfter(any(), any(), any());

        QuizAnswer x = new QuizAnswer(500L, 7L, 101L, SCOPE, "ASSIGNMENT", 0, true, false);
        ReflectionTestUtils.setField(x, "answeredAt", now.minusHours(2));
        when(answers.findByProfileIdInAndScopeAndAnsweredAtAfter(List.of(7L, 8L), SCOPE, created)).thenReturn(List.of(x));
        AssignmentService.QuestionGrid qg = service.questionGrid(teacher(), 1L);
        assertEquals(List.of(101L), qg.questions().stream().map(AssignmentService.GridQuestion::id).toList());
        assertEquals("OK", qg.cells().get(7L).get(101L));
    }

    @Test
    void pendingSkipsPupilsWhoSubmittedSealedQuiz() {
        ClassroomAssignment a = honest(true, true, now.plusHours(20));
        when(assignments.findByClosedAtIsNullAndDueAtGreaterThanEqualAndDueAtLessThan(any(), any())).thenReturn(List.of(a));
        when(quizResults.findByProfileIdInAndScopeAndCreatedAtAfter(List.of(7L, 8L), SCOPE, created))
                .thenReturn(List.of(result(7, 3, 10, now.minusHours(2))));
        List<AssignmentService.Pending> pending = service.pendingDueBetween(now, now.plusDays(1));
        assertEquals(List.of(8L), pending.get(0).profileIds());
    }

    // ============================ Muddat va tahlil ============================

    @Test
    void extendRefusedAfterReveal() {
        ClassroomAssignment a = honest(true, true, now.minusHours(1));
        a.setRevealedAt(now.minusMinutes(30));
        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> service.extend(teacher(), 1L, now.plusDays(2)));
        assertEquals(HttpStatus.BAD_REQUEST, e.getStatusCode());
    }

    /** Muddat o'tdi, RevealScheduler hali ishlamadi (revealedAt null) — tahlil ochiq, uzaytirish yo'q. */
    @Test
    void extendRefusedAfterDeadlineBeforeScheduler() {
        ClassroomAssignment a = honest(true, true, now.minusMinutes(3));
        assertNull(a.getRevealedAt());
        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> service.extend(teacher(), 1L, now.plusDays(2)));
        assertEquals(HttpStatus.BAD_REQUEST, e.getStatusCode());
    }

    @Test
    void revealForWaitsForDeadlineAndNeedsResult() {
        honest(true, true, now.plusDays(1));
        assertEquals(HttpStatus.CONFLICT,
                assertThrows(ResponseStatusException.class, () -> service.revealFor(pupilAuth(7), 1L)).getStatusCode());

        honest(true, true, now.minusHours(1));
        assertEquals(HttpStatus.NOT_FOUND,
                assertThrows(ResponseStatusException.class, () -> service.revealFor(pupilAuth(7), 1L)).getStatusCode());

        QuizResult r = result(7, 1, 2, now.minusHours(3));
        when(quizResults.findByProfileIdAndScopeAndCreatedAtAfter(eq(7L), eq(SCOPE), any())).thenReturn(List.of(r));
        QuizAnswer second = new QuizAnswer(r.getId(), 7L, 102L, SCOPE, "ASSIGNMENT", 2, false, false);
        QuizAnswer first = new QuizAnswer(r.getId(), 7L, 101L, SCOPE, "ASSIGNMENT", 0, true, false);
        ReflectionTestUtils.setField(first, "id", 1L);
        ReflectionTestUtils.setField(second, "id", 2L);
        when(answers.findByResultId(r.getId())).thenReturn(List.of(second, first));
        AssignmentService.Reveal reveal = service.revealFor(pupilAuth(7), 1L);
        assertEquals(List.of(101L, 102L), reveal.questions().stream().map(QuizQuestion::getId).toList());
        assertEquals(1, reveal.result().getScore());
    }

    @Test
    void claimRevealsMarksAssignmentAndGroupsAnswers() {
        ClassroomAssignment a = honest(true, true, now.minusMinutes(5));
        when(assignments.findByRevealAfterDueTrueAndRevealedAtIsNullAndDueAtLessThanEqual(now)).thenReturn(List.of(a));
        QuizAnswer x = new QuizAnswer(500L, 7L, 101L, SCOPE, "ASSIGNMENT", 1, false, false);
        when(answers.findByProfileIdInAndScopeAndAnsweredAtAfter(List.of(7L, 8L), SCOPE, created)).thenReturn(List.of(x));
        List<AssignmentService.Revealed> out = service.claimReveals(now);
        assertEquals(now, a.getRevealedAt());
        assertEquals(1, out.size());
        assertEquals(List.of(7L), List.copyOf(out.get(0).answersByProfile().keySet()));
    }
}
