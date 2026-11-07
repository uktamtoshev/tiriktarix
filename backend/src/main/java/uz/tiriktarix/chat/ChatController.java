package uz.tiriktarix.chat;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.chat.ChatService.ChatAnswer;
import uz.tiriktarix.chat.ProbeService.ProbeQuestion;
import uz.tiriktarix.chat.ProbeService.ProbeResult;

/** M1. Buyuk ajdod bilan suhbat — mahsulot yadrosi. */
@RestController
@RequestMapping("/api/chat")
public class ChatController {

    public record ChatRequest(@NotBlank String clientId,
                              @NotBlank @Size(max = 500) String question) {
    }

    /** «Meni sinab ko'r» (B19): yangi savol so'rash. */
    public record ProbeStart(@NotBlank String clientId) {
    }

    /** Savolga javob: variant tartibi ({@code chosenIndex}) yoki erkin matn. */
    public record ProbeAnswer(@NotBlank String clientId, @NotNull Long probeId,
                              Integer chosenIndex, @Size(max = 300) String text) {
    }

    private final ChatService chatService;
    private final ProbeService probeService;

    public ChatController(ChatService chatService, ProbeService probeService) {
        this.chatService = chatService;
        this.probeService = probeService;
    }

    @PostMapping("/{heroSlug}")
    public ChatAnswer ask(@PathVariable String heroSlug, @Valid @RequestBody ChatRequest request) {
        return chatService.ask(heroSlug, request.clientId(), request.question());
    }

    /**
     * Hisobga bog'langan profilning probasini faqat egasi boshqaradi (clientId reytingda
     * ochiq). Mehmon profil clientId bo'yicha ochiq.
     */
    @PostMapping("/{heroSlug}/probe")
    public ProbeQuestion probe(@PathVariable String heroSlug, @Valid @RequestBody ProbeStart request,
                               @AuthenticationPrincipal AuthPrincipal principal) {
        probeService.requireOwnerIfLinked(request.clientId(), principal == null ? null : principal.clientId());
        return probeService.next(heroSlug, request.clientId());
    }

    @PostMapping("/{heroSlug}/probe/answer")
    public ProbeResult probeAnswer(@PathVariable String heroSlug, @Valid @RequestBody ProbeAnswer request,
                                   @AuthenticationPrincipal AuthPrincipal principal) {
        probeService.requireOwnerIfLinked(request.clientId(), principal == null ? null : principal.clientId());
        return probeService.answer(heroSlug, request.clientId(), request.probeId(),
                request.chosenIndex(), request.text());
    }
}
