package uz.tiriktarix.pair;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.pair.PairStreakService.PairState;

/**
 * «Juft seriya» (B89). Yo'l /api/classroom/** ostida — kirish talab qilinadi (SecurityConfig).
 * O'quvchi faqat token bo'yicha aniqlanadi: tanada clientId qabul qilinmaydi.
 * Har bir javob — kartaning to'liq holati ({@link PairState}).
 */
@RestController
@RequestMapping("/api/classroom/pair")
public class PairStreakController {

    public record InviteRequest(Long profileId) {
    }

    private final PairStreakService service;

    public PairStreakController(PairStreakService service) {
        this.service = service;
    }

    @GetMapping
    public PairState state(@AuthenticationPrincipal AuthPrincipal pupil) {
        return service.state(pupil);
    }

    @PostMapping("/invite")
    public PairState invite(@AuthenticationPrincipal AuthPrincipal pupil, @RequestBody(required = false) InviteRequest request) {
        if (request == null || request.profileId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Sinfdosh tanlanmagan");
        }
        return service.invite(pupil, request.profileId());
    }

    @PostMapping("/invites/{id}/accept")
    public PairState accept(@AuthenticationPrincipal AuthPrincipal pupil, @PathVariable Long id) {
        return service.accept(pupil, id);
    }

    @PostMapping("/invites/{id}/decline")
    public PairState decline(@AuthenticationPrincipal AuthPrincipal pupil, @PathVariable Long id) {
        return service.decline(pupil, id);
    }

    @PostMapping("/invites/{id}/cancel")
    public PairState cancel(@AuthenticationPrincipal AuthPrincipal pupil, @PathVariable Long id) {
        return service.cancel(pupil, id);
    }

    @PostMapping("/nudge")
    public PairState nudge(@AuthenticationPrincipal AuthPrincipal pupil) {
        return service.nudge(pupil);
    }

    @DeleteMapping
    public PairState end(@AuthenticationPrincipal AuthPrincipal pupil) {
        return service.end(pupil);
    }
}
