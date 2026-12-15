package uz.tiriktarix.duel;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.duel.DuelService.DuelStateDto;
import uz.tiriktarix.profile.ProfileService;

/**
 * Bellashuv API.
 *
 * Har bir javob — bitta va o'sha `DuelStateDto`: unda so'rovchining O'Z savoli,
 * ikkala tomonning hisobi va qolgan vaqt bo'ladi. Raqibning savoli hech qaysi
 * javobga tushmaydi — bu shu bo'limning asosiy qoidasi.
 */
@RestController
@RequestMapping("/api/duel")
public class DuelController {

    public record CreateRequest(@NotBlank String clientId, String nickname, @NotBlank String scope) {
    }

    public record JoinRequest(@NotBlank String clientId, String nickname, @NotBlank String scope) {
    }

    public record ActorRequest(@NotBlank String clientId) {
    }

    public record AnswerRequest(@NotBlank String clientId, @NotNull Long questionId, int chosenIndex) {
    }

    public record BotRequest(@NotBlank String clientId, String nickname, @NotBlank String scope,
                             @NotNull DuelService.BotLevel level) {
    }

    private final DuelService duelService;
    private final ProfileService profileService;

    public DuelController(DuelService duelService, ProfileService profileService) {
        this.duelService = duelService;
        this.profileService = profileService;
    }

    /**
     * Hisobga bog'langan profil nomidan faqat uning egasi o'ynaydi (boshqa clientId yo'llari kabi):
     * aks holda begona odam bolaning reytingini o'zgartirib, xonasini yopib, javoblarini yozardi.
     */
    private String owned(String clientId, AuthPrincipal principal) {
        profileService.requireOwnerIfLinked(clientId, principal == null ? null : principal.clientId());
        return clientId;
    }

    // ============================== Navbat (reyting) ==============================

    /** «O'ynash»: navbatga tushish. Server reytingi yaqin raqibni o'zi topadi. */
    @PostMapping("/queue")
    public DuelService.QueueStateDto enqueue(@AuthenticationPrincipal AuthPrincipal principal, @Valid @RequestBody CreateRequest request) {
        return duelService.enqueue(owned(request.clientId(), principal), request.nickname(), request.scope());
    }

    /** Navbat holati: hali qidirilmoqdami yoki raqib topildimi (kod bilan). */
    @GetMapping("/queue")
    public DuelService.QueueStateDto queueState(@AuthenticationPrincipal AuthPrincipal principal, @RequestParam String clientId) {
        return duelService.queueState(owned(clientId, principal));
    }

    /** Navbatdan chiqish. */
    @DeleteMapping("/queue")
    public void dequeue(@AuthenticationPrincipal AuthPrincipal principal, @RequestParam String clientId) {
        duelService.dequeue(owned(clientId, principal));
    }

    /** Xona ochish. Javobdagi `code` — raqibga aytiladigan to'rt xonali kod. */
    @PostMapping
    public DuelStateDto create(@AuthenticationPrincipal AuthPrincipal principal, @Valid @RequestBody CreateRequest request) {
        return duelService.create(owned(request.clientId(), principal), request.nickname(), request.scope());
    }

    /** Ilvirs bilan mashq jangi: darhol boshlanadi, reytingga yozilmaydi. */
    @PostMapping("/bot")
    public DuelStateDto createBot(@AuthenticationPrincipal AuthPrincipal principal, @Valid @RequestBody BotRequest request) {
        return duelService.createBot(owned(request.clientId(), principal), request.nickname(), request.scope(),
                request.level());
    }

    /** Kod bo'yicha qo'shilish. Mavzu o'z tanlovi — chaqiruvchinikidan farq qilishi mumkin. */
    @PostMapping("/{code}/join")
    public DuelStateDto join(@AuthenticationPrincipal AuthPrincipal principal, @PathVariable String code, @Valid @RequestBody JoinRequest request) {
        return duelService.join(code, owned(request.clientId(), principal), request.nickname(), request.scope());
    }

    /** Startni xona egasi beradi. */
    @PostMapping("/{code}/start")
    public DuelStateDto start(@AuthenticationPrincipal AuthPrincipal principal, @PathVariable String code, @Valid @RequestBody ActorRequest request) {
        return duelService.start(code, owned(request.clientId(), principal));
    }

    /** Holat: hisob, qolgan vaqt va so'rovchining joriy savoli. */
    @GetMapping("/{code}")
    public DuelStateDto state(@AuthenticationPrincipal AuthPrincipal principal, @PathVariable String code, @RequestParam String clientId) {
        return duelService.state(code, owned(clientId, principal));
    }

    /** Javob berish. To'g'riligini server tekshiradi. */
    @PostMapping("/{code}/answer")
    public DuelStateDto answer(@AuthenticationPrincipal AuthPrincipal principal, @PathVariable String code, @Valid @RequestBody AnswerRequest request) {
        return duelService.answer(code, owned(request.clientId(), principal), request.questionId(), request.chosenIndex());
    }

    /** Xonani tark etish. */
    @DeleteMapping("/{code}")
    public void leave(@AuthenticationPrincipal AuthPrincipal principal, @PathVariable String code, @RequestParam String clientId) {
        duelService.leave(code, owned(clientId, principal));
    }
}
