package uz.tiriktarix.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.profile.ProfileService;

/** B34: qisqa ro'yxatdan o'tish — ism/maktab ixtiyoriy, sinf raqami, keyin to'ldirish. */
class AuthServiceOptionalDetailsTest {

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

    private static AuthController.RegisterRequest quick(String firstName, Integer grade) {
        return new AuthController.RegisterRequest("tez_bola", "parol123", "MALE", "jangchi", null,
                firstName, null, null, null, null, null, null, "kiyik", null, grade);
    }

    @Test
    void registerWithoutNameAndSchoolSavesNulls() {
        AuthService.AuthResult result = service.register(quick(null, 7), null);

        LearnerProfile p = result.profile();
        assertNull(p.getFirstName());
        assertNull(p.getLastName());
        assertNull(p.getBirthDate());
        assertNull(p.getSchoolUz());
        assertEquals(7, p.getGrade());
        verify(avatars).initialise(any(), any(), any(), any());
    }

    @Test
    void blankStringsCountAsEmpty() {
        AuthController.RegisterRequest request = new AuthController.RegisterRequest("tez_bola", "parol123",
                null, null, null, " ", "", " ", "", " ", "", null, null, null, null);

        AuthService.AuthResult result = service.register(request, null);

        assertNull(result.profile().getFirstName());
        assertNull(result.profile().getBirthDate());
        assertNull(result.profile().getGrade());
    }

    @Test
    void filledNameIsStillValidated() {
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.register(quick("Uktam1", null), null));

        assertEquals(400, ex.getStatusCode().value());
        verify(users, never()).save(any());
    }

    @Test
    void validNameIsKept() {
        AuthService.AuthResult result = service.register(quick("Sa'dulla", null), null);

        assertEquals("Sa'dulla", result.profile().getFirstName());
    }

    @Test
    void gradeOutsideRangeIs400() {
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.register(quick(null, 12), null));
        assertEquals(400, ex.getStatusCode().value());
        assertEquals(400, assertThrows(ResponseStatusException.class,
                () -> service.register(quick(null, 0), null)).getStatusCode().value());
        verify(users, never()).save(any());
    }

    @Test
    void invalidBirthDateWhenFilledIs400() {
        AuthController.RegisterRequest request = new AuthController.RegisterRequest("tez_bola", "parol123",
                null, null, null, null, null, "2999-01-01", null, null, null, null, null, null, null);

        assertEquals(400, assertThrows(ResponseStatusException.class,
                () -> service.register(request, null)).getStatusCode().value());
    }

    // ========================== updateDetails ==========================

    private LearnerProfile pupilWithAccount() {
        LearnerProfile profile = new LearnerProfile("client-1");
        profile.attachTo(5L);
        when(users.findById(5L)).thenReturn(Optional.of(new User("tez_bola", "hash")));
        when(profiles.findByClientId("client-1")).thenReturn(Optional.of(profile));
        return profile;
    }

    private static final AuthPrincipal PRINCIPAL = new AuthPrincipal(5L, "client-1", "USER");

    @Test
    void updateDetailsSetsNameAndGrade() {
        LearnerProfile profile = pupilWithAccount();

        AuthService.AuthResult result = service.updateDetails(PRINCIPAL,
                new AuthController.DetailsRequest("Madina", "Karimova", null, null, null, "12-maktab", 8));

        assertEquals("Madina", profile.getFirstName());
        assertEquals("Karimova", profile.getLastName());
        assertEquals("12-maktab", profile.getSchoolUz());
        assertEquals(8, profile.getGrade());
        assertTrue(AuthController.ProfileDto.from(result.profile(), "jangchi").detailsComplete());
        verify(profiles).save(profile);
    }

    @Test
    void updateDetailsKeepsFieldsThatAreNotSent() {
        LearnerProfile profile = pupilWithAccount();
        profile.fillPersonalDetails("Madina", "Karimova", null, null, null, "12-maktab");
        profile.setGrade(7);

        service.updateDetails(PRINCIPAL, new AuthController.DetailsRequest(null, " ", null, null, null, null, 9));

        assertEquals("Madina", profile.getFirstName());
        assertEquals("Karimova", profile.getLastName());
        assertEquals("12-maktab", profile.getSchoolUz());
        assertEquals(9, profile.getGrade());
    }

    @Test
    void detailsCompleteNeedsBothNames() {
        LearnerProfile profile = new LearnerProfile("client-1");
        assertEquals(false, AuthController.ProfileDto.from(profile, null).detailsComplete());
        profile.fillPersonalDetails("Madina", null, null, null, null, null);
        assertEquals(false, AuthController.ProfileDto.from(profile, null).detailsComplete());
        profile.fillPersonalDetails("Madina", "Karimova", null, null, null, null);
        assertEquals(true, AuthController.ProfileDto.from(profile, null).detailsComplete());
    }

    @Test
    void updateDetailsRejectsFutureBirthDate() {
        pupilWithAccount();
        String future = LocalDate.now().plusDays(3).toString();

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.updateDetails(PRINCIPAL,
                        new AuthController.DetailsRequest(null, null, future, null, null, null, null)));

        assertEquals(400, ex.getStatusCode().value());
        verify(profiles, never()).save(any());
    }

    @Test
    void updateDetailsRejectsBadNameAndBadGrade() {
        pupilWithAccount();

        assertEquals(400, assertThrows(ResponseStatusException.class, () -> service.updateDetails(PRINCIPAL,
                new AuthController.DetailsRequest("Ali99", null, null, null, null, null, null)))
                .getStatusCode().value());
        assertEquals(400, assertThrows(ResponseStatusException.class, () -> service.updateDetails(PRINCIPAL,
                new AuthController.DetailsRequest(null, null, null, null, null, null, 15)))
                .getStatusCode().value());
    }
}
