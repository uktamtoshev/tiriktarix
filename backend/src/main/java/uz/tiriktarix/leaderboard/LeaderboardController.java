package uz.tiriktarix.leaderboard;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.leaderboard.LeaderboardService.ClassPageDto;
import uz.tiriktarix.leaderboard.LeaderboardService.PageDto;
import uz.tiriktarix.leaderboard.LeaderboardService.Period;

/**
 * Reyting jadvali — ochiq API.
 *
 * Admin panelidagi ro'yxatdan farqi: bu yerda shaxsiy ma'lumot chiqmaydi
 * (ro'yxatdan o'tmagan bola «Mehmon-XXXX» sifatida ko'rinadi) va avtorizatsiya
 * talab qilinmaydi.
 */
@RestController
@RequestMapping("/api/leaderboard")
public class LeaderboardController {

    private final LeaderboardService leaderboardService;

    public LeaderboardController(LeaderboardService leaderboardService) {
        this.leaderboardService = leaderboardService;
    }

    /**
     * @param period  ALL — jami XP, MONTH/WEEK — shu oraliqda yig'ilgani
     * @param clientId so'rovchi — o'z qatorini ajratib ko'rsatish uchun (ixtiyoriy)
     */
    @GetMapping
    public PageDto page(@RequestParam(defaultValue = "ALL") Period period,
                        @RequestParam(defaultValue = "0") int page,
                        @RequestParam(defaultValue = "50") int size,
                        @RequestParam(required = false) String clientId) {
        return leaderboardService.page(period, page, size, clientId);
    }

    /**
     * «Sinfim» reytingi: so'rovchining sinfdoshlari, uning o'rni va haftalik podium.
     * Sinfda bo'lmagan o'quvchi — 200 va bo'sh tana (mijoz kirish formasini ko'rsatadi).
     *
     * <p>Himoya: so'rovchi faqat tokendan aniqlanadi (clientId reytingda ochiq, shuning
     * uchun so'rov parametriga ishonib bo'lmaydi); token yo'q — 401. Sinfdoshlarning
     * clientId si javobda bo'sh qoldiriladi, faqat «men» qatorida bor.
     */
    @GetMapping("/class")
    public ClassPageDto classPage(@RequestParam(defaultValue = "WEEK") Period period,
                                  @AuthenticationPrincipal AuthPrincipal principal) {
        if (principal == null || principal.clientId() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Kirish kerak");
        }
        return leaderboardService.classPage(period, principal.clientId());
    }
}
