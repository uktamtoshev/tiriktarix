package uz.tiriktarix.kimbu;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.config.IpRateLimiter;

/**
 * «Kim bu?» kun jumbog'i (B47). Ochiq: mehmon clientId bo'yicha o'ynaydi, Bearer ixtiyoriy;
 * hisobga bog'langan profilni faqat egasi o'qiydi/o'ynaydi (403).
 */
@RestController
@RequestMapping("/api/kimbu")
public class KimBuController {

    public record GuessRequest(@NotBlank @Size(max = 64) String clientId,
                               @NotBlank @Size(max = 10) String date,
                               @NotBlank @Size(max = 120) String slug) {
    }

    /** Tanlovlar: IP uchun 10 daqiqada (maktab bitta IP orqali chiqadi — saxiy chegara). */
    static final int MAX_GUESSES_PER_WINDOW = 600;
    static final long GUESS_WINDOW_MS = 10 * 60_000L;

    private final KimBuService service;
    private final IpRateLimiter limiter;

    public KimBuController(KimBuService service, IpRateLimiter limiter) {
        this.service = service;
        this.limiter = limiter;
    }

    @GetMapping("/today")
    public KimBu.DayState today(@RequestParam @Size(max = 64) String clientId,
                                @AuthenticationPrincipal AuthPrincipal principal) {
        return service.today(clientId, principal == null ? null : principal.clientId());
    }

    /** Portret ishorasi → fayl yo'li (faqat Next marshruti chaqiradi). */
    @GetMapping("/portrait/{ref}")
    public java.util.Map<String, String> portrait(@org.springframework.web.bind.annotation.PathVariable @Size(max = 64) String ref) {
        String url = service.resolvePortrait(ref).orElseThrow(() ->
                new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND));
        return java.util.Map.of("url", url);
    }

    @PostMapping("/guess")
    public KimBu.DayState guess(@Valid @RequestBody GuessRequest request,
                                @AuthenticationPrincipal AuthPrincipal principal,
                                HttpServletRequest http) {
        limiter.hit("kimbu-guess", IpRateLimiter.clientIp(http), MAX_GUESSES_PER_WINDOW, GUESS_WINDOW_MS);
        return service.guess(request.clientId(), principal == null ? null : principal.clientId(),
                request.date(), request.slug());
    }
}
