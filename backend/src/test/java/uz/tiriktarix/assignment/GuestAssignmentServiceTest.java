package uz.tiriktarix.assignment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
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
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;
import uz.tiriktarix.quiz.QuizService;

/**
 * Kirishsiz havola (B77): kod alifbosi va yagonaligi, havolani ochish, mehmon natijasi
 * (bitta brauzer — bitta qator, eng yaxshisi), kirgan o'quvchi mehmon qatori yozmasligi,
 * o'qituvchi bog'lashi (404/409), ro'yxatdan o'tganda claim va ism tekshiruvi.
 */
class GuestAssignmentServiceTest {

    private static final long CLASS_ID = 5L;
    private static final long ASSIGNMENT_ID = 1L;
    private static final String CLIENT = "11111111-2222-3333-4444-555555555555";
    private static final String CLIENT_2 = "99999999-2222-3333-4444-555555555555";

    private final ClassroomAssignmentRepository assignments = mock(ClassroomAssignmentRepository.class);
    private final AssignmentGuestResultRepository guests = mock(AssignmentGuestResultRepository.class);
    private final AssignmentService assignmentService = mock(AssignmentService.class);
    private final QuizService quizService = mock(QuizService.class);
    private final ClassroomRepository classrooms = mock(ClassroomRepository.class);
    private final LearnerProfileRepository profiles = mock(LearnerProfileRepository.class);
    private final AssignmentCompletionRepository completions = mock(AssignmentCompletionRepository.class);
    private final GuestAssignmentService service = new GuestAssignmentService(assignments, guests,
            assignmentService, quizService, classrooms, profiles);

    private final OffsetDateTime due = OffsetDateTime.now().plusDays(3);
    private ClassroomAssignment assignment;
    private final List<QuizService.AnswerItem> answers = List.of(new QuizService.AnswerItem(10L, 0, null));

    @BeforeEach
    void setUp() {
        assignment = new ClassroomAssignment(CLASS_ID, 100L, Kind.QUIZ_ERA, "era:temuriylar", "Temuriylar", null,
                due, 80, null, 20);
        ReflectionTestUtils.setField(assignment, "id", ASSIGNMENT_ID);
        assignment.setGuestCode("K7P3");
        when(assignments.findByGuestCode("K7P3")).thenReturn(Optional.of(assignment));
        when(classrooms.findById(CLASS_ID)).thenReturn(Optional.of(new Classroom("K7M3PX", "7-A", 100L, null)));
        when(guests.save(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    private static QuizService.SubmitResult result(int score, int total, int xp) {
        QuizService.SubmitResult r = mock(QuizService.SubmitResult.class);
        when(r.score()).thenReturn(score);
        when(r.total()).thenReturn(total);
        when(r.xpEarned()).thenReturn(xp);
        return r;
    }

    private static GuestAssignmentService.SubmitRequest request(String name, String client,
                                                               List<QuizService.AnswerItem> answers) {
        return new GuestAssignmentService.SubmitRequest(name, client, answers);
    }

    private static LearnerProfile profile(String clientId, long id, Long classroomId) {
        LearnerProfile p = new LearnerProfile(clientId);
        ReflectionTestUtils.setField(p, "id", id);
        p.setClassroomId(classroomId);
        return p;
    }

    private static ResponseStatusException status(Runnable r) {
        return assertThrows(ResponseStatusException.class, r::run);
    }

    // ============================ Kod ============================

    @Test
    void randomCodeIsFourCharsFromSafeAlphabet() {
        SecureRandom random = new SecureRandom();
        Set<Character> seen = new HashSet<>();
        for (int i = 0; i < 2_000; i++) {
            String code = GuestAssignmentService.randomCode(random);
            assertEquals(4, code.length());
            for (char c : code.toCharArray()) {
                assertTrue(ClassroomService.CODE_ALPHABET.indexOf(c) >= 0, "alifbodan tashqari: " + c);
                seen.add(c);
            }
        }
        for (char bad : "0O1IL".toCharArray()) {
            assertFalse(seen.contains(bad), "adashtiradigan belgi chiqdi: " + bad);
        }
    }

    @Test
    void freshGuestCodeRetriesOnCollisionAndIsUnique() {
        AssignmentService real = realAssignmentService();
        List<String> asked = new ArrayList<>();
        when(assignments.existsByGuestCode(anyString())).thenAnswer(inv -> {
            asked.add(inv.getArgument(0));
            return asked.size() < 3; // dastlabki ikki kod band
        });
        String code = real.freshGuestCode();
        assertEquals(3, asked.size());
        assertEquals(asked.get(2), code);
        assertEquals(4, code.length());
    }

    @Test
    void freshGuestCodeGivesUpAfterManyCollisions() {
        AssignmentService real = realAssignmentService();
        when(assignments.existsByGuestCode(anyString())).thenReturn(true);
        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, status(real::freshGuestCode).getStatusCode());
    }

    // ============================ Ochish ============================

    @Test
    void openNormalizesCodeAndReturnsQuestions() {
        List<QuizService.QuestionDto> questions = List.of(
                new QuizService.QuestionDto(10L, "Savol", List.of("A", "B"), null, null));
        when(quizService.questionsFor("era:temuriylar")).thenReturn(questions);

        GuestAssignmentService.GuestAssignmentView view = service.open("k7p3 ", null);

        assertEquals("K7P3", view.code());
        assertEquals(ASSIGNMENT_ID, view.assignmentId());
        assertEquals("", view.classroomName(), "kirmagan mehmonga sinf nomi ko'rsatilmaydi");
        assertEquals("EASY", view.difficulty());
        assertFalse(view.member());
        assertEquals(questions, view.questions());
    }

    @Test
    void openUnknownCodeIs404() {
        when(assignments.findByGuestCode("ZZZZ")).thenReturn(Optional.empty());
        ResponseStatusException e = status(() -> service.open("zzzz", null));
        assertEquals(HttpStatus.NOT_FOUND, e.getStatusCode());
        assertEquals("Bunday havola topilmadi", e.getReason());
        // juda qisqa/uzun kod bazaga ham bormaydi
        assertEquals(HttpStatus.NOT_FOUND, status(() -> service.open("K7", null)).getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND, status(() -> service.open(null, null)).getStatusCode());
    }

    @Test
    void openClosedAssignmentIs410() {
        assignment.setClosedAt(OffsetDateTime.now());
        assertEquals(HttpStatus.GONE, status(() -> service.open("K7P3", null)).getStatusCode());
    }

    @Test
    void openUnsolvableKindIs400() {
        ClassroomAssignment talk = new ClassroomAssignment(CLASS_ID, 100L, Kind.HERO_TALK, "hero:amir-temur", "Suhbat",
                null, due, null, null, 20);
        talk.setGuestCode("H3RN");
        when(assignments.findByGuestCode("H3RN")).thenReturn(Optional.of(talk));
        assertEquals(HttpStatus.BAD_REQUEST, status(() -> service.open("H3RN", null)).getStatusCode());
    }

    /** O'yin-topshiriq (B90) havola orqali yechilmaydi — ochish ham, topshirish ham 400. */
    @Test
    void gameAssignmentIsNotGuestSolvable() {
        ClassroomAssignment game = new ClassroomAssignment(CLASS_ID, 100L, Kind.GAME, "game:juftlash:temuriylar",
                "O'yin", null, due, null, null, 20, 20);
        game.setGuestCode("G4ME");
        when(assignments.findByGuestCode("G4ME")).thenReturn(Optional.of(game));

        ResponseStatusException opened = status(() -> service.open("G4ME", null));
        assertEquals(HttpStatus.BAD_REQUEST, opened.getStatusCode());
        assertEquals("Bu topshiriq havola orqali yechilmaydi", opened.getReason());

        ResponseStatusException sent = status(() -> service.submit("G4ME", request("Sanjar", CLIENT, answers), null));
        assertEquals(HttpStatus.BAD_REQUEST, sent.getStatusCode());
        assertEquals("Bu topshiriq havola orqali yechilmaydi", sent.getReason());
        verifyNoInteractions(quizService);
    }

    /** Halol nazorat (B91) havola orqali yechilmaydi: mehmonda variant uchun profil yo'q. */
    @Test
    void honestAssignmentIsNotGuestSolvable() {
        for (boolean reveal : new boolean[] {true, false}) {
            ClassroomAssignment quiz = new ClassroomAssignment(CLASS_ID, 100L, Kind.QUIZ_ERA, "era:temuriylar",
                    "Nazorat", null, due, 80, 1, 20);
            quiz.setRevealAfterDue(reveal);
            quiz.setPerPupilVariant(!reveal);
            quiz.setGuestCode("H4NS");
            when(assignments.findByGuestCode("H4NS")).thenReturn(Optional.of(quiz));

            ResponseStatusException opened = status(() -> service.open("H4NS", null));
            assertEquals(HttpStatus.BAD_REQUEST, opened.getStatusCode());
            assertEquals("Bu topshiriq havola orqali yechilmaydi", opened.getReason());

            ResponseStatusException sent = status(() -> service.submit("H4NS", request("Sanjar", CLIENT, answers), null));
            assertEquals(HttpStatus.BAD_REQUEST, sent.getStatusCode());
            assertEquals("Bu topshiriq havola orqali yechilmaydi", sent.getReason());
        }
        verifyNoInteractions(quizService);
    }

    @Test
    void openMarksClassMemberAsMember() {
        when(quizService.questionsFor(anyString())).thenReturn(
                List.of(new QuizService.QuestionDto(10L, "S", List.of("A", "B"), null, null)));
        when(profiles.findByClientId("pupil-client")).thenReturn(Optional.of(profile("pupil-client", 7L, CLASS_ID)));
        AuthPrincipal pupil = new AuthPrincipal(70L, "pupil-client", "USER");

        assertTrue(service.open("K7P3", pupil).member());
        // boshqa sinfdagi bola — mehmon sifatida
        when(profiles.findByClientId("other")).thenReturn(Optional.of(profile("other", 8L, 99L)));
        assertFalse(service.open("K7P3", new AuthPrincipal(71L, "other", "USER")).member());
    }

    // ============================ Topshirish ============================

    @Test
    void guestSubmitCreatesRowAndScoresViaQuizService() {
        QuizService.SubmitResult scored = result(7, 10, 15);
        when(quizService.submit(eq(CLIENT), eq("era:temuriylar"), eq(QuizService.Difficulty.EASY), any()))
                .thenReturn(scored);

        GuestAssignmentService.GuestSubmitResult out = service.submit("K7P3", request("  Sanjar  ", CLIENT, answers), null);

        assertTrue(out.guest());
        assertEquals(scored, out.result());
        ArgumentCaptor<AssignmentGuestResult> row = ArgumentCaptor.forClass(AssignmentGuestResult.class);
        verify(guests).save(row.capture());
        assertEquals("Sanjar", row.getValue().getDisplayName());
        assertEquals(CLIENT, row.getValue().getAnonymousClientId());
        assertEquals(7, row.getValue().getScore());
        assertEquals(10, row.getValue().getTotal());
        assertEquals(15, row.getValue().getXpEarned());
        assertNull(row.getValue().getAttachedProfileId());
        verify(assignmentService, never()).recordResult(any(), any(), anyInt(), anyInt(), any());
    }

    @Test
    void secondSubmitFromSameBrowserKeepsBestScoreInOneRow() {
        AssignmentGuestResult existing = new AssignmentGuestResult(ASSIGNMENT_ID, "Sanjar", CLIENT, 7, 10, 15);
        when(guests.findByAssignmentIdAndAnonymousClientId(ASSIGNMENT_ID, CLIENT)).thenReturn(Optional.of(existing));

        // yomonroq urinish — natija o'zgarmaydi, XP qo'shiladi
        QuizService.SubmitResult worse = result(5, 10, 0);
        QuizService.SubmitResult better = result(9, 10, 5);
        when(quizService.submit(eq(CLIENT), anyString(), any(), any())).thenReturn(worse);
        service.submit("K7P3", request("Sanjar", CLIENT, answers), null);
        assertEquals(7, existing.getScore());

        // yaxshiroq urinish — yangilanadi
        when(quizService.submit(eq(CLIENT), anyString(), any(), any())).thenReturn(better);
        service.submit("K7P3", request("Sanjar B", CLIENT, answers), null);
        assertEquals(9, existing.getScore());
        assertEquals(20, existing.getXpEarned());
        assertEquals("Sanjar B", existing.getDisplayName());
        verify(guests, never()).countByAssignmentId(anyLong());
    }

    @Test
    void classMemberSubmitIsRegularResultWithoutGuestRow() {
        LearnerProfile pupil = profile("pupil-client", 7L, CLASS_ID);
        when(profiles.findByClientId("pupil-client")).thenReturn(Optional.of(pupil));
        QuizService.SubmitResult scored = result(8, 10, 25);
        when(quizService.submit(eq("pupil-client"), eq("era:temuriylar"), any(), any())).thenReturn(scored);

        GuestAssignmentService.GuestSubmitResult out = service.submit("K7P3",
                request(null, null, answers), new AuthPrincipal(70L, "pupil-client", "USER"));

        assertFalse(out.guest());
        assertEquals(scored, out.result());
        verify(guests, never()).save(any());
        verify(quizService, never()).submit(eq(CLIENT), anyString(), any(), any());
    }

    @Test
    void badNamesAreRejectedBeforeScoring() {
        for (String bad : new String[]{"S", "", "   ", null, "sanjar@mail", "12345", "<b>x</b>", "a".repeat(41)}) {
            ResponseStatusException e = status(() -> service.submit("K7P3", request(bad, CLIENT, answers), null));
            assertEquals(HttpStatus.BAD_REQUEST, e.getStatusCode(), "ism: " + bad);
            assertEquals("Ism 2–40 ta harf bo'lsin", e.getReason());
        }
        verify(quizService, never()).submit(anyString(), anyString(), any(), any());
        verify(guests, never()).save(any());
    }

    @Test
    void goodNamesAreAccepted() {
        QuizService.SubmitResult one = result(1, 1, 0);
        when(quizService.submit(anyString(), anyString(), any(), any())).thenReturn(one);
        for (String ok : new String[]{"Ed", "Sanjar", "O'tkir", "G‘ulom", "Anna-Mariya", "Али", "Sardor 7"}) {
            service.submit("K7P3", request(ok, CLIENT, answers), null);
        }
        assertEquals("Ed", GuestAssignmentService.validName("Ed"));
    }

    @Test
    void badClientIdIs400() {
        assertEquals(HttpStatus.BAD_REQUEST, status(() -> service.submit("K7P3", request("Sanjar", "short", answers), null))
                .getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, status(() -> service.submit("K7P3", request("Sanjar", null, answers), null))
                .getStatusCode());
    }

    @Test
    void emptyAnswersAre400() {
        assertEquals(HttpStatus.BAD_REQUEST,
                status(() -> service.submit("K7P3", request("Sanjar", CLIENT, List.of()), null)).getStatusCode());
    }

    @Test
    void accountLinkedClientIdNeedsItsOwner() {
        LearnerProfile linked = profile(CLIENT, 9L, null);
        linked.attachTo(500L);
        when(profiles.findByClientId(CLIENT)).thenReturn(Optional.of(linked));

        ResponseStatusException e = status(() -> service.submit("K7P3", request("Sanjar", CLIENT, answers), null));
        assertEquals(HttpStatus.UNAUTHORIZED, e.getStatusCode());
        verify(quizService, never()).submit(anyString(), anyString(), any(), any());

        // egasi o'zi kirgan (lekin sinfda emas) — mehmon qatori, darrov hisobiga bog'langan
        QuizService.SubmitResult six = result(6, 10, 0);
        when(quizService.submit(eq(CLIENT), anyString(), any(), any())).thenReturn(six);
        service.submit("K7P3", request("Sanjar", CLIENT, answers), new AuthPrincipal(500L, CLIENT, "USER"));
        ArgumentCaptor<AssignmentGuestResult> row = ArgumentCaptor.forClass(AssignmentGuestResult.class);
        verify(guests).save(row.capture());
        assertEquals(9L, row.getValue().getAttachedProfileId());
    }

    @Test
    void tooManyGuestRowsAre429() {
        when(guests.countByAssignmentId(ASSIGNMENT_ID)).thenReturn((long) GuestAssignmentService.MAX_GUESTS);
        ResponseStatusException e = status(() -> service.submit("K7P3", request("Sanjar", CLIENT, answers), null));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, e.getStatusCode());
        verify(quizService, never()).submit(anyString(), anyString(), any(), any());
    }

    // ============================ O'qituvchi ============================

    private AssignmentGuestResult guestRow(long id, long assignmentId) {
        AssignmentGuestResult g = new AssignmentGuestResult(assignmentId, "Sanjar", CLIENT, 8, 10, 15);
        ReflectionTestUtils.setField(g, "id", id);
        return g;
    }

    private static final AuthPrincipal TEACHER = new AuthPrincipal(100L, "t-client", "TEACHER");

    @Test
    void attachPutsGuestOnPupilOfTheSameClassAndRecordsResult() {
        AssignmentGuestResult g = guestRow(3L, ASSIGNMENT_ID);
        LearnerProfile pupil = profile("pupil-client", 7L, CLASS_ID);
        when(assignmentService.ownedAssignment(TEACHER, ASSIGNMENT_ID)).thenReturn(assignment);
        when(guests.findById(3L)).thenReturn(Optional.of(g));
        when(profiles.findById(7L)).thenReturn(Optional.of(pupil));
        when(guests.attachIfFree(3L, 7L)).thenReturn(1);
        when(assignmentService.recordResult(eq(pupil), eq(assignment), eq(8), eq(10), any())).thenReturn(true);

        GuestAssignmentService.AttachResult out = service.attach(TEACHER, ASSIGNMENT_ID, 3L, 7L);

        assertEquals(7L, out.attachedProfileId());
        assertTrue(out.counted());
    }

    @Test
    void attachToPupilOfAnotherClassIs404() {
        when(assignmentService.ownedAssignment(TEACHER, ASSIGNMENT_ID)).thenReturn(assignment);
        when(guests.findById(3L)).thenReturn(Optional.of(guestRow(3L, ASSIGNMENT_ID)));
        when(profiles.findById(8L)).thenReturn(Optional.of(profile("stranger", 8L, 99L)));
        when(profiles.findById(9L)).thenReturn(Optional.empty());

        assertEquals(HttpStatus.NOT_FOUND, status(() -> service.attach(TEACHER, ASSIGNMENT_ID, 3L, 8L)).getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND, status(() -> service.attach(TEACHER, ASSIGNMENT_ID, 3L, 9L)).getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND, status(() -> service.attach(TEACHER, ASSIGNMENT_ID, 3L, null)).getStatusCode());
        verify(guests, never()).attachIfFree(anyLong(), anyLong());
    }

    @Test
    void attachGuestOfAnotherAssignmentIs404() {
        when(assignmentService.ownedAssignment(TEACHER, ASSIGNMENT_ID)).thenReturn(assignment);
        when(guests.findById(3L)).thenReturn(Optional.of(guestRow(3L, 77L)));
        assertEquals(HttpStatus.NOT_FOUND, status(() -> service.attach(TEACHER, ASSIGNMENT_ID, 3L, 7L)).getStatusCode());
    }

    @Test
    void attachForeignAssignmentIs404() {
        when(assignmentService.ownedAssignment(TEACHER, ASSIGNMENT_ID))
                .thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND, "Sinf topilmadi"));
        assertEquals(HttpStatus.NOT_FOUND, status(() -> service.attach(TEACHER, ASSIGNMENT_ID, 3L, 7L)).getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND, status(() -> service.list(TEACHER, ASSIGNMENT_ID)).getStatusCode());
    }

    @Test
    void attachTwiceIs409() {
        AssignmentGuestResult g = guestRow(3L, ASSIGNMENT_ID);
        g.setAttachedProfileId(7L);
        when(assignmentService.ownedAssignment(TEACHER, ASSIGNMENT_ID)).thenReturn(assignment);
        when(guests.findById(3L)).thenReturn(Optional.of(g));
        when(profiles.findById(7L)).thenReturn(Optional.of(profile("pupil-client", 7L, CLASS_ID)));

        assertEquals(HttpStatus.CONFLICT, status(() -> service.attach(TEACHER, ASSIGNMENT_ID, 3L, 7L)).getStatusCode());
        verify(assignmentService, never()).recordResult(any(), any(), anyInt(), anyInt(), any());
    }

    @Test
    void attachLosingTheRaceIs409() {
        when(assignmentService.ownedAssignment(TEACHER, ASSIGNMENT_ID)).thenReturn(assignment);
        when(guests.findById(3L)).thenReturn(Optional.of(guestRow(3L, ASSIGNMENT_ID)));
        when(profiles.findById(7L)).thenReturn(Optional.of(profile("pupil-client", 7L, CLASS_ID)));
        when(guests.attachIfFree(3L, 7L)).thenReturn(0);
        assertEquals(HttpStatus.CONFLICT, status(() -> service.attach(TEACHER, ASSIGNMENT_ID, 3L, 7L)).getStatusCode());
    }

    @Test
    void listHidesRealNameOfAccountOutsideTheClass() {
        AssignmentGuestResult attached = guestRow(3L, ASSIGNMENT_ID);
        attached.setAttachedProfileId(7L);
        LearnerProfile stranger = profile("other-client", 7L, CLASS_ID + 1);
        stranger.fillPersonalDetails("Sanjar", "Karimov", null, null, null, null);
        when(assignmentService.ownedAssignment(TEACHER, ASSIGNMENT_ID)).thenReturn(assignment);
        when(guests.findByAssignmentIdOrderByCreatedAtDesc(ASSIGNMENT_ID)).thenReturn(List.of(attached));
        when(profiles.findAllById(List.of(7L))).thenReturn(List.of(stranger));

        String name = service.list(TEACHER, ASSIGNMENT_ID).get(0).attachedName();

        assertFalse(name != null && name.contains("Karimov"), "boshqa sinf bolasining haqiqiy ismi ko'rinmasin");
    }

    @Test
    void removeDeletesOnlyRowOfThatAssignment() {
        AssignmentGuestResult row = guestRow(3L, ASSIGNMENT_ID);
        when(assignmentService.ownedAssignment(TEACHER, ASSIGNMENT_ID)).thenReturn(assignment);
        when(guests.findById(3L)).thenReturn(Optional.of(row));
        when(guests.findById(4L)).thenReturn(Optional.of(guestRow(4L, ASSIGNMENT_ID + 1)));

        service.remove(TEACHER, ASSIGNMENT_ID, 3L);
        verify(guests).delete(row);
        assertEquals(HttpStatus.NOT_FOUND, status(() -> service.remove(TEACHER, ASSIGNMENT_ID, 4L)).getStatusCode());
    }

    @Test
    void listShowsAttachedPupilName() {
        AssignmentGuestResult attached = guestRow(3L, ASSIGNMENT_ID);
        attached.setAttachedProfileId(7L);
        AssignmentGuestResult free = guestRow(4L, ASSIGNMENT_ID);
        LearnerProfile pupil = profile("pupil-client", 7L, CLASS_ID);
        pupil.fillPersonalDetails("Sanjar", "Karimov", null, null, null, null);
        when(assignmentService.ownedAssignment(TEACHER, ASSIGNMENT_ID)).thenReturn(assignment);
        when(guests.findByAssignmentIdOrderByCreatedAtDesc(ASSIGNMENT_ID)).thenReturn(List.of(attached, free));
        when(profiles.findAllById(List.of(7L))).thenReturn(List.of(pupil));

        List<GuestAssignmentService.GuestRow> rows = service.list(TEACHER, ASSIGNMENT_ID);

        assertEquals(2, rows.size());
        assertEquals("Sanjar Karimov", rows.get(0).attachedName());
        assertNull(rows.get(1).attachedProfileId());
        assertNull(rows.get(1).attachedName());
    }

    /** Hech kim bog'lanmagan (odatiy birinchi holat): bo'sh Map.of() da get(null) yiqitmasin. */
    @Test
    void listWorksWhenNoRowIsAttached() {
        AssignmentGuestResult free = guestRow(4L, ASSIGNMENT_ID);
        when(assignmentService.ownedAssignment(TEACHER, ASSIGNMENT_ID)).thenReturn(assignment);
        when(guests.findByAssignmentIdOrderByCreatedAtDesc(ASSIGNMENT_ID)).thenReturn(List.of(free));

        List<GuestAssignmentService.GuestRow> rows = service.list(TEACHER, ASSIGNMENT_ID);

        assertEquals(1, rows.size());
        assertNull(rows.get(0).attachedProfileId());
        assertNull(rows.get(0).attachedName());
    }

    // ============================ Ro'yxatdan o'tish ============================

    @Test
    void claimAttachesOnlyUnattachedRowsOfSameBrowser() {
        AssignmentGuestResult a = guestRow(3L, 1L);
        AssignmentGuestResult b = guestRow(4L, 2L);
        when(guests.findByAnonymousClientIdAndAttachedProfileIdIsNull(CLIENT)).thenReturn(List.of(a, b));
        LearnerProfile adopted = profile(CLIENT, 9L, null);

        assertEquals(2, service.claim(CLIENT, adopted));
        assertEquals(9L, a.getAttachedProfileId());
        assertEquals(9L, b.getAttachedProfileId());
        // bog'langan qatorlar repozitoriy so'rovida yo'q — shuning uchun qayta bog'lanmaydi
        verify(guests, never()).findByAnonymousClientIdAndAttachedProfileIdIsNull(CLIENT_2);
    }

    @Test
    void claimIgnoresProfileOpenedWithAnotherClientId() {
        // anonim profil band edi — ro'yxatdan o'tish yangi clientId bilan profil ochdi
        LearnerProfile fresh = profile("fresh-uuid", 9L, null);
        assertEquals(0, service.claim(CLIENT, fresh));
        assertEquals(0, service.claim(null, fresh));
        assertEquals(0, service.claim(CLIENT, null));
        verify(guests, never()).findByAnonymousClientIdAndAttachedProfileIdIsNull(anyString());
    }

    // ============================ Yordamchilar ============================

    private AssignmentService realAssignmentService() {
        ClassroomRepository classroomRepo = mock(ClassroomRepository.class);
        LearnerProfileRepository profileRepo = mock(LearnerProfileRepository.class);
        QuizResultRepository quizResults = mock(QuizResultRepository.class);
        ClassroomService classroomService = new ClassroomService(classroomRepo, profileRepo, quizResults,
                mock(ConversationRepository.class), mock(HeroRepository.class), mock(EraRepository.class),
                mock(FilmRepository.class), mock(FilmWatchRepository.class), mock(AchievementService.class),
                mock(AvatarService.class));
        return new AssignmentService(assignments, mock(AssignmentTargetRepository.class),
                completions, mock(CardSessionRepository.class), classroomService, profileRepo, quizResults,
                mock(FilmWatchRepository.class), mock(ConversationRepository.class), mock(HeroRepository.class),
                mock(EraRepository.class), mock(FilmRepository.class));
    }

    // ============================ recordResult (haqiqiy AssignmentService) ============================

    @Test
    void recordResultWritesCompletionOnlyWhenThresholdIsMet() {
        AssignmentService real = realAssignmentService();
        ReflectionTestUtils.setField(assignment, "createdAt", OffsetDateTime.now().minusDays(1));
        LearnerProfile pupil = profile("pupil-client", 7L, CLASS_ID);
        OffsetDateTime at = OffsetDateTime.now().minusHours(1);
        when(completions.insertIfAbsent(eq(ASSIGNMENT_ID), eq(7L), eq(at), eq(80), eq(false), eq(0))).thenReturn(1);

        // 8/10 = 80 % >= minScore 80 — yoziladi, bonus XP yo'q
        assertTrue(real.recordResult(pupil, assignment, 8, 10, at));
        // 7/10 = 70 % < 80 — jadvalga tushmaydi
        assertFalse(real.recordResult(pupil, assignment, 7, 10, at));
        assertFalse(real.recordResult(pupil, assignment, 0, 0, at));
        verify(completions).insertIfAbsent(anyLong(), anyLong(), any(), anyInt(), any(Boolean.class), eq(0));
    }

    @Test
    void recordResultSkipsPupilWhoAlreadyDidItThemselves() {
        ReflectionTestUtils.setField(assignment, "createdAt", OffsetDateTime.now().minusDays(1));
        LearnerProfile pupil = profile("pupil-client", 7L, CLASS_ID);
        QuizResult own = mock(QuizResult.class);
        when(own.getScore()).thenReturn(10);
        when(own.getTotal()).thenReturn(10);
        when(own.getCreatedAt()).thenReturn(OffsetDateTime.now().minusHours(2));
        QuizResultRepository quizResults = mock(QuizResultRepository.class);
        // bolaning o'z natijasi (faktlar) bor: mehmon natijasi uni bosib ketmasin, bonus ham saqlansin
        ClassroomService classroomService = mock(ClassroomService.class);
        AssignmentService withFacts = new AssignmentService(assignments, mock(AssignmentTargetRepository.class),
                completions, mock(CardSessionRepository.class), classroomService, profiles, quizResults,
                mock(FilmWatchRepository.class), mock(ConversationRepository.class), mock(HeroRepository.class),
                mock(EraRepository.class), mock(FilmRepository.class));
        when(quizResults.findByProfileIdAndScopeStartingWithAndCreatedAtAfter(eq(7L), eq("era:temuriylar:"), any()))
                .thenReturn(List.of(own));

        assertFalse(withFacts.recordResult(pupil, assignment, 9, 10, OffsetDateTime.now()));
        verify(completions, never()).insertIfAbsent(anyLong(), anyLong(), any(), anyInt(), any(Boolean.class), anyInt());
    }
}
