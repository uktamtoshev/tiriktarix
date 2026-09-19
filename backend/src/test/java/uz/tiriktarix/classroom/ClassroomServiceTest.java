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
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.quiz.QuizResultRepository;

/**
 * Sinflar qoidalari. Eng muhimi — o'qituvchi begona sinfni ko'rmasligi:
 * bu bolalarning haqiqiy ismi ko'rinadigan yagona joy.
 */
class ClassroomServiceTest {

    private final ClassroomRepository classrooms = mock(ClassroomRepository.class);
    private final LearnerProfileRepository profiles = mock(LearnerProfileRepository.class);
    private final ClassroomService service = new ClassroomService(classrooms, profiles,
            mock(QuizResultRepository.class), mock(ConversationRepository.class));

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

    // ============================ Yaratish ============================

    @Test
    void classNameMustBeShortAndNonEmpty() {
        assertThrows(ResponseStatusException.class, () -> service.create(teacher(1L), "   "));
        assertThrows(ResponseStatusException.class, () -> service.create(teacher(1L), "x".repeat(61)));
    }
}
