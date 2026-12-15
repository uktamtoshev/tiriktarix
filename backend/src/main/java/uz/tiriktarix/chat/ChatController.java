package uz.tiriktarix.chat;

import jakarta.servlet.http.HttpServletRequest;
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
import uz.tiriktarix.config.IpRateLimiter;

/** M1. Buyuk ajdod bilan suhbat — mahsulot yadrosi. */
@RestController
@RequestMapping("/api/chat")
public class ChatController {

    public record ChatRequest(@NotBlank @Size(max = 64) String clientId,
                              @NotBlank @Size(max = 500) String question,
                              @Size(max = 8) String lang) {
        public ChatRequest(String clientId, String question) {
            this(clientId, question, null);
        }

        boolean english() {
            return "en".equalsIgnoreCase(lang);
        }
    }

    /** «Meni sinab ko'r» (B19): yangi savol so'rash. */
    public record ProbeStart(@NotBlank @Size(max = 64) String clientId) {
    }

    /** Savolga javob: variant tartibi ({@code chosenIndex}) yoki erkin matn. */
    public record ProbeAnswer(@NotBlank @Size(max = 64) String clientId, @NotNull Long probeId,
                              Integer chosenIndex, @Size(max = 300) String text) {
    }

    /** Suhbat (pullik LLM): IP uchun 10 daqiqada — maktab bitta IP orqali chiqadi, saxiy. */
    static final int MAX_CHAT_PER_IP = 300;
    /** Bitta bola (clientId) uchun 10 daqiqada — tirik suhbatga yetarli, skriptga emas. */
    static final int MAX_CHAT_PER_CLIENT = 40;
    static final long CHAT_WINDOW_MS = 10 * 60_000L;

    private final ChatService chatService;
    private final ProbeService probeService;
    private final IpRateLimiter limiter;

    public ChatController(ChatService chatService, ProbeService probeService, IpRateLimiter limiter) {
        this.chatService = chatService;
        this.probeService = probeService;
        this.limiter = limiter;
    }

    /**
     * Savol. Hisobga bog'langan profil nomidan faqat egasi so'raydi (suhbat fakti albom va
     * topshiriqlarga ta'sir qiladi); mehmon — clientId bo'yicha. Pullik LLM — tezlik chegarasi.
     */
    @PostMapping("/{heroSlug}")
    public ChatAnswer ask(@PathVariable String heroSlug, @Valid @RequestBody ChatRequest request,
                          @AuthenticationPrincipal AuthPrincipal principal, HttpServletRequest http) {
        probeService.requireOwnerIfLinked(request.clientId(), principal == null ? null : principal.clientId());
        limiter.hit("chat", IpRateLimiter.clientIp(http), MAX_CHAT_PER_IP, CHAT_WINDOW_MS);
        limiter.hit("chat-client", request.clientId(), MAX_CHAT_PER_CLIENT, CHAT_WINDOW_MS);
        return chatService.ask(heroSlug, request.clientId(), request.question(), request.english());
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
