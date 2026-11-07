package uz.tiriktarix.auth;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.Levels;

/**
 * Akkaunt endpointlari. Elektron pochta va telefon so'ralmaydi — bu bolalar
 * platformasi, faqat taxallus va parol.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    /**
     * Ro'yxatdan o'tish so'rovi. `firstName`…`school` — V91 dan boshlab
     * majburiy: maktablar bilan ishlash uchun bola kim ekani va qayerda
     * o'qishi kerak. `birthDate` — ISO sana (yyyy-MM-dd).
     *
     * <p>{@code teacher=true} (B52) — «Men o'qituvchiman» arizasi: tug'ilgan sana,
     * jins, tip va maskot kerak emas; hisob PENDING holatida ochiladi.
     */
    public record RegisterRequest(String username, String password, String gender,
                                  String archetype, String displayName,
                                  String firstName, String lastName, String birthDate,
                                  String region, String district, String school,
                                  String anonymousClientId, String mascot, Boolean teacher) {
    }

    public record LoginRequest(String username, String password) {
    }

    public record ProfileDto(String clientId, String displayName, int xp, int streakDays,
                             int level, String rankUz, String rankEmoji,
                             int xpIntoLevel, int xpForNext, String avatarGender,
                             String avatarArchetype, String rankRu, String mascot) {

        /*
          Tip endi bazadan olinadi (V107), shuning uchun uni chaqiruvchi beradi:
          statik fabrika `AvatarService` ga o'zi murojaat qila olmaydi.
        */
        static ProfileDto from(LearnerProfile p, String archetype) {
            Levels.LevelInfo info = Levels.of(p.getXp());
            return new ProfileDto(p.getClientId(), p.getDisplayName(), p.getXp(), p.getStreakDays(),
                    info.level(), info.rankUz(), info.rankEmoji(), info.xpIntoLevel(),
                    info.xpForNext(), p.getAvatarGender(), archetype, info.rankRu(), p.getMascot());
        }
    }

    /**
     * {@code role} — USER, TEACHER yoki ADMIN: interfeys o'qituvchi kabinetiga havolani shunga qarab ko'rsatadi.
     * {@code teacherStatus} — PENDING / APPROVED / REJECTED (B52); o'qituvchi arizasi bo'lmasa null.
     */
    public record AuthResponse(String token, String clientId, String username, ProfileDto profile,
                               String role, String teacherStatus) {
    }

    private final AuthService authService;
    private final AvatarService avatarService;
    private final LoginThrottle loginThrottle;

    public AuthController(AuthService authService, AvatarService avatarService,
                          LoginThrottle loginThrottle) {
        this.authService = authService;
        this.avatarService = avatarService;
        this.loginThrottle = loginThrottle;
    }

    /**
     * Taxallus bandligini OLDINDAN tekshirish. Sababi: ro'yxatdan o'tish to'rt
     * qadamdan iborat, bandlik esa faqat oxirgi qadamda ma'lum bo'lardi — bola
     * hamma maydonlarni to'ldirib bo'lib, boshiga qaytishga majbur edi.
     * Endi birinchi qadamda darhol aytiladi.
     */
    @GetMapping("/username-available")
    public UsernameAvailability usernameAvailable(@RequestParam String username) {
        return authService.usernameAvailability(username);
    }

    public record UsernameAvailability(boolean valid, boolean available) {
    }

    @PostMapping("/register")
    public AuthResponse register(@RequestBody RegisterRequest request) {
        var result = authService.register(request, request.anonymousClientId());
        return new AuthResponse(result.token(), result.clientId(), request.username(),
                ProfileDto.from(result.profile(), avatarService.archetypeOf(result.profile())),
                result.role(), result.teacherStatus());
    }

    @PostMapping("/login")
    public AuthResponse login(@RequestBody LoginRequest request) {
        loginThrottle.check(request.username());
        AuthService.AuthResult result;
        try {
            result = authService.login(request.username(), request.password());
        } catch (ResponseStatusException e) {
            // Faqat noto'g'ri taxallus/parol (401) sanaladi; 403/404 parol to'g'ri bo'lgandan keyin keladi
            if (e.getStatusCode().value() == HttpStatus.UNAUTHORIZED.value()) {
                loginThrottle.failed(request.username());
            }
            throw e;
        }
        loginThrottle.succeeded(request.username());
        return new AuthResponse(result.token(), result.clientId(), request.username(),
                ProfileDto.from(result.profile(), avatarService.archetypeOf(result.profile())),
                result.role(), result.teacherStatus());
    }

    /** Rol va ariza holati bazadan olinadi (tokendan emas): tasdiqlanganini interfeys darhol biladi. */
    @GetMapping("/me")
    public AuthResponse me(@AuthenticationPrincipal AuthPrincipal principal) {
        if (principal == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Avval tizimga kiring");
        }
        return response(authService.me(principal), authService.usernameOf(principal.userId()));
    }

    /** Tokenni chiqmasdan qayta chiqarish: metodist rol bergach, yangi rol bilan token olinadi. */
    @PostMapping("/refresh")
    public AuthResponse refresh(@AuthenticationPrincipal AuthPrincipal principal) {
        if (principal == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Avval tizimga kiring");
        }
        return response(authService.refresh(principal), authService.usernameOf(principal.userId()));
    }

    private AuthResponse response(AuthService.AuthResult result, String username) {
        return new AuthResponse(result.token(), result.clientId(), username,
                ProfileDto.from(result.profile(), avatarService.archetypeOf(result.profile())),
                result.role(), result.teacherStatus());
    }
}
