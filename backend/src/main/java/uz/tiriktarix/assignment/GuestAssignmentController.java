package uz.tiriktarix.assignment;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.config.IpRateLimiter;

/**
 * Kirishsiz qisqa havola (B77): {@code /api/v/K7P3}. Hisob shart emas — SecurityConfig da
 * {@code anyRequest().permitAll()}. Authorization sarlavhasi ixtiyoriy: JwtAuthFilter uni
 * o'qisa, {@code principal} to'ladi (kirgan o'quvchi ism so'ralmaydi), aks holda null.
 */
@RestController
@RequestMapping("/api/v")
public class GuestAssignmentController {

    /** Topilmagan/yopiq kodni terish: IP uchun 10 daqiqada shuncha xato. */
    static final int MAX_MISSES = 30;
    static final long MISS_WINDOW_MS = 10 * 60_000L;
    /** Natija yuborish: IP uchun soatiga (maktab bitta IP orqali chiqadi — saxiy). */
    static final int MAX_SUBMITS = 150;
    static final long SUBMIT_WINDOW_MS = 60 * 60_000L;

    private final GuestAssignmentService service;
    private final IpRateLimiter limiter;

    public GuestAssignmentController(GuestAssignmentService service, IpRateLimiter limiter) {
        this.service = service;
        this.limiter = limiter;
    }

    /** Topshiriq va savollar (to'g'ri javobsiz). Noma'lum kod — 404, yopilgan — 410. */
    @GetMapping("/{code}")
    public GuestAssignmentService.GuestAssignmentView open(@PathVariable String code,
                                                           @AuthenticationPrincipal AuthPrincipal principal,
                                                           HttpServletRequest http) {
        String ip = IpRateLimiter.clientIp(http);
        // Kodlarni terib chiqishdan himoya: faqat xatolar sanaladi (404/410)
        limiter.ensureBelow("v-miss", ip, MAX_MISSES, MISS_WINDOW_MS);
        try {
            return service.open(code, principal);
        } catch (ResponseStatusException e) {
            if (e.getStatusCode().value() == 404 || e.getStatusCode().value() == 410) {
                limiter.record("v-miss", ip, MISS_WINDOW_MS);
            }
            throw e;
        }
    }

    @PostMapping("/{code}/submit")
    public GuestAssignmentService.GuestSubmitResult submit(
            @PathVariable String code,
            @RequestBody(required = false) GuestAssignmentService.SubmitRequest request,
            @AuthenticationPrincipal AuthPrincipal principal,
            HttpServletRequest http) {
        String ip = IpRateLimiter.clientIp(http);
        limiter.ensureBelow("v-miss", ip, MAX_MISSES, MISS_WINDOW_MS);
        limiter.hit("v-submit", ip, MAX_SUBMITS, SUBMIT_WINDOW_MS);
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "So'rov bo'sh");
        }
        return service.submit(code, request, principal);
    }
}
