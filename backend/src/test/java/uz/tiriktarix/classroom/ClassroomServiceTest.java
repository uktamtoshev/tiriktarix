package uz.tiriktarix.classroom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.assignment.AssignmentService;
import uz.tiriktarix.assignment.ClassroomAssignment.Kind;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.chat.ConversationRepository;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmWatchRepository;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.profile.AchievementService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;

/**
 * Sinflar qoidalari. Eng muhimi — o'qituvchi begona sinfni ko'rmasligi:
 * bu bolalarning haqiqiy ismi ko'rinadigan yagona joy.
 */
class ClassroomServiceTest {

    private final ClassroomRepository classrooms = mock(ClassroomRepository.class);
    private final LearnerProfileRepository profiles = mock(LearnerProfileRepository.class);
    private final QuizResultRepository quizResults = mock(QuizResultRepository.class);
    private final uz.tiriktarix.notification.NotificationService notifications =
            mock(uz.tiriktarix.notification.NotificationService.class);
    private final ClassroomService service = new ClassroomService(classrooms, profiles,
            quizResults, mock(ConversationRepository.class),
            mock(HeroRepository.class), mock(EraRepository.class), mock(FilmRepository.class),
            mock(FilmWatchRepository.class), mock(AchievementService.class),
            mock(uz.tiriktarix.avatar.AvatarService.class), notifications);

    private static AuthPrincipal teacher(long userId) {
        return new AuthPrincipal(userId, "client-" + userId, "TEACHER");
    }

    private static Classroom classroomOf(long teacherUserId) {
        return new Classroom("K7M3PX", "7-A", teacherUserId, "45-maktab");
    }

    // ============================== Kod ==============================

    /** Kodda adashtiradigan belgilar yo'q: 0/O, 1/I/L. Bola doskadan ko'chiradi. */
    @Test
    void codeAvoidsAmbiguousCharacters() {
        SecureRandom random = new SecureRandom();
        for (int i = 0; i < 200; i++) {
            String code = ClassroomService.randomCode(random);
            assertEquals(ClassroomService.CODE_LENGTH, code.length());
            for (char ch : "0O1IL".toCharArray()) {
                assertFalse(code.indexOf(ch) >= 0, "kodda " + ch + " bo'lmasligi kerak: " + code);
            }
        }
    }

    /** Kichik harf, probel, «0» o'rniga «O» — hammasi to'g'rilanadi. */
    @Test
    void codeIsNormalisedBeforeLookup() {
        assertEquals("K7M3PX", ClassroomService.normalizeCode(" k7m3px "));
        assertEquals("K7M3PX", ClassroomService.normalizeCode("k7m-3px"));
        assertEquals("ABCDEF", ClassroomService.normalizeCode("abcdef"));
        // Alifboda 0 yo'q, bola 0 yozsa — O deb tushuniladi
        assertEquals("OOOOOO", ClassroomService.normalizeCode("000000"));
    }

    // ============================ Egalik ============================

    /** Begona sinf — «yo'q» deb javob beriladi, «bor, lekin sizniki emas» emas. */
    @Test
    void teacherCannotReadAnotherTeachersClass() {
        when(classrooms.findById(5L)).thenReturn(Optional.of(classroomOf(100L)));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.report(teacher(200L), 5L));
        assertEquals(404, ex.getStatusCode().value());
    }

    @Test
    void adminMaySeeAnyClass() {
        when(classrooms.findById(5L)).thenReturn(Optional.of(classroomOf(100L)));
        when(profiles.findByClassroomIdOrderByXpDesc(any())).thenReturn(java.util.List.of());
        AuthPrincipal admin = new AuthPrincipal(1L, "client-1", "ADMIN");

        assertEquals("7-A", service.report(admin, 5L).classroom().nameUz());
    }

    /** B27: ownedClassroom va labelFor boshqa paketdan ham chaqiriladi (AssignmentService). */
    @Test
    void ownedClassroomIsPublicAndKeepsOwnershipRule() {
        when(classrooms.findById(5L)).thenReturn(Optional.of(classroomOf(100L)));

        assertEquals("7-A", service.ownedClassroom(teacher(100L), 5L).getNameUz());
        assertEquals(404, assertThrows(ResponseStatusException.class,
                () -> service.ownedClassroom(teacher(200L), 5L)).getStatusCode().value());
        assertEquals("7-A", service.ownedClassroom(new AuthPrincipal(1L, "client-1", "ADMIN"), 5L).getNameUz());
    }

    @Test
    void labelForBehavesAsBefore() {
        assertEquals("Kunlik topishmoq", service.labelFor("riddle", false));
        assertEquals("Ежедневная загадка", service.labelFor("riddle", true));
        assertEquals("?", service.labelFor(null, false));
        // bazada yo'q ajdod — scope o'zi qaytadi
        assertEquals("hero:yoq", service.labelFor("hero:yoq", false));
        // B86: oltinchi o'yin nomi GameKind dan avtomatik olinadi
        assertTrue(service.labelFor("game:qachon:temuriylar", false).contains("Qachon?"));
        assertTrue(service.labelFor("game:qachon:temuriylar", true).contains("Когда?"));
    }

    /** «Kim bu?» (B47): o'qituvchi hisobotidagi yorliq va mavzulardan chiqarish. */
    @Test
    void kimBuIsLabelledAndExcludedFromTopics() {
        HeroRepository heroes = mock(HeroRepository.class);
        uz.tiriktarix.hero.Hero temur = new uz.tiriktarix.hero.Hero();
        org.springframework.test.util.ReflectionTestUtils.setField(temur, "slug", "amir-temur");
        org.springframework.test.util.ReflectionTestUtils.setField(temur, "nameUz", "Amir Temur");
        org.springframework.test.util.ReflectionTestUtils.setField(temur, "nameRu", "Амир Темур");
        when(heroes.findBySlug("amir-temur")).thenReturn(Optional.of(temur));
        when(heroes.findBySlug("yoq")).thenReturn(Optional.empty());
        ClassroomService labels = new ClassroomService(classrooms, profiles, quizResults,
                mock(ConversationRepository.class), heroes, mock(EraRepository.class), mock(FilmRepository.class),
                mock(FilmWatchRepository.class), mock(AchievementService.class),
                mock(uz.tiriktarix.avatar.AvatarService.class), notifications);

        assertTrue(ClassroomService.isGameOrStarter("kimbu:amir-temur"));
        assertEquals("Kim bu? · Amir Temur", labels.labelFor("kimbu:amir-temur", false));
        assertEquals("Kim bu? · Амир Темур", labels.labelFor("kimbu:amir-temur", true));
        assertEquals("Kim bu?", labels.labelFor("kimbu:yoq", false));
        assertEquals("kimbu:amir-temur", ClassroomService.baseScope("kimbu:amir-temur"));
    }

    // ============================ Qo'shilish ============================

    @Test
    void pupilJoinsByCodeAndCanLeave() {
        Classroom c = classroomOf(100L);
        LearnerProfile pupil = new LearnerProfile("client-7");
        when(classrooms.findByCode("K7M3PX")).thenReturn(Optional.of(c));
        when(profiles.findByClientId("client-7")).thenReturn(Optional.of(pupil));
        AuthPrincipal principal = new AuthPrincipal(7L, "client-7", "USER");

        ClassroomService.MyClass joined = service.join(principal, "k7m3px");
        assertEquals("7-A", joined.nameUz());
        assertEquals(c.getId(), pupil.getClassroomId());

        // B29: o'qituvchi (100) yangi o'quvchi haqida qo'ng'iroqchada xabar oladi
        verify(notifications).notifyTeacher(eq(100L),
                eq(uz.tiriktarix.notification.Notification.TEACHER_NEW_PUPIL), any());

        service.leave(principal);
        assertTrue(pupil.getClassroomId() == null);
    }

    /** O'sha sinfga qayta kirish o'qituvchini bezovta qilmaydi. */
    @Test
    void rejoiningTheSameClassDoesNotNotifyTwice() {
        Classroom c = classroomOf(100L);
        org.springframework.test.util.ReflectionTestUtils.setField(c, "id", 4L);
        LearnerProfile pupil = new LearnerProfile("client-7");
        when(classrooms.findByCode("K7M3PX")).thenReturn(Optional.of(c));
        when(profiles.findByClientId("client-7")).thenReturn(Optional.of(pupil));
        AuthPrincipal principal = new AuthPrincipal(7L, "client-7", "USER");

        service.join(principal, "K7M3PX");
        service.join(principal, "K7M3PX");

        verify(notifications, org.mockito.Mockito.times(1)).notifyTeacher(eq(100L), any(), any());
    }

    /** B52: o'qituvchi o'z sinfining kodini kiritsa — 400, profil o'zgarmaydi. */
    @Test
    void teacherCannotJoinOwnClassAsPupil() {
        when(classrooms.findByCode("K7M3PX")).thenReturn(Optional.of(classroomOf(100L)));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.join(teacher(100L), "K7M3PX"));

        assertEquals(400, ex.getStatusCode().value());
        assertEquals("O'qituvchi o'z sinfiga o'quvchi sifatida qo'shila olmaydi", ex.getReason());
        verify(profiles, never()).save(any());
    }

    /** B52: TEACHER roli bolalar mexanikasidan tashqarida — begona sinfga ham qo'shilmaydi (403). */
    @Test
    void teacherRoleCannotJoinAnyClass() {
        when(classrooms.findByCode("K7M3PX")).thenReturn(Optional.of(classroomOf(100L)));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.join(teacher(200L), "K7M3PX"));

        assertEquals(403, ex.getStatusCode().value());
        verify(profiles, never()).save(any());
    }

    @Test
    void unknownCodeIsRejectedWithoutTouchingProfile() {
        when(classrooms.findByCode(any())).thenReturn(Optional.empty());
        AuthPrincipal principal = new AuthPrincipal(7L, "client-7", "USER");

        assertThrows(ResponseStatusException.class, () -> service.join(principal, "ZZZZZZ"));
        verify(profiles, never()).save(any());
    }

    /** Ko'rinish: kod to'g'rilanadi, sinf nomi, maktab va o'quvchilar soni qaytadi. */
    @Test
    void previewReturnsNameSchoolAndPupilCount() {
        when(classrooms.findByCode("K7M3PX")).thenReturn(Optional.of(classroomOf(100L)));
        when(profiles.countByClassroomId(any())).thenReturn(12L);

        ClassroomService.ClassPreview preview = service.preview(" k7m3px ");

        assertEquals("K7M3PX", preview.code());
        assertEquals("7-A", preview.nameUz());
        assertEquals("45-maktab", preview.schoolUz());
        assertEquals(12L, preview.pupils());
    }

    @Test
    void previewOfUnknownCodeIs404() {
        when(classrooms.findByCode(any())).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.preview("ZZZZZZ"));
        assertEquals(404, ex.getStatusCode().value());
    }

    // ======================= O'quvchi haqida batafsil =======================

    /** Bola boshqa o'qituvchining sinfida — u haqida hech narsa ko'rinmaydi. */
    @Test
    void pupilDetailIsHiddenFromForeignTeacher() {
        LearnerProfile pupil = new LearnerProfile("client-7");
        pupil.setClassroomId(5L);
        when(profiles.findById(9L)).thenReturn(Optional.of(pupil));
        when(classrooms.findById(5L)).thenReturn(Optional.of(classroomOf(100L)));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.pupilDetail(teacher(200L), 9L));
        assertEquals(404, ex.getStatusCode().value());
    }

    /** Sinfsiz bola ham o'qituvchiga ko'rinmaydi — u hech kimning o'quvchisi emas. */
    @Test
    void pupilWithoutClassroomIsHidden() {
        when(profiles.findById(9L)).thenReturn(Optional.of(new LearnerProfile("client-7")));

        assertThrows(ResponseStatusException.class, () -> service.pupilDetail(teacher(100L), 9L));
    }

    // ============================ Hisobot ============================

    /**
     * O'quvchi qatori va sinf mavzulari bir manbadan: 3/5, 1/5 va 5/5 —
     * o'rtacha 60 %, bitta xatosiz test, haftalik XP hammasi (testlar hozir
     * yechilgan). Davr sinovlarida qiyinlik birlashtiriladi: «temuriylar»
     * ikki urinish bilan 40 % — eng zaif mavzu, ro'yxatda birinchi.
     */
    @Test
    void reportAggregatesScoresXpAndWeakTopics() {
        LearnerProfile pupil = new LearnerProfile("client-7");
        pupil.setXp(120);
        when(classrooms.findById(5L)).thenReturn(Optional.of(classroomOf(100L)));
        when(profiles.findByClassroomIdOrderByXpDesc(any())).thenReturn(java.util.List.of(pupil));
        when(quizResults.findByProfileIdOrderByCreatedAtDesc(any())).thenReturn(java.util.List.of(
                new QuizResult(null, "era:temuriylar:easy", 3, 5, 30),
                new QuizResult(null, "era:temuriylar:hard", 1, 5, 10),
                new QuizResult(null, "hero:amir-temur", 5, 5, 50)));

        ClassroomService.ClassReport report = service.report(teacher(100L), 5L);

        ClassroomService.PupilRow row = report.pupils().get(0);
        assertEquals(60, row.avgScorePct());
        assertEquals(1, row.perfectQuizzes());
        assertEquals(90, row.xpWeek());
        assertEquals(90, row.xpMonth());
        assertEquals(3, row.quizzesWeek());

        assertEquals(2, report.topics().size());
        assertEquals("era:temuriylar", report.topics().get(0).scope());
        assertEquals(40, report.topics().get(0).avgScorePct());
        assertEquals(2, report.topics().get(0).attempts());
        assertEquals(100, report.topics().get(1).avgScorePct());

        // Shu hafta: 3 test, 90 XP; qolgan haftalar bo'sh
        assertEquals(4, report.weeks().size());
        assertEquals(3, report.weeks().get(0).quizzes());
        assertEquals(90, report.weeks().get(0).xp());
        assertEquals(0, report.weeks().get(1).quizzes());
    }

    /** Test yechmagan bolada o'rtacha natija yo'q — 0 % emas, «hali yo'q». */
    @Test
    void averageIsAbsentWithoutQuizzes() {
        when(classrooms.findById(5L)).thenReturn(Optional.of(classroomOf(100L)));
        when(profiles.findByClassroomIdOrderByXpDesc(any())).thenReturn(java.util.List.of(new LearnerProfile("c")));

        ClassroomService.ClassReport report = service.report(teacher(100L), 5L);

        assertEquals(null, report.pupils().get(0).avgScorePct());
        assertTrue(report.topics().isEmpty());
    }

    /** Sinfdagi o'rin — jami XP bo'yicha: 300 dan keyin, 50 dan oldin → 2/3. */
    @Test
    void pupilDetailRanksWithinClass() {
        LearnerProfile pupil = new LearnerProfile("client-7");
        pupil.setXp(100);
        pupil.setClassroomId(5L);
        LearnerProfile stronger = new LearnerProfile("client-8");
        stronger.setXp(300);
        LearnerProfile weaker = new LearnerProfile("client-9");
        weaker.setXp(50);
        when(profiles.findById(9L)).thenReturn(Optional.of(pupil));
        when(classrooms.findById(5L)).thenReturn(Optional.of(classroomOf(100L)));
        when(profiles.findByClassroomIdOrderByXpDesc(any())).thenReturn(java.util.List.of(stronger, pupil, weaker));

        ClassroomService.PupilDetail detail = service.pupilDetail(teacher(100L), 9L);

        assertEquals(2, detail.classRank());
        assertEquals(3, detail.classSize());
        assertEquals(0, detail.pupil().xpWeek());
    }

    @Test
    void eraDifficultyIsMergedIntoOneTopic() {
        assertEquals("era:temuriylar", ClassroomService.baseScope("era:temuriylar:hard"));
        assertEquals("era:temuriylar", ClassroomService.baseScope("era:temuriylar"));
        assertEquals("hero:amir-temur", ClassroomService.baseScope("hero:amir-temur"));
        assertEquals("riddle", ClassroomService.baseScope("riddle"));
    }

    /** B71: mikro-dars natijasi davr mavzusiga tushadi, yorlig'i «dars N» (indeks 0 dan, ko'rsatish 1 dan). */
    @Test
    void microLessonRollsUpIntoItsTopicWithLessonNumberLabel() {
        assertEquals("era:temuriylar", ClassroomService.baseScope("lesson:era:temuriylar:3"));
        assertEquals("hero:amir-temur", ClassroomService.baseScope("lesson:hero:amir-temur:0"));
        // bazada davr yo'q — nom o'rniga kod qoladi, qo'shimcha esa saqlanadi
        assertEquals("temuriylar · dars 4", service.labelFor("lesson:era:temuriylar:3", false));
        assertEquals("temuriylar · урок 1", service.labelFor("lesson:era:temuriylar:0", true));
        // noto'g'ri raqam — scope o'zi qaytadi, server yiqilmaydi
        assertEquals("lesson:era:temuriylar:abc", service.labelFor("lesson:era:temuriylar:abc", false));
    }

    // ============================ Umumiy statistika ============================

    /**
     * Ikki sinf, har birida bittadan bola (mock bir xil ro'yxatni qaytaradi):
     * jami 2 o'quvchi, haftalik XP yig'iladi, eng faol ro'yxatida sinf nomi bor,
     * XP olmagan bola haftalik ro'yxatga tushmaydi, «hammasi» ro'yxatiga tushadi.
     */
    @Test
    void overviewAggregatesAcrossClasses() {
        LearnerProfile pupil = new LearnerProfile("client-7");
        pupil.setXp(120);
        when(classrooms.findByTeacherUserIdOrderByCreatedAtAsc(100L)).thenReturn(java.util.List.of(
                new Classroom("AAAAAA", "7-A", 100L, null), new Classroom("BBBBBB", "7-B", 100L, null)));
        when(profiles.findByClassroomIdOrderByXpDesc(any())).thenReturn(java.util.List.of(pupil));
        when(quizResults.findByProfileIdOrderByCreatedAtDesc(any())).thenReturn(java.util.List.of(
                new QuizResult(null, "era:temuriylar:easy", 4, 5, 40)));

        ClassroomService.Overview o = service.overview(teacher(100L));

        assertEquals(2, o.classes());
        assertEquals(2, o.pupils());
        assertEquals(2, o.activeWeek());
        assertEquals(0, o.idleWeek());
        assertEquals(80, o.xpWeek());
        assertEquals(2, o.quizzesWeek());
        assertEquals(80, o.avgScorePct());
        assertEquals(4, o.weeks().size());
        assertEquals(2, o.weeks().get(0).quizzes());
        assertEquals("7-A", o.perClass().get(0).nameUz());
        assertEquals(40, o.perClass().get(1).xpWeek());
        assertEquals(2, o.topWeek().size());
        assertEquals("7-A", o.topWeek().get(0).classroomName());
        assertEquals(1, o.topics().size());
    }

    /** Sinfsiz o'qituvchi — bo'sh, lekin yiqilmaydigan manzara. */
    @Test
    void overviewIsEmptyWithoutClasses() {
        when(classrooms.findByTeacherUserIdOrderByCreatedAtAsc(100L)).thenReturn(java.util.List.of());

        ClassroomService.Overview o = service.overview(teacher(100L));

        assertEquals(0, o.classes());
        assertEquals(null, o.avgScorePct());
        assertTrue(o.topWeek().isEmpty());
        assertEquals(4, o.weeks().size());
    }

    // ============================ Yaratish ============================

    @Test
    void classNameMustBeShortAndNonEmpty() {
        assertThrows(ResponseStatusException.class, () -> service.create(teacher(1L), "   "));
        assertThrows(ResponseStatusException.class, () -> service.create(teacher(1L), "x".repeat(61)));
    }

    // ============================ «Vazifalar» (B28) ============================

    /** Toshkent 2026-11-12 10:00 — sinov soatga bog'lanmasin. */
    private static final OffsetDateTime NOW = OffsetDateTime.of(2026, 11, 12, 10, 0, 0, 0, ZoneOffset.ofHours(5));

    private static AssignmentService.MyAssignment mine(long id, OffsetDateTime due,
                                                       AssignmentService.Status status, Integer pct) {
        return new AssignmentService.MyAssignment(id, Kind.QUIZ_ERA, "era:temuriylar", "Temuriylar", null,
                due, null, 20, status, pct, null, false, "/testlar?era=temuriylar");
    }

    @Test
    void todoSplitsAssignmentsByDeadline() {
        when(profiles.findByClientId("client-7")).thenReturn(Optional.of(new LearnerProfile("client-7")));
        List<AssignmentService.MyAssignment> list = List.of(
                mine(1, NOW.plusDays(5), AssignmentService.Status.NOT_STARTED, null),
                mine(2, NOW.minusHours(3), AssignmentService.Status.NOT_STARTED, null),
                mine(3, NOW.plusHours(24), AssignmentService.Status.DONE, 40),
                mine(4, NOW.minusDays(1), AssignmentService.Status.DONE_THRESHOLD, 90));

        ClassroomService.TodoBoard board = service.todo(new AuthPrincipal(1L, "client-7", "USER"), list, NOW);

        assertEquals(List.of(3L, 1L), board.assigned().stream().map(ClassroomService.TodoItem::assignmentId).toList());
        assertTrue(board.assigned().get(0).soon(), "+24 soat — yaqin");
        assertFalse(board.assigned().get(1).soon(), "+5 kun — yaqin emas");
        assertEquals(List.of(2L), board.overdue().stream().map(ClassroomService.TodoItem::assignmentId).toList());
        assertEquals("OVERDUE", board.overdue().get(0).status());
        assertEquals(1, board.done().size());
        assertEquals(90, board.done().get(0).scorePct());
        assertEquals("DONE", board.done().get(0).status());
        // Ruscha sarlavha yo'q bo'lsa — o'zbekchasi
        assertEquals("Temuriylar", board.assigned().get(0).titleRu());
    }

    /** O'yin-topshiriq (B90): «Vazifalar» bandida turi, yig'ilgan ball va maqsad. */
    @Test
    void todoCarriesGamePointsAndKind() {
        String href = "/oyinlar?kind=juftlash&era=temuriylar&topshiriq=9";
        AssignmentService.MyAssignment game = new AssignmentService.MyAssignment(9L, Kind.GAME,
                "game:juftlash:temuriylar", "O'yin · Juftlash · Temuriylar davri", "Игра · Пары · Эпоха Тимуридов",
                NOW.plusDays(2), null, 20, AssignmentService.Status.DONE, 60, null, false, href, 12, 20);

        ClassroomService.TodoBoard board = ClassroomService.buildTodo(
                List.of(game, mine(1, NOW.plusDays(5), AssignmentService.Status.NOT_STARTED, null)), false, null, NOW);

        ClassroomService.TodoItem item = board.assigned().stream()
                .filter(i -> Long.valueOf(9L).equals(i.assignmentId())).findFirst().orElseThrow();
        assertEquals("GAME", item.assignmentKind());
        assertEquals(12, item.points());
        assertEquals(20, item.goalPoints());
        assertEquals(href, item.link());
        // Eski 13 argumentli MyAssignment — yangi maydonlar null
        ClassroomService.TodoItem quiz = board.assigned().stream()
                .filter(i -> Long.valueOf(1L).equals(i.assignmentId())).findFirst().orElseThrow();
        assertEquals("QUIZ_ERA", quiz.assignmentKind());
        assertEquals(null, quiz.points());
        assertEquals(null, quiz.goalPoints());
        // Eski 10 argumentli TodoItem (topishmoq) — yangi maydonlar null
        assertEquals(null, board.riddle().assignmentKind());
        assertEquals(null, board.riddle().points());
        ClassroomService.TodoItem legacy = new ClassroomService.TodoItem("x", "ASSIGNMENT", "a", "a", null,
                "/", "ASSIGNED", false, null, 1L);
        assertEquals(null, legacy.goalPoints());
    }

    /** Halol nazorat (B91): yuborilgan nazorat «Bajarilgan» da, foizsiz; muddatdan keyin — tahlil bilan. */
    @Test
    void todoHidesSealedQuizScore() {
        String href = "/vazifalar/savollar/11";
        AssignmentService.MyAssignment sealed = new AssignmentService.MyAssignment(11L, Kind.QUIZ_ERA,
                "era:temuriylar", "Nazorat", null, NOW.plusDays(2), 80, 20, AssignmentService.Status.DONE, null,
                null, false, href, null, null, true, true, false);
        AssignmentService.MyAssignment revealed = new AssignmentService.MyAssignment(12L, Kind.QUIZ_ERA,
                "era:temuriylar", "Nazorat 2", null, NOW.minusDays(1), 80, 20, AssignmentService.Status.DONE, 40,
                null, false, "/vazifalar/savollar/12", null, null, true, false, true);

        ClassroomService.TodoBoard board = ClassroomService.buildTodo(List.of(sealed, revealed), false, null, NOW);

        assertTrue(board.assigned().isEmpty());
        assertTrue(board.overdue().isEmpty(), "yuborilgan nazoratni qayta yuborib bo'lmaydi");
        ClassroomService.TodoItem hidden = board.done().stream()
                .filter(i -> Long.valueOf(11L).equals(i.assignmentId())).findFirst().orElseThrow();
        assertEquals("DONE", hidden.status());
        assertNull(hidden.scorePct());
        assertTrue(hidden.answersHidden());
        assertEquals(href, hidden.link());
        ClassroomService.TodoItem open = board.done().stream()
                .filter(i -> Long.valueOf(12L).equals(i.assignmentId())).findFirst().orElseThrow();
        assertEquals(40, open.scorePct());
        assertFalse(open.answersHidden());
        // Eski 13 argumentli TodoItem — answersHidden=false
        assertFalse(new ClassroomService.TodoItem("x", "ASSIGNMENT", "a", "a", null, "/", "ASSIGNED", false, null,
                1L, "QUIZ_ERA", null, null).answersHidden());
    }

    @Test
    void labelsAssignmentScopes() {
        assertEquals("Topshiriq №12", service.labelFor("assignment:12", false));
        assertEquals("Задание №12", service.labelFor("assignment:12", true));
    }

    @Test
    void todoMarksRiddleDone() {
        when(profiles.findByClientId("client-7")).thenReturn(Optional.of(new LearnerProfile("client-7")));
        when(quizResults.existsByProfileIdAndScopeAndCreatedAtAfter(any(), eq("riddle"), any())).thenReturn(true);

        ClassroomService.TodoBoard board = service.todo(new AuthPrincipal(1L, "client-7", "USER"), List.of(), NOW);

        assertEquals("DONE", board.riddle().status());
        assertEquals("/#topishmoq", board.riddle().link());
    }

    @Test
    void todoWithoutProfileIsEmptyNotAnError() {
        when(profiles.findByClientId("client-7")).thenReturn(Optional.empty());

        ClassroomService.TodoBoard board = service.todo(new AuthPrincipal(1L, "client-7", "USER"), null, NOW);

        assertTrue(board.assigned().isEmpty());
        assertEquals("ASSIGNED", board.riddle().status());
        assertFalse(board.streak().atRisk());
    }

    /** Seriya faqat kechqurun (18:00 dan) va faqat kecha faol bo'lgan bolada xavf ostida. */
    @Test
    void streakAtRiskOnlyEvening() {
        LocalDate today = LocalDate.of(2026, 11, 12);
        LocalDate yesterday = today.minusDays(1);
        assertFalse(ClassroomService.streakAtRisk(3, yesterday, 0, today, 17), "kunduzi — hali erta");
        assertTrue(ClassroomService.streakAtRisk(3, yesterday, 0, today, 18));
        assertTrue(ClassroomService.streakAtRisk(3, yesterday, 0, today, 23));
        assertFalse(ClassroomService.streakAtRisk(3, today, 0, today, 20), "bugun faol");
        assertFalse(ClassroomService.streakAtRisk(0, yesterday, 0, today, 20), "seriya yo'q");
        assertFalse(ClassroomService.streakAtRisk(3, today.minusDays(2), 0, today, 20), "seriya allaqachon uzilgan");
        assertTrue(ClassroomService.streakAtRisk(3, today.minusDays(2), 1, today, 20),
                "seriyani faqat qalqon ushlab turibdi — eng xavfli kun");
        assertFalse(ClassroomService.streakAtRisk(3, today.minusDays(3), 1, today, 20), "qalqon ham qutqarmaydi");
        assertFalse(ClassroomService.streakAtRisk(3, null, 0, today, 20));
    }

    @Test
    void todoStreakUsesTashkentClock() {
        LearnerProfile pupil = new LearnerProfile("client-7");
        pupil.touch(LocalDate.of(2026, 11, 11));
        when(profiles.findByClientId("client-7")).thenReturn(Optional.of(pupil));
        AuthPrincipal me = new AuthPrincipal(1L, "client-7", "USER");

        assertFalse(service.todo(me, List.of(), NOW).streak().atRisk());
        // 19:00 Toshkent = 14:00 UTC — mintaqa farqi hisobga olinadi
        assertTrue(service.todo(me, List.of(), NOW.withHour(19)).streak().atRisk());
        assertTrue(service.todo(me, List.of(), OffsetDateTime.of(2026, 11, 12, 14, 0, 0, 0, ZoneOffset.UTC))
                .streak().atRisk());
    }

    // ======================= Savollar hisoboti (B57) =======================

    private final uz.tiriktarix.quiz.QuizAnswerRepository answerRepo = mock(uz.tiriktarix.quiz.QuizAnswerRepository.class);
    private final uz.tiriktarix.quiz.QuizQuestionRepository questionRepo = mock(uz.tiriktarix.quiz.QuizQuestionRepository.class);
    private final TeacherAwardRepository teacherAwards = mock(TeacherAwardRepository.class);
    private final ClassroomService reporting = new ClassroomService(classrooms, profiles,
            quizResults, mock(ConversationRepository.class),
            mock(HeroRepository.class), mock(EraRepository.class), mock(FilmRepository.class),
            mock(FilmWatchRepository.class), mock(AchievementService.class),
            mock(uz.tiriktarix.avatar.AvatarService.class), notifications, answerRepo, questionRepo,
            teacherAwards);

    private static LearnerProfile profileWithId(long id, String clientId) {
        LearnerProfile p = new LearnerProfile(clientId);
        org.springframework.test.util.ReflectionTestUtils.setField(p, "id", id);
        return p;
    }

    private static uz.tiriktarix.quiz.QuizQuestion bankQuestion(long id) {
        uz.tiriktarix.quiz.QuizQuestion q = new uz.tiriktarix.quiz.QuizQuestion();
        org.springframework.test.util.ReflectionTestUtils.setField(q, "id", id);
        q.setQuestionUz("Savol " + id);
        q.setOptions(List.of("A", "B", "C", "D"));
        q.setCorrectIndex(0);
        return q;
    }

    private static uz.tiriktarix.quiz.QuizAnswer answerOf(long profile, long question, int chosen, boolean correct, int minutes) {
        uz.tiriktarix.quiz.QuizAnswer a = new uz.tiriktarix.quiz.QuizAnswer(null, profile, question,
                "era:temuriylar:medium", "QUIZ", chosen, correct, false);
        org.springframework.test.util.ReflectionTestUtils.setField(a, "answeredAt",
                OffsetDateTime.now().minusDays(1).plusMinutes(minutes));
        return a;
    }

    /** Hisobotda eng qiyin savollar: davr normallashadi, faqat sinf o'quvchilarining javoblari so'raladi. */
    @Test
    void reportContainsHardestQuestionsForTheRequestedPeriod() {
        LearnerProfile pupil = profileWithId(9L, "client-9");
        when(classrooms.findById(5L)).thenReturn(Optional.of(classroomOf(100L)));
        when(profiles.findByClassroomIdOrderByXpDesc(any())).thenReturn(List.of(pupil));
        when(answerRepo.findByProfileIdInAndAnsweredAtAfter(any(), any())).thenReturn(List.of(
                answerOf(9, 1, 1, false, 0), answerOf(9, 1, 2, false, 1), answerOf(9, 1, 0, true, 2),
                answerOf(9, 2, 0, true, 3)));
        when(questionRepo.findAllById(any())).thenReturn(List.of(bankQuestion(1), bankQuestion(2)));

        ClassroomService.ClassReport report = reporting.report(teacher(100L), 5L, 90);

        assertEquals(90, report.days());
        assertEquals(1, report.hardestQuestions().size(), "ikkinchi savolda 1 urinish — tashlanadi");
        QuestionReport.QuestionStat stat = report.hardestQuestions().get(0);
        assertEquals(67, stat.wrongPct());
        assertEquals(List.of(1L, 1L, 1L, 0L, 0L), stat.distribution());
        // noto'g'ri davr — 30 kunga to'g'rilanadi
        assertEquals(30, reporting.report(teacher(100L), 5L, 45).days());
        verify(answerRepo, org.mockito.Mockito.atLeastOnce())
                .findByProfileIdInAndAnsweredAtAfter(eq(List.of(9L)), any());
    }

    /** Eski shakldagi servis (savollar ombori yo'q) hisobotni bo'sh savollar bilan qaytaradi. */
    @Test
    void reportWithoutAnswerStoreHasNoHardestQuestions() {
        when(classrooms.findById(5L)).thenReturn(Optional.of(classroomOf(100L)));
        when(profiles.findByClassroomIdOrderByXpDesc(any())).thenReturn(List.of());

        ClassroomService.ClassReport report = service.report(teacher(100L), 5L);

        assertTrue(report.hardestQuestions().isEmpty());
        assertEquals(30, report.days());
    }

    /** O'quvchi sahifasida xatolar: keyin to'g'ri javob bergan savol fixed=true. */
    @Test
    void pupilDetailMarksFixedMistakes() {
        LearnerProfile pupil = profileWithId(9L, "client-9");
        pupil.setClassroomId(5L);
        when(profiles.findById(9L)).thenReturn(Optional.of(pupil));
        when(classrooms.findById(5L)).thenReturn(Optional.of(classroomOf(100L)));
        when(profiles.findByClassroomIdOrderByXpDesc(any())).thenReturn(List.of(pupil));
        when(answerRepo.findByProfileIdOrderByAnsweredAtDesc(9L)).thenReturn(List.of(
                answerOf(9, 1, 0, true, 10), answerOf(9, 2, 3, false, 5), answerOf(9, 1, 2, false, 0)));
        when(questionRepo.findAllById(any())).thenReturn(List.of(bankQuestion(1), bankQuestion(2)));

        List<QuestionReport.MistakeRow> mistakes = reporting.pupilDetail(teacher(100L), 9L).mistakes();

        assertEquals(2, mistakes.size());
        assertEquals(2L, mistakes.get(0).questionId());
        assertFalse(mistakes.get(0).fixed());
        assertEquals(1L, mistakes.get(1).questionId());
        assertTrue(mistakes.get(1).fixed());
        assertEquals("D", mistakes.get(0).chosen());
        assertEquals("A", mistakes.get(0).correct());
    }

    /** Mavzu bo'yicha har bir o'quvchining ENG YAXSHI urinishi (qiyinliklar birlashtirilgan). */
    @Test
    void perPupilTakesTheBestAttempt() {
        List<QuizResult> results = List.of(
                new QuizResult(7L, "era:temuriylar:easy", 2, 5, 10),
                new QuizResult(7L, "era:temuriylar:hard", 4, 5, 40),
                new QuizResult(7L, "era:temuriylar:medium", 1, 5, 5),
                new QuizResult(8L, "era:temuriylar:easy", 3, 5, 30));

        ClassroomService.TopicStat topic = service.topics(results).get(0);

        assertEquals(2, topic.perPupil().size());
        ClassroomService.PupilTopicScore first = topic.perPupil().stream()
                .filter(x -> x.profileId() == 7L).findFirst().orElseThrow();
        assertEquals(80, first.bestPct());
        assertEquals(3, first.attempts());
        assertEquals(60, topic.perPupil().stream().filter(x -> x.profileId() == 8L).findFirst().orElseThrow().bestPct());
    }

    /** O'yin va kirish sinovi «mavzu» ro'yxatiga kirmaydi: o'yindagi past ball davrni «zaif» qilib ko'rsatmasin. */
    @Test
    void gamesAndStarterAreNotTopics() {
        List<QuizResult> results = List.of(
                new QuizResult(7L, "era:temuriylar:medium", 4, 5, 40),
                new QuizResult(7L, "game:juftlash:temuriylar", 0, 6, 0),
                new QuizResult(8L, "game:tezkor:all", 1, 10, 0),
                new QuizResult(7L, "starter", 1, 5, 0));

        List<ClassroomService.TopicStat> topics = service.topics(results);

        assertEquals(1, topics.size());
        assertEquals("era:temuriylar", topics.get(0).scope());
        assertEquals(80, topics.get(0).avgScorePct());
        // Faqat o'yin/sinov bo'lsa — ro'yxat bo'sh, «0%» mavzu paydo bo'lmaydi
        assertTrue(service.topics(results.subList(1, 4)).isEmpty());
    }

    /** Begona sinf topshirig'ining savollar jadvali — 404, sinf bilan bir xil siyosat. */
    @Test
    void questionGridOfForeignClassIs404() {
        uz.tiriktarix.assignment.ClassroomAssignmentRepository assignmentRepo =
                mock(uz.tiriktarix.assignment.ClassroomAssignmentRepository.class);
        AssignmentService assignmentService = new AssignmentService(assignmentRepo,
                mock(uz.tiriktarix.assignment.AssignmentTargetRepository.class),
                mock(uz.tiriktarix.assignment.AssignmentCompletionRepository.class),
                mock(uz.tiriktarix.assignment.CardSessionRepository.class), reporting, profiles, quizResults,
                mock(FilmWatchRepository.class), mock(ConversationRepository.class), mock(HeroRepository.class),
                mock(EraRepository.class), mock(FilmRepository.class), notifications,
                mock(uz.tiriktarix.assignment.AssignmentQuestionRepository.class), answerRepo, questionRepo);
        uz.tiriktarix.assignment.ClassroomAssignment a = new uz.tiriktarix.assignment.ClassroomAssignment(5L, 100L,
                Kind.QUESTIONS, "questions", "Xatolar ustida ish", null, OffsetDateTime.now().plusDays(3), null, null, 20);
        when(assignmentRepo.findById(3L)).thenReturn(Optional.of(a));
        when(classrooms.findById(5L)).thenReturn(Optional.of(classroomOf(100L)));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> assignmentService.questionGrid(teacher(200L), 3L));
        assertEquals(404, ex.getStatusCode().value());
        ResponseStatusException missing = assertThrows(ResponseStatusException.class,
                () -> assignmentService.questionGrid(teacher(100L), 99L));
        assertEquals(404, missing.getStatusCode().value());
    }

    // ======================= O'qituvchi maqtovi (B30) =======================

    /** Hisobot qatorida maqtovlar soni va «bugun maqtalgan» belgisi — sinf egasi bo'yicha. */
    @Test
    void pupilRowShowsAwardsTotalAndAwardedToday() {
        LearnerProfile praised = profileWithId(9L, "client-9");
        LearnerProfile other = profileWithId(10L, "client-10");
        when(classrooms.findById(5L)).thenReturn(Optional.of(classroomOf(100L)));
        when(profiles.findByClassroomIdOrderByXpDesc(any())).thenReturn(List.of(praised, other));
        // Butun sinf uchun BITTA guruhlangan so'rov (N+1 yo'q)
        when(teacherAwards.countGroupedByProfile(any()))
                .thenReturn(java.util.Collections.singletonList(new Object[] {9L, 4L}));
        when(teacherAwards.profileIdsAwardedAfter(any(), eq(100L), any())).thenReturn(List.of(9L));

        List<ClassroomService.PupilRow> rows = reporting.report(teacher(100L), 5L).pupils();

        ClassroomService.PupilRow first = rows.stream().filter(r -> r.profileId() == 9L).findFirst().orElseThrow();
        ClassroomService.PupilRow second = rows.stream().filter(r -> r.profileId() == 10L).findFirst().orElseThrow();
        assertEquals(4L, first.awardsTotal());
        assertTrue(first.awardedToday());
        assertEquals(0L, second.awardsTotal());
        assertFalse(second.awardedToday());
        verify(teacherAwards, times(1)).countGroupedByProfile(any());
        verify(teacherAwards, never()).countByProfileId(any());
        verify(teacherAwards, never()).existsByProfileIdAndTeacherUserIdAndCreatedAtAfter(any(), any(), any());
    }

    /** Maqtov ombori ulanmagan (eski shakl) — ko'rsatkichlar 0 / false, hisobot yiqilmaydi. */
    @Test
    void pupilRowWithoutAwardStoreHasNoAwards() {
        when(classrooms.findById(5L)).thenReturn(Optional.of(classroomOf(100L)));
        when(profiles.findByClassroomIdOrderByXpDesc(any())).thenReturn(List.of(profileWithId(9L, "client-9")));

        ClassroomService.PupilRow row = service.report(teacher(100L), 5L).pupils().get(0);

        assertEquals(0L, row.awardsTotal());
        assertFalse(row.awardedToday());
    }
}
