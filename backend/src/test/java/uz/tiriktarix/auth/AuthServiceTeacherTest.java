package uz.tiriktarix.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.profile.ProfileService;

/** B52: «Men o'qituvchiman» arizasi, tasdiqlash holati va parolni almashtirish. */
class AuthServiceTeacherTest {

    private final UserRepository users = mock(UserRepository.class);
    private final LearnerProfileRepository profiles = mock(LearnerProfileRepository.class);
    private final ProfileService profileService = mock(ProfileService.class);
    private final AvatarService avatars = mock(AvatarService.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);
    private final JwtService jwt = mock(JwtService.class);
    private final AuthService service = new AuthService(users, profiles, profileService, avatars, encoder, jwt);

    @BeforeEach
    void setUp() {
        when(users.findByUsernameIgnoreCase(anyString())).thenReturn(Optional.empty());
        when(encoder.encode(anyString())).thenReturn("hash");
        when(users.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(profileService.getOrCreate(anyString())).thenAnswer(inv -> new LearnerProfile(inv.getArgument(0)));
        when(jwt.issue(any(), any(), any())).thenReturn("token");
    }

    private static AuthController.RegisterRequest request(boolean teacher, String birthDate) {
        return new AuthController.RegisterRequest("ustoz_1", "parol123", null, null, null,
                "Dilnoza", "Karimova", birthDate, "Toshkent", "Yunusobod", "45-maktab",
                null, null, teacher ? Boolean.TRUE : null);
    }

    @Test
    void teacherRequestSkipsAvatarAndBirthDateAndHidesFromRanking() {
        AuthService.AuthResult result = service.register(request(true, null), null);

        assertEquals("PENDING", result.teacherStatus());
        assertEquals("USER", result.role(), "rol faqat metodist tasdiqlagach beriladi");
        assertTrue(result.profile().isExcludedFromRanking());
        assertNull(result.profile().getBirthDate());
        assertEquals("Dilnoza", result.profile().getFirstName());
        verify(avatars, never()).initialise(any(), any(), any(), any());
    }

    @Test
    void teacherRequestSetsRequestedAtOnTheUser() {
        service.register(request(true, null), null);

        org.mockito.ArgumentCaptor<User> captor = org.mockito.ArgumentCaptor.forClass(User.class);
        verify(users).save(captor.capture());
        assertTrue(captor.getValue().isPendingTeacher());
        assertTrue(captor.getValue().getTeacherRequestedAt() != null);
    }

    @Test
    void teacherRequestDoesNotAdoptGuestProfile() {
        LearnerProfile guest = new LearnerProfile("guest-1");
        guest.setXp(300);
        when(profiles.findByClientId("guest-1")).thenReturn(Optional.of(guest));

        AuthService.AuthResult result = service.register(request(true, null), "guest-1");

        assertFalse("guest-1".equals(result.clientId()), "bolaning mehmon profili o'qituvchiga o'tmaydi");
        assertEquals(0, result.profile().getXp());
    }

    @Test
    void teacherStillNeedsNameAndSchool() {
        AuthController.RegisterRequest noSchool = new AuthController.RegisterRequest("ustoz_1", "parol123",
                null, null, null, "Dilnoza", "Karimova", null, "Toshkent", "Yunusobod", " ",
                null, null, true);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.register(noSchool, null));
        assertEquals(400, ex.getStatusCode().value());
        verify(users, never()).save(any());
    }

    @Test
    void pupilRegistrationBirthDateIsOptionalButCheckedWhenGivenAndBuildsAvatar() {
        // B34: sana ixtiyoriy, lekin yozilgan bo'lsa tekshiriladi (kelajak sanasi — 400)
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.register(request(false, "2999-01-01"), null));
        assertEquals(400, ex.getStatusCode().value());

        AuthService.AuthResult withoutDate = service.register(request(false, null), null);
        assertNull(withoutDate.profile().getBirthDate());

        AuthService.AuthResult result = service.register(request(false, "2012-05-01"), null);

        assertNull(result.teacherStatus());
        assertFalse(result.profile().isExcludedFromRanking());
        verify(avatars, org.mockito.Mockito.times(2)).initialise(any(), any(), any(), any());
    }

    // ============================ Parol ============================

    private User userWithPassword() {
        User user = new User("ustoz_1", "oldhash", User.ROLE_TEACHER);
        when(users.findById(5L)).thenReturn(Optional.of(user));
        return user;
    }

    @Test
    void wrongCurrentPasswordIs401() {
        User user = userWithPassword();
        when(encoder.matches("xato", "oldhash")).thenReturn(false);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.changePassword(5L, "xato", "yangiParol"));

        assertEquals(401, ex.getStatusCode().value());
        assertEquals("oldhash", user.getPasswordHash());
    }

    @Test
    void shortNewPasswordIs400() {
        userWithPassword();
        when(encoder.matches("eski123", "oldhash")).thenReturn(true);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.changePassword(5L, "eski123", "12345"));

        assertEquals(400, ex.getStatusCode().value());
    }

    @Test
    void correctChangeStoresNewHash() {
        User user = userWithPassword();
        when(encoder.matches("eski123", "oldhash")).thenReturn(true);
        when(encoder.encode("yangi123")).thenReturn("newhash");

        service.changePassword(5L, "eski123", "yangi123");

        assertEquals("newhash", user.getPasswordHash());
        verify(users).save(user);
    }

    // ============================ Profil ============================

    @Test
    void updateTeacherProfileValidatesAndWritesDetails() {
        LearnerProfile p = new LearnerProfile("c-5");
        when(profiles.findByUserId(5L)).thenReturn(Optional.of(p));
        when(users.findById(5L)).thenReturn(Optional.of(new User("ustoz_1", "h", User.ROLE_TEACHER)));
        AuthPrincipal principal = new AuthPrincipal(5L, "c-5", "TEACHER");

        AuthService.TeacherProfile saved = service.updateTeacherProfile(principal,
                new AuthService.TeacherProfileRequest("Dilnoza", "Karimova", "12-maktab", "Samarqand", "Urgut"), 2);

        assertEquals("12-maktab", p.getSchoolUz());
        assertEquals("12-maktab", saved.schoolUz());
        assertEquals(2, saved.classes());

        assertThrows(ResponseStatusException.class, () -> service.updateTeacherProfile(principal,
                new AuthService.TeacherProfileRequest("D1lnoza", "Karimova", "12-maktab", "Samarqand", "Urgut"), 2));
        assertThrows(ResponseStatusException.class, () -> service.updateTeacherProfile(principal,
                new AuthService.TeacherProfileRequest("Dilnoza", "Karimova", " ", "Samarqand", "Urgut"), 2));
    }

    @Test
    void userStateTransitions() {
        User user = new User("u", "h");
        user.requestTeacher();
        assertTrue(user.isPendingTeacher());
        assertEquals("USER", user.getRole());
        user.approveTeacher();
        assertEquals("TEACHER", user.getRole());
        assertEquals("APPROVED", user.getTeacherStatus());
        User other = new User("v", "h");
        other.requestTeacher();
        other.rejectTeacher();
        assertEquals("REJECTED", other.getTeacherStatus());
        assertEquals("USER", other.getRole());
    }

    @Test
    void refreshIssuesTokenOnlyWhenRoleChanged() {
        User user = new User("ustoz", "h");
        ReflectionTestUtils.setField(user, "id", 9L);
        user.requestTeacher();
        user.approveTeacher();
        LearnerProfile p = new LearnerProfile("c-9");
        when(users.findById(9L)).thenReturn(Optional.of(user));
        when(profiles.findByClientId("c-9")).thenReturn(Optional.of(p));

        // Tokenda hali USER, bazada TEACHER — yangi token beriladi
        assertEquals("token", service.refresh(new AuthPrincipal(9L, "c-9", "USER")).token());
        // Rol o'zgarmagan — token berilmaydi (cheksiz uzaytirib bo'lmasin)
        assertNull(service.refresh(new AuthPrincipal(9L, "c-9", "TEACHER")).token());
    }

    @Test
    void roleChangedTreatsMissingRoleAsUser() {
        assertFalse(AuthService.roleChanged(null, "USER"));
        assertFalse(AuthService.roleChanged("USER", null));
        assertTrue(AuthService.roleChanged("TEACHER", "USER"));
    }

    @Test
    void changePasswordRejectsTooLongPassword() {
        User user = new User("u", "h");
        when(users.findById(1L)).thenReturn(Optional.of(user));
        when(encoder.matches("eski123", "h")).thenReturn(true);

        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> service.changePassword(1L, "eski123", "x".repeat(73)));
        assertEquals(400, e.getStatusCode().value());
        verify(encoder, never()).encode("x".repeat(73));
    }

    /** Rad etilgan ariza o'sha hisobdan qayta yuboriladi: yana PENDING, ko'rib chiqilgan vaqt tozalanadi. */
    @Test
    void rejectedApplicationCanBeResubmitted() {
        User user = new User("ustoz_1", "h");
        user.requestTeacher();
        user.rejectTeacher();
        assertEquals("REJECTED", user.getTeacherStatus());
        when(users.findById(5L)).thenReturn(Optional.of(user));
        when(profiles.findByClientId("c-5")).thenReturn(Optional.of(new LearnerProfile("c-5")));

        AuthService.AuthResult result = service.reapplyTeacher(new AuthPrincipal(5L, "c-5", "USER"));

        assertEquals("PENDING", result.teacherStatus());
        assertEquals("USER", result.role(), "rol faqat metodist tasdiqlagach beriladi");
        assertNull(user.getTeacherReviewedAt());
        verify(users).save(user);
    }

    /** Navbatda bitta qator: kutilayotgan, tasdiqlangan ariza va oddiy o'quvchi qayta yubora olmaydi (409). */
    @Test
    void onlyRejectedApplicationCanBeResubmitted() {
        User pending = new User("a", "h");
        pending.requestTeacher();
        User approved = new User("b", "h");
        approved.requestTeacher();
        approved.approveTeacher();
        User pupil = new User("c", "h");
        when(users.findById(1L)).thenReturn(Optional.of(pending));
        when(users.findById(2L)).thenReturn(Optional.of(approved));
        when(users.findById(3L)).thenReturn(Optional.of(pupil));

        for (long id = 1; id <= 3; id++) {
            AuthPrincipal principal = new AuthPrincipal(id, "c-" + id, "USER");
            ResponseStatusException e = assertThrows(ResponseStatusException.class,
                    () -> service.reapplyTeacher(principal));
            assertEquals(409, e.getStatusCode().value());
        }
        verify(users, never()).save(any(User.class));
    }

    @Test
    void teacherFirstNameIsNeverTheLoginName() {
        LearnerProfile p = new LearnerProfile("c-1");
        p.updateTeacherDetails("Dilnoza", "Karimova", "12-maktab", "Samarqand", "Urgut");
        when(profiles.findByUserId(9L)).thenReturn(Optional.of(p));
        when(profiles.findByUserId(10L)).thenReturn(Optional.empty());

        assertEquals("Dilnoza", service.teacherFirstNameOf(9L));
        assertNull(service.teacherFirstNameOf(10L));
        assertNull(service.teacherFirstNameOf(null));
    }
}
