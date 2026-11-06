package uz.tiriktarix.classroom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.auth.User;
import uz.tiriktarix.auth.UserRepository;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.classroom.PupilProvisioningService.BulkResult;
import uz.tiriktarix.classroom.PupilProvisioningService.Credential;
import uz.tiriktarix.classroom.PupilProvisioningService.PupilInput;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;

/** O'quvchilarni ommaviy yaratish (B53): login, parol, takrorlar va egalik. */
class PupilProvisioningServiceTest {

    private final ClassroomService classrooms = mock(ClassroomService.class);
    private final UserRepository users = mock(UserRepository.class);
    private final LearnerProfileRepository profiles = mock(LearnerProfileRepository.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);
    private final AvatarService avatars = mock(AvatarService.class);
    private final PupilProvisioningService service =
            new PupilProvisioningService(classrooms, users, profiles, encoder, avatars);

    private final AuthPrincipal teacher = new AuthPrincipal(100L, "client-100", "TEACHER");
    private Classroom classroom;

    @BeforeEach
    void setUp() {
        classroom = new Classroom("K7M3PX", "7-A", 100L, "45-maktab");
        ReflectionTestUtils.setField(classroom, "id", 5L);
        when(classrooms.owned(teacher, 5L)).thenReturn(classroom);
        when(encoder.encode(any())).thenAnswer(inv -> "hash:" + inv.getArgument(0));
        when(profiles.findByClassroomIdOrderByXpDesc(5L)).thenReturn(List.of());
        when(users.findByUsernameIgnoreCase(any())).thenReturn(Optional.empty());
        long[] ids = {1000};
        when(users.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            ReflectionTestUtils.setField(u, "id", ids[0]++);
            return u;
        });
        long[] profileIds = {2000};
        when(profiles.save(any(LearnerProfile.class))).thenAnswer(inv -> {
            LearnerProfile p = inv.getArgument(0);
            if (p.getId() == null) {
                ReflectionTestUtils.setField(p, "id", profileIds[0]++);
            }
            return p;
        });
    }

    // ============================ Transliteratsiya ============================

    @Test
    void translitMapsCyrillicAndDropsApostrophes() {
        assertEquals("gozal_orinova", PupilProvisioningService.translit("Ғозал Ўринова"));
        assertEquals("gozal", PupilProvisioningService.translit("G'ozal"));
        assertEquals("gozal", PupilProvisioningService.translit("Gʻozal"));
        assertEquals("sadulla", PupilProvisioningService.translit("Sa’dulla"));
        assertEquals("abdulla_aka", PupilProvisioningService.translit("Abdulla-aka"));
    }

    @Test
    void baseUsernameIsTruncatedAndPadded() {
        assertEquals("ali_valiyev", PupilProvisioningService.baseUsername("Ali", "Valiyev"));
        String longBase = PupilProvisioningService.baseUsername("Muhammadrasulxon", "Abdurahmonov");
        assertEquals(20, longBase.length());
        assertTrue(longBase.matches("[a-z0-9_]{3,20}"));
        // Hamma belgi tushib qolsa ham 3 belgidan kam bo'lmaydi
        assertTrue(PupilProvisioningService.baseUsername("'", "'").length() >= 3);
    }

    @Test
    void freshUsernameAddsSuffixWhenTaken() {
        when(users.findByUsernameIgnoreCase("ali_valiyev")).thenReturn(Optional.of(new User("ali_valiyev", "x")));
        when(users.findByUsernameIgnoreCase("ali_valiyev2")).thenReturn(Optional.of(new User("ali_valiyev2", "x")));
        assertEquals("ali_valiyev3", service.freshUsername("ali_valiyev"));
    }

    @Test
    void freshUsernameKeepsTwentyCharLimit() {
        String base = "a".repeat(20);
        when(users.findByUsernameIgnoreCase(base)).thenReturn(Optional.of(new User(base, "x")));
        String fresh = service.freshUsername(base);
        assertEquals(20, fresh.length());
        assertEquals("a".repeat(19) + "2", fresh);
    }

    @Test
    void freshUsernameRespectsNamesReservedInSameRequest() {
        assertEquals("ali_valiyev2", service.freshUsername("ali_valiyev", Set.of("ali_valiyev")));
    }

    // ================================ Parol ================================

    @Test
    void wordPasswordIsEightReadableLetters() {
        SecureRandom r = new SecureRandom();
        for (int i = 0; i < 100; i++) {
            String p = PupilProvisioningService.wordPassword(r);
            assertEquals(8, p.length());
            for (int k = 0; k < 8; k++) {
                String alphabet = k % 2 == 0 ? PupilProvisioningService.CONSONANTS : PupilProvisioningService.VOWELS;
                assertTrue(alphabet.indexOf(p.charAt(k)) >= 0, "noto'g'ri belgi: " + p);
            }
            assertFalse(p.matches(".*[01lL].*"), "adashtiradigan belgi: " + p);
        }
    }

    // ================================ Yaratish ================================

    @Test
    void foreignClassIsNotFound() {
        AuthPrincipal other = new AuthPrincipal(200L, "client-200", "TEACHER");
        when(classrooms.owned(other, 5L))
                .thenThrow(new ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND, "Sinf topilmadi"));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.createPupils(other, 5L, List.of(new PupilInput("Ali", "Valiyev"))));
        assertEquals(404, ex.getStatusCode().value());
        verify(users, never()).save(any());
    }

    @Test
    void moreThanSixtyRowsIsRejected() {
        List<PupilInput> rows = new ArrayList<>();
        for (int i = 0; i < 61; i++) {
            rows.add(new PupilInput("Ali", "Valiyev" + i));
        }
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.createPupils(teacher, 5L, rows));
        assertEquals(400, ex.getStatusCode().value());
    }

    @Test
    void validRowsCreateUsersAndProfilesInClass() {
        BulkResult result = service.createPupils(teacher, 5L, List.of(
                new PupilInput("Ali", "Valiyev"),
                new PupilInput("Madina", "Karimova"),
                new PupilInput("Ғозал", "Ўринова")));

        assertEquals(3, result.created().size());
        assertTrue(result.skipped().isEmpty());
        assertEquals("ali_valiyev", result.created().get(0).username());
        assertEquals("gozal_orinova", result.created().get(2).username());
        for (Credential c : result.created()) {
            assertEquals(8, c.password().length());
        }

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(users, org.mockito.Mockito.times(3)).save(userCaptor.capture());
        for (User u : userCaptor.getAllValues()) {
            assertEquals(User.ROLE_USER, u.getRole());
            assertTrue(u.getPasswordHash().startsWith("hash:"));
        }

        ArgumentCaptor<LearnerProfile> profileCaptor = ArgumentCaptor.forClass(LearnerProfile.class);
        verify(profiles, org.mockito.Mockito.atLeast(3)).save(profileCaptor.capture());
        LearnerProfile first = profileCaptor.getAllValues().get(0);
        assertEquals(5L, first.getClassroomId());
        assertEquals("Ali", first.getFirstName());
        assertEquals("Valiyev", first.getLastName());
        assertEquals("45-maktab", first.getSchoolUz());
        assertNull(first.getDisplayName());
        verify(avatars, org.mockito.Mockito.times(3)).initialise(any(LearnerProfile.class), eq("MALE"), any(), any());
    }

    @Test
    void duplicatesInvalidNamesAndExistingPupilsAreSkipped() {
        LearnerProfile existing = new LearnerProfile("c-old");
        existing.fillPersonalDetails("Sardor", "Aliyev", null, null, null, null);
        when(profiles.findByClassroomIdOrderByXpDesc(5L)).thenReturn(List.of(existing));

        BulkResult result = service.createPupils(teacher, 5L, List.of(
                new PupilInput("Ali", "Valiyev"),
                new PupilInput("ali", "VALIYEV"),
                new PupilInput("Ali2", "Valiyev"),
                new PupilInput("Sardor", "Aliyev"),
                new PupilInput("Madina", "Karimova")));

        assertEquals(2, result.created().size());
        assertEquals(3, result.skipped().size());
        assertEquals(2, result.skipped().get(0).line());
        assertEquals("Ro'yxatda takrorlangan", result.skipped().get(0).reason());
        assertEquals("Ism faqat harflardan iborat bo'lsin", result.skipped().get(1).reason());
        assertEquals("Bu sinfda allaqachon bor", result.skipped().get(2).reason());
        // Frontend uz/ru matnni shu kod bo'yicha tanlaydi
        assertEquals(PupilProvisioningService.SKIP_DUPLICATE_IN_LIST, result.skipped().get(0).code());
        assertEquals(PupilProvisioningService.SKIP_BAD_NAME, result.skipped().get(1).code());
        assertEquals(PupilProvisioningService.SKIP_ALREADY_IN_CLASS, result.skipped().get(2).code());
    }

    @Test
    void skippedLineUsesOriginalLineNumberWhenGiven() {
        BulkResult result = service.createPupils(teacher, 5L, List.of(
                new PupilInput("Ali", "Valiyev", 2),
                new PupilInput("Ali", "Valiyev", 5)));

        assertEquals(1, result.created().size());
        assertEquals(1, result.skipped().size());
        assertEquals(5, result.skipped().get(0).line());
    }

    @Test
    void takenUsernameGetsSuffix() {
        when(users.findByUsernameIgnoreCase("ali_valiyev")).thenReturn(Optional.of(new User("ali_valiyev", "x")));

        BulkResult result = service.createPupils(teacher, 5L, List.of(new PupilInput("Ali", "Valiyev")));
        assertEquals("ali_valiyev2", result.created().get(0).username());
    }

    // ============================== Parolni tiklash ==============================

    private LearnerProfile pupilInClass(long profileId, Long classId, Long userId) {
        LearnerProfile p = new LearnerProfile("c-" + profileId);
        ReflectionTestUtils.setField(p, "id", profileId);
        p.fillPersonalDetails("Ali", "Valiyev", null, null, null, null);
        p.setClassroomId(classId);
        if (userId != null) {
            p.attachTo(userId);
        }
        return p;
    }

    @Test
    void resetPasswordChangesHash() {
        User user = new User("ali_valiyev", "old-hash");
        when(profiles.findById(12L)).thenReturn(Optional.of(pupilInClass(12L, 5L, 77L)));
        when(users.findById(77L)).thenReturn(Optional.of(user));

        Credential c = service.resetPassword(teacher, 5L, 12L);

        assertEquals("ali_valiyev", c.username());
        assertEquals(8, c.password().length());
        verify(encoder).encode(c.password());
        assertNotEquals("old-hash", user.getPasswordHash());
        assertEquals("hash:" + c.password(), user.getPasswordHash());
    }

    @Test
    void resetPasswordForPupilOfAnotherClassIsNotFound() {
        when(profiles.findById(12L)).thenReturn(Optional.of(pupilInClass(12L, 9L, 77L)));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.resetPassword(teacher, 5L, 12L));
        assertEquals(404, ex.getStatusCode().value());
        verify(encoder, never()).encode(any());
    }

    @Test
    void resetPasswordWithoutAccountIsBadRequest() {
        when(profiles.findById(12L)).thenReturn(Optional.of(pupilInClass(12L, 5L, null)));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.resetPassword(teacher, 5L, 12L));
        assertEquals(400, ex.getStatusCode().value());
    }

    @Test
    void resetPasswordRefusesTeacherAccounts() {
        when(profiles.findById(12L)).thenReturn(Optional.of(pupilInClass(12L, 5L, 77L)));
        when(users.findById(77L)).thenReturn(Optional.of(new User("ustoz", "h", User.ROLE_TEACHER)));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.resetPassword(teacher, 5L, 12L));
        assertEquals(403, ex.getStatusCode().value());
    }

    // ================================= Loginlar =================================

    @Test
    void loginsExposeUsernameAndNicknameFlagButNoPassword() {
        LearnerProfile fresh = pupilInClass(12L, 5L, 77L);
        LearnerProfile chosen = pupilInClass(13L, 5L, 78L);
        chosen.setDisplayName("ali_2015");
        LearnerProfile noAccount = pupilInClass(14L, 5L, null);
        when(profiles.findByClassroomIdOrderByXpDesc(5L)).thenReturn(List.of(fresh, chosen, noAccount));
        User u77 = new User("ali_valiyev", "h");
        ReflectionTestUtils.setField(u77, "id", 77L);
        User u78 = new User("vali_aliyev", "h");
        ReflectionTestUtils.setField(u78, "id", 78L);
        when(users.findAllById(any())).thenReturn(List.of(u77, u78));

        List<PupilProvisioningService.PupilLogin> logins = service.logins(teacher, 5L);

        assertEquals(2, logins.size());
        assertFalse(logins.get(0).nicknameChosen());
        assertTrue(logins.get(1).nicknameChosen());
        assertEquals("vali_aliyev", logins.get(1).username());
    }
}
