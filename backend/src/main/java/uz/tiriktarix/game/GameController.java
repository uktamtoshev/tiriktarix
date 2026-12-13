package uz.tiriktarix.game;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.config.IpRateLimiter;
import uz.tiriktarix.game.GameRound.Answer;
import uz.tiriktarix.game.GameRound.Check;
import uz.tiriktarix.game.GameRound.GameKind;
import uz.tiriktarix.game.GameRound.GameResult;
import uz.tiriktarix.game.GameRound.RoundDto;
import uz.tiriktarix.profile.ProfileService;

/** O'yin shablonlari (B73): raund olish, javobni tekshirish, natijani yuborish. Ochiq (kirishsiz). */
@RestController
@RequestMapping("/api/games")
public class GameController {

    public record CheckRequest(@NotBlank String roundId, @NotBlank String itemId, String value,
                               boolean reveal) {
    }

    public record SubmitRequest(@NotBlank @Size(max = 64) String clientId, @NotBlank String roundId,
                                @Size(max = GameService.MAX_ANSWERS) List<Answer> answers) {
    }

    /** Yangi raund so'rash: IP uchun 10 daqiqada (maktab bitta IP orqali chiqadi — saxiy chegara). */
    static final int MAX_ROUNDS_PER_WINDOW = 300;
    static final long ROUND_WINDOW_MS = 10 * 60_000L;

    private final GameService gameService;
    private final IpRateLimiter limiter;
    private final ProfileService profileService;

    public GameController(GameService gameService, IpRateLimiter limiter, ProfileService profileService) {
        this.gameService = gameService;
        this.limiter = limiter;
        this.profileService = profileService;
    }

    @GetMapping("/{kind}")
    public RoundDto round(@PathVariable String kind,
                          @RequestParam(required = false, defaultValue = "all") String era,
                          @RequestParam(required = false, defaultValue = "hero") String mode,
                          HttpServletRequest http) {
        limiter.hit("game-round", IpRateLimiter.clientIp(http), MAX_ROUNDS_PER_WINDOW, ROUND_WINDOW_MS);
        return gameService.round(kindOf(kind), era, mode);
    }

    @PostMapping("/{kind}/check")
    public Check check(@PathVariable String kind, @Valid @RequestBody CheckRequest request) {
        return gameService.check(kindOf(kind), request.roundId(), request.itemId(), request.value(),
                request.reveal());
    }

    @PostMapping("/{kind}/submit")
    public GameResult submit(@PathVariable String kind, @Valid @RequestBody SubmitRequest request,
                             @AuthenticationPrincipal AuthPrincipal principal) {
        // Hisobga bog'langan profilga natijani faqat egasi yozadi (clientId reytingda ko'rinishi mumkin)
        profileService.requireOwnerIfLinked(request.clientId(), principal == null ? null : principal.clientId());
        return gameService.submit(kindOf(kind), request.clientId(), request.roundId(), request.answers());
    }

    private static GameKind kindOf(String code) {
        return GameKind.fromCode(code)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bunday o'yin yo'q"));
    }
}
