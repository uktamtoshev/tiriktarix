package uz.tiriktarix.auth;

import jakarta.servlet.http.HttpServletRequest;
import java.time.LocalDate;
import java.time.ZoneId;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.config.IpRateLimiter;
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
     * Ro'yxatdan o'tish so'rovi. `firstName`…`school` — V91 dan boshlab maktablar
     * bilan ishlash uchun kerak edi; B34 dan o'quvchi uchun IXTIYORIY (bo'sh qoldirilsa
     * keyin sinfga qo'shilganda so'raladi), to'ldirilgan bo'lsa tekshiruv avvalgidek.
     * `birthDate` — ISO sana (yyyy-MM-dd). `grade` — sinf raqami (1..11), ixtiyoriy.
     *
     * <p>{@code teacher=true} (B52) — «Men o'qituvchiman» arizasi: tug'ilgan sana,
     * jins, tip va maskot kerak emas; hisob PENDING holatida ochiladi.
     */
    public record RegisterRequest(String username, String password, String gender,
                                  String archetype, String displayName,
                                  String firstName, String lastName, String birthDate,
                                  String region, String district, String school,
                                  String anonymousClientId, String mascot, Boolean teacher,
                                  Integer grade) {

        /** B34 dan oldingi shakl (sinfsiz): eski chaqiruvlar va sinovlar uchun. */
        public RegisterRequest(String username, String password, String gender,
                               String archetype, String displayName,
                               String firstName, String lastName, String birthDate,
                               String region, String district, String school,
                               String anonymousClientId, String mascot, Boolean teacher) {
            this(username, password, gender, archetype, displayName, firstName, lastName, birthDate,
                    region, district, school, anonymousClientId, mascot, teacher, null);
        }
    }

    /**
     * Ma'lumotlarni keyin to'ldirish (B34): hamma maydon ixtiyoriy; berilgani (bo'sh emasi)
     * tekshiriladi va saqlanadi, qolganlari o'zgarmaydi.
     */
    public record DetailsRequest(String firstName, String lastName, String birthDate,
                                 String region, String district, String school, Integer grade) {
    }

    public record LoginRequest(String username, String password) {
    }

    public record ProfileDto(String clientId, String displayName, int xp, int streakDays,
                             int level, String rankUz, String rankEmoji,
                             int xpIntoLevel, int xpForNext, String avatarGender,
                             String avatarArchetype, String rankRu, String mascot,
                             boolean detailsComplete, Integer grade) {

        /*
          Tip endi bazadan olinadi (V107), shuning uchun uni chaqiruvchi beradi:
          statik fabrika `AvatarService` ga o'zi murojaat qila olmaydi.
        */
        static ProfileDto from(LearnerProfile p, String archetype) {
            Levels.LevelInfo info = Levels.of(p.getXp());
            // Seriya — «tirik» qiymat: uzilgan seriyaning eski soni ko'rinmasin
            int streak = p.liveStreak(LocalDate.now(ZoneId.of("Asia/Tashkent")));
            return new ProfileDto(p.getClientId(), p.getDisplayName(), p.getXp(), streak,
                    info.level(), info.rankUz(), info.rankEmoji(), info.xpIntoLevel(),
                    info.xpForNext(), p.getAvatarGender(), archetype, info.rankRu(), p.getMascot(),
                    notBlank(p.getFirstName()) && notBlank(p.getLastName()), p.getGrade());
        }
    }

    private static boolean notBlank(String value) {
        return value != null && !value.isBlank();
    }

    /**
     * {@code role} — USER, TEACHER yoki ADMIN: interfeys o'qituvchi kabinetiga havolani shunga qarab ko'rsatadi.
     * {@code teacherStatus} — PENDING / APPROVED / REJECTED (B52); o'qituvchi arizasi bo'lmasa null.
     */
    public record AuthResponse(String token, String clientId, String username, ProfileDto profile,
                               String role, String teacherStatus) {
    }

    /*
      IP bo'yicha chegaralar. Maktab bitta tashqi IP orqali chiqadi (30 bola bir vaqtda
      kiradi), shuning uchun saxiy: maqsad — ommaviy terish, hisob yaratish va taxallus
      ro'yxatini yig'ishni to'xtatish.
     */
    private static final long WINDOW_MS = 10 * 60_000L;
    private static final int MAX_LOGIN_PER_IP = 200;
    private static final int MAX_REGISTER_PER_IP = 60;
    private static final int MAX_USERNAME_CHECKS_PER_IP = 600;

    private final AuthService authService;
    private final AvatarService avatarService;
    private final LoginThrottle loginThrottle;
    private final IpRateLimiter limiter;

    public AuthController(AuthService authService, AvatarService avatarService,
                          LoginThrottle loginThrottle, IpRateLimiter limiter) {
        this.authService = authService;
        this.avatarService = avatarService;
        this.loginThrottle = loginThrottle;
        this.limiter = limiter;
    }

    /**
     * Taxallus bandligini OLDINDAN tekshirish. Sababi: ro'yxatdan o'tish to'rt
     * qadamdan iborat, bandlik esa faqat oxirgi qadamda ma'lum bo'lardi — bola
     * hamma maydonlarni to'ldirib bo'lib, boshiga qaytishga majbur edi.
     * Endi birinchi qadamda darhol aytiladi.
     */
    @GetMapping("/username-available")
    public UsernameAvailability usernameAvailable(@RequestParam String username, HttpServletRequest http) {
        limiter.hit("username-check", IpRateLimiter.clientIp(http), MAX_USERNAME_CHECKS_PER_IP, WINDOW_MS);
        return authService.usernameAvailability(username);
    }

    public record UsernameAvailability(boolean valid, boolean available) {
    }

    @PostMapping("/register")
    public AuthResponse register(@RequestBody RegisterRequest request, HttpServletRequest http) {
        limiter.hit("register", IpRateLimiter.clientIp(http), MAX_REGISTER_PER_IP, WINDOW_MS);
        var result = authService.register(request, request.anonymousClientId());
        return new AuthResponse(result.token(), result.clientId(), request.username(),
                ProfileDto.from(result.profile(), avatarService.archetypeOf(result.profile())),
                result.role(), result.teacherStatus());
    }

    @PostMapping("/login")
    public AuthResponse login(@RequestBody LoginRequest request, HttpServletRequest http) {
        String ip = IpRateLimiter.clientIp(http);
        limiter.hit("login", ip, MAX_LOGIN_PER_IP, WINDOW_MS);
        loginThrottle.check(request.username(), ip);
        AuthService.AuthResult result;
        try {
            result = authService.login(request.username(), request.password());
        } catch (ResponseStatusException e) {
            // Faqat noto'g'ri taxallus/parol (401) sanaladi; 403/404 parol to'g'ri bo'lgandan keyin keladi
            if (e.getStatusCode().value() == HttpStatus.UNAUTHORIZED.value()) {
                loginThrottle.failed(request.username(), ip);
            }
            throw e;
        }
        loginThrottle.succeeded(request.username(), ip);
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

    /**
     * Ism, maktab, sinfni keyin to'ldirish (B34). Faqat o'z hisobi uchun — token shart
     * (SecurityConfig: {@code /api/auth/me/**}); begona profilga yozib bo'lmaydi.
     */
    @PatchMapping("/me/details")
    public AuthResponse updateDetails(@AuthenticationPrincipal AuthPrincipal principal,
                                      @RequestBody DetailsRequest request) {
        if (principal == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Avval tizimga kiring");
        }
        return response(authService.updateDetails(principal, request), authService.usernameOf(principal.userId()));
    }

    /**
     * Rad etilgan o'qituvchi arizasini qayta yuborish. Faqat o'z hisobi uchun — token shart
     * (SecurityConfig: {@code /api/auth/me/**}); rad etilmagan ariza uchun 409.
     */
    @PostMapping("/me/teacher-request")
    public AuthResponse reapplyTeacher(@AuthenticationPrincipal AuthPrincipal principal) {
        if (principal == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Avval tizimga kiring");
        }
        return response(authService.reapplyTeacher(principal), authService.usernameOf(principal.userId()));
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
