package uz.tiriktarix.parent;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.config.IpRateLimiter;
import uz.tiriktarix.parent.ParentLinkService.LinkState;
import uz.tiriktarix.parent.ParentLinkService.ParentCard;

/**
 * «Ota-onamga ko'rsat» (B50).
 *
 * <p>{@code /api/me/parent-link} — o'quvchining o'z havolasi (SecurityConfig da
 * {@code /api/me/**} kirish talab qiladi; o'quvchi faqat token bo'yicha aniqlanadi).
 * {@code /api/parent/{token}} — ochiq: Authorization o'qilmaydi, tokenlarni terib chiqish
 * {@link IpRateLimiter} bilan cheklanadi (faqat 404 lar sanaladi, GuestAssignmentController kabi).
 */
@RestController
public class ParentLinkController {

    /** Topilmagan tokenlar: IP uchun 10 daqiqada shuncha xato. */
    static final int MAX_MISSES = 30;
    static final long MISS_WINDOW_MS = 10 * 60_000L;
    private static final String MISS_BUCKET = "parent-miss";

    /** Tana ixtiyoriy; {@code rotate} null — false. */
    public record CreateRequest(Boolean rotate) {
    }

    private final ParentLinkService service;
    private final IpRateLimiter limiter;

    public ParentLinkController(ParentLinkService service, IpRateLimiter limiter) {
        this.service = service;
        this.limiter = limiter;
    }

    @GetMapping("/api/me/parent-link")
    public LinkState mine(@AuthenticationPrincipal AuthPrincipal pupil) {
        return service.mine(pupil);
    }

    @PostMapping("/api/me/parent-link")
    public LinkState create(@AuthenticationPrincipal AuthPrincipal pupil,
                            @RequestBody(required = false) CreateRequest request) {
        boolean rotate = request != null && Boolean.TRUE.equals(request.rotate());
        return service.create(pupil, rotate);
    }

    @DeleteMapping("/api/me/parent-link")
    public LinkState revoke(@AuthenticationPrincipal AuthPrincipal pupil) {
        return service.revoke(pupil);
    }

    /** Ota-ona kartasi. Kesh, qidiruv tizimi va Referer — hammasi o'chiq. */
    @GetMapping("/api/parent/{token}")
    public ResponseEntity<ParentCard> card(@PathVariable String token,
                                           @RequestParam(name = "preview", required = false) String preview,
                                           HttpServletRequest http) {
        String ip = IpRateLimiter.clientIp(http);
        limiter.ensureBelow(MISS_BUCKET, ip, MAX_MISSES, MISS_WINDOW_MS);
        ParentCard card;
        try {
            card = service.card(token, isPreview(preview));
        } catch (ResponseStatusException e) {
            if (e.getStatusCode().value() == 404) {
                limiter.record(MISS_BUCKET, ip, MISS_WINDOW_MS);
            }
            throw e;
        }
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .header("X-Robots-Tag", "noindex, nofollow")
                .header("Referrer-Policy", "no-referrer")
                .body(card);
    }

    /** {@code ?preview=1} (yoki true) — bolaning o'zi ko'ryapti, hisoblagich oshmaydi. */
    static boolean isPreview(String value) {
        return value != null && ("1".equals(value.trim()) || "true".equalsIgnoreCase(value.trim()));
    }
}
