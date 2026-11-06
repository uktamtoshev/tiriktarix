package uz.tiriktarix.notification;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import uz.tiriktarix.auth.AuthPrincipal;

/**
 * Qo'ng'iroqcha (B29). Kirgan hisob talab qilinadi ({@code /api/me/**}, SecurityConfig):
 * o'quvchi o'z profilining, o'qituvchi/admin o'z hisobining bildirishnomalarini ko'radi.
 */
@RestController
@RequestMapping("/api/me/notifications")
public class NotificationController {

    /** {@code ids} yo'q (null) — hammasi o'qildi. */
    public record SeenRequest(List<Long> ids) {
    }

    private final NotificationService service;

    public NotificationController(NotificationService service) {
        this.service = service;
    }

    @GetMapping
    public NotificationService.Feed feed(@AuthenticationPrincipal AuthPrincipal principal,
                                         @RequestParam(defaultValue = "30") int limit) {
        return service.feed(principal, limit);
    }

    /** Arzon so'rov: mijoz uni har 2 daqiqada, faqat ochiq varaqdan chaqiradi. */
    @GetMapping("/count")
    public NotificationService.UnreadCount count(@AuthenticationPrincipal AuthPrincipal principal) {
        return service.unread(principal);
    }

    @PostMapping("/seen")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void seen(@AuthenticationPrincipal AuthPrincipal principal,
                     @RequestBody(required = false) SeenRequest request) {
        service.seen(principal, request == null ? null : request.ids());
    }
}
