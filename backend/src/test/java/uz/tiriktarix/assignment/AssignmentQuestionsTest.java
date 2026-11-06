package uz.tiriktarix.assignment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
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
import uz.tiriktarix.era.EraRepository;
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
import uz.tiriktarix.quiz.QuizResultRepository;

/** «Shu savollardan topshiriq» (B57): yaratish, bajarilishni hisoblash va ustun × o'quvchi jadvali. */
class AssignmentQuestionsTest {

    private static final long CLASS_ID = 5L;

    private final ClassroomRepository classrooms = mock(ClassroomRepository.class);
    private final LearnerProfileRepository profiles = mock(LearnerProfileRepository.class);
    private final ClassroomAssignmentRepository assignments = mock(ClassroomAssignmentRepository.class);
    private final AssignmentQuestionRepository assignmentQuestions = mock(AssignmentQuestionRepository.class);
    private final QuizAnswerRepository answers = mock(QuizAnswerRepository.class);
    private final QuizQuestionRepository bank = mock(QuizQuestionRepository.class);
    private final QuizResultRepository quizResults = mock(QuizResultRepository.class);

    private final ClassroomService classroomService = new ClassroomService(classrooms, profiles, quizResults,
            mock(ConversationRepository.class), mock(HeroRepository.class), mock(EraRepository.class),
            mock(FilmRepository.class), mock(FilmWatchRepository.class), mock(AchievementService.class),
            mock(AvatarService.class));
    private final AssignmentService service = new AssignmentService(assignments,
            mock(AssignmentTargetRepository.class), mock(AssignmentCompletionRepository.class),
            mock(CardSessionRepository.class), classroomService, profiles, quizResults,
            mock(FilmWatchRepository.class), mock(ConversationRepository.class), mock(HeroRepository.class),
            mock(EraRepository.class), mock(FilmRepository.class), null, assignmentQuestions, answers, bank);

    private final OffsetDateTime now = OffsetDateTime.now();
    private final OffsetDateTime created = now.minusDays(2);
    private LearnerProfile anna;
    private LearnerProfile bobur;

    private static AuthPrincipal teacher(long userId) {
        return new AuthPrincipal(userId, "client-" + userId, "TEACHER");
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

    private static QuizAnswer answer(long profile, long question, boolean correct, OffsetDateTime at) {
        QuizAnswer a = new QuizAnswer(null, profile, question, "era:temuriylar:easy", "QUIZ", correct ? 0 : 1, correct, false);
        ReflectionTestUtils.setField(a, "answeredAt", at);
        return a;
    }

    @BeforeEach
    void setUp() {
        anna = pupil(7, "Anna");
        bobur = pupil(8, "Bobur");
        when(classrooms.findById(CLASS_ID)).thenReturn(Optional.of(new Classroom("K7M3PX", "7-A", 100L, null)));
        when(profiles.findByClassroomIdOrderByXpDesc(CLASS_ID)).thenReturn(List.of(anna, bobur));
        when(assignments.save(any())).thenAnswer(inv -> {
            ClassroomAssignment a = inv.getArgument(0);
            ReflectionTestUtils.setField(a, "id", 1L);
            return a;
        });
    }

    private ClassroomAssignment questionsAssignment(Integer minScore) {
        ClassroomAssignment a = new ClassroomAssignment(CLASS_ID, 100L, Kind.QUESTIONS, "questions",
                "Xatolar ustida ish", null, now.plusDays(3), minScore, null, 20);
        ReflectionTestUtils.setField(a, "id", 1L);
        ReflectionTestUtils.setField(a, "createdAt", created);
        when(assignments.findById(1L)).thenReturn(Optional.of(a));
        when(assignmentQuestions.findByAssignmentIdOrderByPositionAsc(1L)).thenReturn(List.of(
                new AssignmentQuestion(1L, 10L, 0), new AssignmentQuestion(1L, 11L, 1)));
        return a;
    }

    // ============================ Yaratish ============================

    @Test
    void createsFromQuestionIdsWithDefaultTitleInBothLanguages() {
        when(bank.findAllById(any())).thenReturn(List.of(question(10), question(11)));

        AssignmentService.AssignmentView v = service.create(teacher(100L), CLASS_ID,
                new AssignmentService.CreateRequest(null, null, null, now.plusDays(7), null, null, null,
                        List.of(10L, 11L, 10L)));

        assertEquals(Kind.QUESTIONS, v.kind());
        assertEquals("Xatolar ustida ish", v.titleUz());
        assertEquals("Работа над ошибками", v.titleRu());
        verify(assignmentQuestions).save(org.mockito.ArgumentMatchers.argThat(
                (AssignmentQuestion q) -> q.getQuestionId() == 10L && q.getPosition() == 0));
        verify(assignmentQuestions).save(org.mockito.ArgumentMatchers.argThat(
                (AssignmentQuestion q) -> q.getQuestionId() == 11L && q.getPosition() == 1));
    }

    @Test
    void rejectsEmptyTooManyAndUnknownQuestions() {
        when(bank.findAllById(any())).thenReturn(List.of(question(10)));
        OffsetDateTime due = now.plusDays(7);

        assertEquals(400, assertThrows(ResponseStatusException.class, () -> service.create(teacher(100L), CLASS_ID,
                new AssignmentService.CreateRequest(Kind.QUESTIONS, null, null, due, null, null, null, List.of())))
                .getStatusCode().value());

        List<Long> many = new ArrayList<>();
        for (long i = 1; i <= 21; i++) many.add(i);
        assertEquals(400, assertThrows(ResponseStatusException.class, () -> service.create(teacher(100L), CLASS_ID,
                new AssignmentService.CreateRequest(null, null, null, due, null, null, null, many)))
                .getStatusCode().value());

        // 10 bor, 99 yo'q
        assertEquals(400, assertThrows(ResponseStatusException.class, () -> service.create(teacher(100L), CLASS_ID,
                new AssignmentService.CreateRequest(null, null, null, due, null, null, null, List.of(10L, 99L))))
                .getStatusCode().value());
        verify(assignments, never()).save(any());
    }

    @Test
    void foreignTeacherCannotCreateFromQuestions() {
        assertEquals(404, assertThrows(ResponseStatusException.class, () -> service.create(teacher(200L), CLASS_ID,
                new AssignmentService.CreateRequest(null, null, null, now.plusDays(7), null, null, null, List.of(10L))))
                .getStatusCode().value());
    }

    // ============================ Hisob ============================

    @Test
    void completedWhenEveryQuestionIsLastAnsweredCorrectly() {
        ClassroomAssignment a = questionsAssignment(null);
        List<QuizAnswer> list = List.of(
                answer(7, 10, false, now.minusHours(5)), answer(7, 10, true, now.minusHours(4)),
                answer(7, 11, true, now.minusHours(3)));

        AssignmentService.Progress p = AssignmentService.fromAnswers(a, List.of(10L, 11L), list);

        assertEquals(Status.DONE_THRESHOLD, p.status());
        assertEquals(100, p.bestPct());
        assertEquals(now.minusHours(3), p.at());
        assertEquals(3, p.attempts());
    }

    @Test
    void laterWrongAnswerUndoesAnEarlierCorrectOne() {
        ClassroomAssignment a = questionsAssignment(null);
        List<QuizAnswer> list = List.of(
                answer(7, 10, true, now.minusHours(5)), answer(7, 10, false, now.minusHours(4)),
                answer(7, 11, true, now.minusHours(3)));

        AssignmentService.Progress p = AssignmentService.fromAnswers(a, List.of(10L, 11L), list);

        assertEquals(Status.DONE, p.status());
        assertEquals(50, p.bestPct());
    }

    @Test
    void thresholdFromMinScoreAndNoAnswersMeansNotStarted() {
        ClassroomAssignment a = questionsAssignment(50);
        AssignmentService.Progress half = AssignmentService.fromAnswers(a, List.of(10L, 11L),
                List.of(answer(7, 10, true, now.minusHours(2))));
        assertEquals(Status.DONE_THRESHOLD, half.status());

        assertEquals(Status.NOT_STARTED, AssignmentService.fromAnswers(a, List.of(10L, 11L), List.of()).status());
        // ro'yxatdan tashqari savolga javob hisobga olinmaydi
        assertEquals(Status.NOT_STARTED, AssignmentService.fromAnswers(a, List.of(10L, 11L),
                List.of(answer(7, 99, true, now))).status());
    }

    @Test
    void gridRowsUseAnswersAfterAssignmentCreation() {
        questionsAssignment(null);
        when(answers.findByProfileIdInAndQuestionIdInAndAnsweredAtAfter(anyCollection(), anyCollection(), any()))
                .thenReturn(List.of(answer(7, 10, true, now.minusHours(2)), answer(7, 11, true, now.minusHours(1))));

        AssignmentService.AssignmentGrid grid = service.grid(teacher(100L), 1L);

        assertEquals(Status.DONE_THRESHOLD, grid.rows().stream().filter(r -> r.profileId() == 7L).findFirst().orElseThrow().status());
        assertEquals(Status.NOT_STARTED, grid.rows().stream().filter(r -> r.profileId() == 8L).findFirst().orElseThrow().status());
        verify(answers).findByProfileIdInAndQuestionIdInAndAnsweredAtAfter(anyCollection(), anyCollection(),
                org.mockito.ArgumentMatchers.eq(created));
    }

    // ============================ Savollar jadvali ============================

    @Test
    void questionGridHasOkWrongAndEmptyCells() {
        questionsAssignment(null);
        when(bank.findAllById(any())).thenReturn(List.of(question(10), question(11)));
        when(answers.findByProfileIdInAndQuestionIdInAndAnsweredAtAfter(anyCollection(), anyCollection(), any()))
                .thenReturn(List.of(
                        answer(7, 10, false, now.minusHours(5)), answer(7, 10, true, now.minusHours(4)),
                        answer(8, 10, false, now.minusHours(3))));

        AssignmentService.QuestionGrid grid = service.questionGrid(teacher(100L), 1L);

        assertEquals(List.of(10L, 11L), grid.questions().stream().map(AssignmentService.GridQuestion::id).toList());
        assertEquals(List.of("Anna", "Bobur"), grid.pupils().stream().map(AssignmentService.GridPupil::name).toList());
        assertEquals("OK", grid.cells().get(7L).get(10L), "eng oxirgi javob to'g'ri");
        assertNull(grid.cells().get(7L).get(11L), "javob yo'q — bo'sh katak");
        assertEquals("WRONG", grid.cells().get(8L).get(10L));
        // savol matni ruscha yo'q bo'lsa o'zbekcha
        assertEquals("Savol 10", grid.questions().get(0).questionRu());
    }

    @Test
    void quizAssignmentGridColumnsComeFromAnswers() {
        ClassroomAssignment a = new ClassroomAssignment(CLASS_ID, 100L, Kind.QUIZ_ERA, "era:temuriylar",
                "Davr", null, now.plusDays(3), 80, null, 20);
        ReflectionTestUtils.setField(a, "id", 1L);
        ReflectionTestUtils.setField(a, "createdAt", created);
        when(assignments.findById(1L)).thenReturn(Optional.of(a));
        when(bank.findAllById(any())).thenReturn(List.of(question(20), question(21)));
        when(answers.findByProfileIdInAndScopeStartingWithAndAnsweredAtAfter(anyCollection(),
                org.mockito.ArgumentMatchers.eq("era:temuriylar:"), any())).thenReturn(List.of(
                answer(7, 21, true, now.minusHours(5)), answer(7, 20, false, now.minusHours(4)),
                answer(8, 20, true, now.minusHours(3))));

        AssignmentService.QuestionGrid grid = service.questionGrid(teacher(100L), 1L);

        // birinchi javob tartibida: 21 (5 soat oldin), so'ng 20
        assertEquals(List.of(21L, 20L), grid.questions().stream().map(AssignmentService.GridQuestion::id).toList());
        assertEquals("WRONG", grid.cells().get(7L).get(20L));
        assertEquals("OK", grid.cells().get(8L).get(20L));
    }

    @Test
    void buildCellsKeepsOnlyListedQuestionsAndLatestAnswer() {
        Map<Long, Map<Long, String>> cells = AssignmentService.buildCells(List.of(
                answer(7, 10, true, now.minusHours(2)), answer(7, 10, false, now.minusHours(1)),
                answer(7, 99, true, now)), Set.of(10L));

        assertEquals("WRONG", cells.get(7L).get(10L));
        assertTrue(!cells.get(7L).containsKey(99L));
    }

    @Test
    void hrefOfQuestionsAssignmentIsTheTestsPage() {
        assertEquals("/vazifalar/savollar/1", AssignmentService.hrefFor(1L, Kind.QUESTIONS, "questions"));
    }
}
