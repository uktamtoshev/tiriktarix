package uz.tiriktarix.classroom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.security.SecureRandom;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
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
    private final ClassroomService service = new ClassroomService(classrooms, profiles,
            quizResults, mock(ConversationRepository.class),
            mock(HeroRepository.class), mock(EraRepository.class), mock(FilmRepository.class),
            mock(FilmWatchRepository.class), mock(AchievementService.class),
            mock(uz.tiriktarix.avatar.AvatarService.class));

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

        service.leave(principal);
        assertTrue(pupil.getClassroomId() == null);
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
}
