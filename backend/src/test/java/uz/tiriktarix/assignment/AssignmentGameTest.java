package uz.tiriktarix.assignment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.function.Predicate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.assignment.AssignmentService.Progress;
import uz.tiriktarix.assignment.AssignmentService.Status;
import uz.tiriktarix.assignment.ClassroomAssignment.Kind;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.chat.ConversationRepository;
import uz.tiriktarix.classroom.ClassroomService;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmWatchRepository;
import uz.tiriktarix.game.GameRound.GameKind;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.quiz.QuizAnswerRepository;
import uz.tiriktarix.quiz.QuizQuestionRepository;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;

/** O'yin-topshiriq (B90): ballar yig'indisi, scope tekshiruvi, havola va jadval. */
class AssignmentGameTest {

    private static final long CLASS_ID = 5L;
    private static final String SCOPE = "game:juftlash:temuriylar";

    private final ClassroomAssignmentRepository assignments = mock(ClassroomAssignmentRepository.class);
    private final AssignmentTargetRepository targets = mock(AssignmentTargetRepository.class);
    private final AssignmentCompletionRepository completions = mock(AssignmentCompletionRepository.class);
    private final ClassroomService classroomService = mock(ClassroomService.class);
    private final LearnerProfileRepository profiles = mock(LearnerProfileRepository.class);
    private final QuizResultRepository quizResults = mock(QuizResultRepository.class);
    private final EraRepository eras = mock(EraRepository.class);
    private final QuizAnswerRepository quizAnswers = mock(QuizAnswerRepository.class);
    private final QuizQuestionRepository bank = mock(QuizQuestionRepository.class);

    private final AssignmentService service = new AssignmentService(assignments, targets, completions,
            mock(CardSessionRepository.class), classroomService, profiles, quizResults,
            mock(FilmWatchRepository.class), mock(ConversationRepository.class), mock(HeroRepository.class),
            eras, mock(FilmRepository.class), null, mock(AssignmentQuestionRepository.class), quizAnswers, bank);

    private final OffsetDateTime now = OffsetDateTime.now();
    private final OffsetDateTime created = now.minusDays(2);
    private LearnerProfile anna;
    private LearnerProfile bobur;
    private final List<ClassroomAssignment> saved = new ArrayList<>();

    private static AuthPrincipal teacher() {
        return new AuthPrincipal(100L, "client-100", "TEACHER");
    }

    private static LearnerProfile pupil(long id) {
        LearnerProfile p = new LearnerProfile("client-" + id);
        ReflectionTestUtils.setField(p, "id", id);
        p.setClassroomId(CLASS_ID);
        return p;
    }

    private QuizResult round(long profile, int score, OffsetDateTime at) {
        QuizResult r = new QuizResult(profile, SCOPE, score, 6, 0);
        ReflectionTestUtils.setField(r, "createdAt", at);
        return r;
    }

    private ClassroomAssignment game(String scope, Integer goal) {
        ClassroomAssignment a = new ClassroomAssignment(CLASS_ID, 100L, Kind.GAME, scope,
                "O'yin", "Игра", now.plusDays(3), null, null, 20, goal);
        ReflectionTestUtils.setField(a, "id", 42L);
        ReflectionTestUtils.setField(a, "createdAt", created);
        return a;
    }

    @BeforeEach
    void setUp() {
        anna = pupil(7);
        bobur = pupil(8);
        when(profiles.findByClassroomIdOrderByXpDesc(CLASS_ID)).thenReturn(List.of(anna, bobur));
        when(eras.findByCode("temuriylar")).thenReturn(Optional.of(new Era()));
        when(classroomService.labelFor(SCOPE, false)).thenReturn("O'yin · Juftlash · Temuriylar davri");
        when(classroomService.labelFor(SCOPE, true)).thenReturn("Игра · Пары · Эпоха Тимуридов");
        when(assignments.save(any())).thenAnswer(inv -> {
            ClassroomAssignment a = inv.getArgument(0);
            ReflectionTestUtils.setField(a, "id", 42L);
            saved.add(a);
            return a;
        });
    }

    // ============================ Sof yordamchilar ============================

    @Test
    void roundPointsAndDefaultGoal() {
        assertEquals(6, AssignmentService.roundPoints(GameKind.JUFTLASH));
        assertEquals(5, AssignmentService.roundPoints(GameKind.TARTIBLA));
        assertEquals(8, AssignmentService.roundPoints(GameKind.QAYSI_DAVR));
        assertEquals(10, AssignmentService.roundPoints(GameKind.TEZKOR));
        assertEquals(5, AssignmentService.roundPoints(GameKind.XARITADA));
        assertEquals(5, AssignmentService.roundPoints(GameKind.QACHON));
        assertEquals(30, AssignmentService.goalOf(game("game:tezkor:all", null)));
        assertEquals(20, AssignmentService.goalOf(game(SCOPE, 20)));
        assertEquals(Optional.of(GameKind.QAYSI_DAVR), AssignmentService.gameKindOf("game:qaysi-davr:all"));
        assertTrue(AssignmentService.gameKindOf("era:temuriylar").isEmpty());
    }

    @Test
    void validGameScopeRules() {
        Predicate<String> known = "temuriylar"::equals;
        assertTrue(AssignmentService.validGameScope("game:juftlash:temuriylar", known));
        assertFalse(AssignmentService.validGameScope("game:juftlash:all", known));
        assertFalse(AssignmentService.validGameScope("game:qaysi-davr:temuriylar", known));
        assertFalse(AssignmentService.validGameScope("game:nope:x", known));
        assertFalse(AssignmentService.validGameScope("game:xaritada:missing", known));
        assertFalse(AssignmentService.validGameScope("era:temuriylar", known));
        assertFalse(AssignmentService.validGameScope("game:juftlash", known));
        assertFalse(AssignmentService.validGameScope(null, known));
        assertTrue(AssignmentService.validGameScope("game:tezkor:all", known));
        assertTrue(AssignmentService.validGameScope("game:tezkor:temuriylar", known));
        assertTrue(AssignmentService.validGameScope("game:qaysi-davr:all", known));
        assertTrue(AssignmentService.validGameScope("game:qachon:temuriylar", known));
    }

    @Test
    void hrefForGame() {
        assertEquals("/oyinlar?kind=juftlash&era=temuriylar&topshiriq=42",
                AssignmentService.hrefFor(42L, Kind.GAME, SCOPE));
        assertEquals("/oyinlar?kind=qaysi-davr&era=all&topshiriq=9",
                AssignmentService.hrefFor(9L, Kind.GAME, "game:qaysi-davr:all"));
        assertEquals("/oyinlar", AssignmentService.hrefFor(9L, Kind.GAME, "game:bad"));
    }

    // ============================ Yaratish ============================

    private AssignmentService.CreateRequest request(String scope, Integer minScore, Integer goal) {
        return new AssignmentService.CreateRequest(Kind.GAME, scope, null, now.plusDays(7), minScore, 3,
                null, null, goal);
    }

    @Test
    void createsGameWithGoalAndIgnoresMinScore() {
        AssignmentService.AssignmentView v = service.create(teacher(), CLASS_ID, request(SCOPE, 80, 20));

        assertEquals(Kind.GAME, v.kind());
        assertEquals(20, v.goalPoints());
        assertNull(v.minScore());
        assertNull(v.attempts());
        assertEquals("O'yin · Juftlash · Temuriylar davri", v.titleUz());
        assertEquals("Игра · Пары · Эпоха Тимуридов", v.titleRu());
        assertEquals(20, saved.get(0).getGoalPoints());
        assertNull(saved.get(0).getMinScore());
        assertTrue(saved.get(0).getGuestCode() != null);
    }

    @Test
    void defaultGoalIsThreeRounds() {
        AssignmentService.AssignmentView v = service.create(teacher(), CLASS_ID, request(SCOPE, null, null));
        assertEquals(18, v.goalPoints());
        assertEquals(18, saved.get(0).getGoalPoints());
    }

    @Test
    void goalOutOfRangeIsRejected() {
        for (int bad : new int[] {0, 201}) {
            ResponseStatusException e = assertThrows(ResponseStatusException.class,
                    () -> service.create(teacher(), CLASS_ID, request(SCOPE, null, bad)));
            assertEquals(400, e.getStatusCode().value());
            assertTrue(e.getReason().contains("Maqsad 1–200"));
        }
        verify(assignments, never()).save(any());
    }

    @Test
    void wrongGameScopeIsRejected() {
        for (String scope : List.of("game:nope:temuriylar", "game:juftlash:all", "game:qaysi-davr:temuriylar",
                "game:xaritada:unknown-era")) {
            ResponseStatusException e = assertThrows(ResponseStatusException.class,
                    () -> service.create(teacher(), CLASS_ID, request(scope, null, 20)));
            assertEquals("Mavzu topilmadi", e.getReason());
        }
        assertEquals(30, service.create(teacher(), CLASS_ID, request("game:tezkor:all", null, null)).goalPoints());
        assertEquals(24, service.create(teacher(), CLASS_ID, request("game:qaysi-davr:all", null, null)).goalPoints());
    }

    // ============================ Hisob ============================

    @Test
    void fromGameSumsPointsUntilGoal() {
        ClassroomAssignment a = game(SCOPE, 20);
        OffsetDateTime t1 = created.plusHours(1);
        OffsetDateTime t4 = created.plusHours(4);
        List<QuizResult> four = new ArrayList<>(List.of(round(7, 6, t1), round(7, 4, created.plusHours(2)),
                round(7, 5, created.plusHours(3)), round(7, 6, t4)));

        Progress done = AssignmentService.fromGame(a, four);
        assertEquals(Status.DONE_THRESHOLD, done.status());
        assertEquals(21, done.points());
        assertEquals(t4, done.at());
        assertEquals(4, done.attempts());
        assertEquals(100, done.bestPct());

        // tartib aralash — baribir vaqt bo'yicha
        Collections.reverse(four);
        assertEquals(t4, AssignmentService.fromGame(a, four).at());

        Progress partial = AssignmentService.fromGame(a, List.of(round(7, 6, t1),
                round(7, 4, created.plusHours(2)), round(7, 5, created.plusHours(3))));
        assertEquals(Status.DONE, partial.status());
        assertEquals(75, partial.bestPct());
        assertEquals(15, partial.points());

        assertSame(Progress.NONE, AssignmentService.fromGame(a, List.of()));

        Progress zero = AssignmentService.fromGame(a, List.of(round(7, 0, t1)));
        assertEquals(Status.DONE, zero.status());
        assertEquals(0, zero.points());
    }

    @Test
    void gridLoadsWholeClassInOneQueryWithPoints() {
        ClassroomAssignment a = game(SCOPE, 20);
        when(assignments.findById(42L)).thenReturn(Optional.of(a));
        when(quizResults.findByProfileIdInAndScopeAndCreatedAtAfter(List.of(7L, 8L), SCOPE, created))
                .thenReturn(List.of(round(7, 6, created.plusHours(1)), round(7, 6, created.plusHours(2))));

        AssignmentService.AssignmentGrid g = service.grid(teacher(), 42L);

        verify(quizResults, times(1)).findByProfileIdInAndScopeAndCreatedAtAfter(List.of(7L, 8L), SCOPE, created);
        assertEquals(20, g.assignment().goalPoints());
        AssignmentService.GridRow annaRow = g.rows().get(0);
        assertEquals(12, annaRow.points());
        assertEquals(2, annaRow.attempts());
        assertEquals(60, annaRow.bestScorePct());
        assertEquals(Status.DONE, annaRow.status());
        AssignmentService.GridRow boburRow = g.rows().get(1);
        assertEquals(Status.NOT_STARTED, boburRow.status());
        assertEquals(1, g.assignment().done());
    }

    @Test
    void questionGridForGameIsEmpty() {
        when(assignments.findById(42L)).thenReturn(Optional.of(game(SCOPE, 20)));
        AssignmentService.QuestionGrid g = service.questionGrid(teacher(), 42L);
        assertTrue(g.questions().isEmpty());
        verifyNoInteractions(quizAnswers);
    }

    // ============================ O'quvchi ro'yxati ============================

    @Test
    void mineGivesBonusOnceWhenGoalReached() {
        ClassroomAssignment a = game(SCOPE, 20);
        when(profiles.findByClientId("client-7")).thenReturn(Optional.of(anna));
        when(assignments.findByClassroomIdAndClosedAtIsNull(CLASS_ID)).thenReturn(List.of(a));
        OffsetDateTime t4 = created.plusHours(4);
        when(quizResults.findByProfileIdAndScopeAndCreatedAtAfter(7L, SCOPE, created)).thenReturn(List.of(
                round(7, 6, created.plusHours(1)), round(7, 4, created.plusHours(2)),
                round(7, 5, created.plusHours(3)), round(7, 6, t4)));
        when(completions.insertIfAbsent(eq(42L), eq(7L), any(), any(), anyBoolean(), anyInt())).thenReturn(1);

        AssignmentService.MyAssignment m = service.mine(new AuthPrincipal(1L, "client-7", "PUPIL")).get(0);

        verify(completions).insertIfAbsent(42L, 7L, t4, 100, false, 20);
        assertEquals(20, anna.getXp());
        assertEquals(Status.DONE_THRESHOLD, m.status());
        assertEquals(21, m.points());
        assertEquals(20, m.goalPoints());
        assertEquals("/oyinlar?kind=juftlash&era=temuriylar&topshiriq=42", m.href());
    }

    @Test
    void mineWithStoredCompletionRecomputesPointsWithoutBonus() {
        ClassroomAssignment a = game(SCOPE, 20);
        when(profiles.findByClientId("client-7")).thenReturn(Optional.of(anna));
        when(assignments.findByClassroomIdAndClosedAtIsNull(CLASS_ID)).thenReturn(List.of(a));
        when(completions.findByProfileId(7L)).thenReturn(List.of(
                new AssignmentCompletion(42L, 7L, created.plusHours(4), 100, false, 20)));
        when(quizResults.findByProfileIdAndScopeAndCreatedAtAfter(7L, SCOPE, created)).thenReturn(List.of(
                round(7, 20, created.plusHours(1)), round(7, 7, created.plusHours(5))));

        AssignmentService.MyAssignment m = service.mine(new AuthPrincipal(1L, "client-7", "PUPIL")).get(0);

        assertEquals(27, m.points());
        assertEquals(Status.DONE_THRESHOLD, m.status());
        verify(completions, never()).insertIfAbsent(any(), any(), any(), any(), anyBoolean(), anyInt());
        assertEquals(0, anna.getXp());
    }

    @Test
    void mineInProgressReturnsPointsAndNoCompletion() {
        ClassroomAssignment a = game(SCOPE, 20);
        when(profiles.findByClientId("client-7")).thenReturn(Optional.of(anna));
        when(assignments.findByClassroomIdAndClosedAtIsNull(CLASS_ID)).thenReturn(List.of(a));
        when(quizResults.findByProfileIdAndScopeAndCreatedAtAfter(7L, SCOPE, created))
                .thenReturn(List.of(round(7, 12, created.plusHours(1))));

        AssignmentService.MyAssignment m = service.mine(new AuthPrincipal(1L, "client-7", "PUPIL")).get(0);

        assertEquals(Status.DONE, m.status());
        assertEquals(12, m.points());
        assertEquals(60, m.bestScorePct());
        verify(completions, never()).insertIfAbsent(any(), any(), any(), any(), anyBoolean(), anyInt());
        verify(quizResults, never()).findByProfileIdAndScopeStartingWithAndCreatedAtAfter(any(), anyString(), any());
    }
}
