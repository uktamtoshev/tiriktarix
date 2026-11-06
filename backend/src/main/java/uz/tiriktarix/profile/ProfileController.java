package uz.tiriktarix.profile;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.chat.ConversationRepository;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    public record ProfileDto(String clientId, int xp, int streakDays, int level,
                             String rankUz, String rankEmoji, int xpIntoLevel, int xpForNext,
                             boolean activeToday, String rankRu, String mascot) {

        private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");

        static ProfileDto from(LearnerProfile p) {
            Levels.LevelInfo info = Levels.of(p.getXp());
            boolean activeToday = LocalDate.now(TASHKENT).equals(p.getLastActiveDate());
            return new ProfileDto(p.getClientId(), p.getXp(), p.getStreakDays(), info.level(),
                    info.rankUz(), info.rankEmoji(), info.xpIntoLevel(), info.xpForNext(),
                    activeToday, info.rankRu(), p.getMascot());
        }
    }

    /** Yutuqlar sahifasi uchun kengaytirilgan statistika. */
    public record StatsDto(ProfileDto profile, int totalQuizzes, int perfectQuizzes,
                           int totalCorrect, int totalQuestions, long conversations,
                           long heroesTalked, List<AchievementService.Achievement> achievements) {
    }

    private final ProfileService profileService;
    private final QuizResultRepository quizResultRepository;
    private final ConversationRepository conversationRepository;
    private final AchievementService achievementService;
    private final ProgressSummaryService progressSummaryService;

    public ProfileController(ProfileService profileService,
                             QuizResultRepository quizResultRepository,
                             ConversationRepository conversationRepository,
                             AchievementService achievementService,
                             ProgressSummaryService progressSummaryService) {
        this.profileService = profileService;
        this.quizResultRepository = quizResultRepository;
        this.conversationRepository = conversationRepository;
        this.achievementService = achievementService;
        this.progressSummaryService = progressSummaryService;
    }

    @GetMapping("/{clientId}")
    public ProfileDto get(@PathVariable String clientId) {
        return ProfileDto.from(profileService.getOrCreate(clientId));
    }

    @GetMapping("/{clientId}/stats")
    public StatsDto stats(@PathVariable String clientId) {
        LearnerProfile profile = profileService.getOrCreate(clientId);
        List<QuizResult> results = quizResultRepository.findByProfileIdOrderByCreatedAtDesc(profile.getId());
        int correct = results.stream().mapToInt(QuizResult::getScore).sum();

        // Yutuq ko'rsatkichlari bir joyda hisoblanadi (o'qituvchi hisoboti ham shu usulni ishlatadi)
        AchievementService.Inputs inputs = achievementService.inputsFor(profile, results,
                conversationRepository.findByClientId(clientId));
        List<AchievementService.Achievement> achievements = achievementService.compute(inputs);

        return new StatsDto(ProfileDto.from(profile), results.size(), inputs.perfectQuizzes(), correct,
                inputs.totalQuestions(), inputs.conversations(), inputs.heroesTalked(), achievements);
    }

    /**
     * Katalog kartalaridagi progress: davr/ajdod bo'yicha eng yaxshi natija,
     * suhbat fakti va ko'rilgan filmlar.
     *
     * <p>Himoya: hisobga bog'langan profilni (userId bor) faqat egasi o'qiydi —
     * clientId reytingda ochiq ko'rinadi, shuning uchun u o'zi ruxsat bermaydi.
     * Mehmon (hisobsiz) profil clientId bo'yicha ochiq qoladi. GET hech narsa
     * yaratmaydi: profil yo'q bo'lsa bo'sh surat qaytadi.
     */
    @GetMapping("/{clientId}/progress-summary")
    public ProgressSummaryService.Summary progressSummary(@PathVariable String clientId,
                                                          @AuthenticationPrincipal AuthPrincipal principal) {
        Optional<LearnerProfile> found = profileService.find(clientId);
        if (found.isEmpty()) {
            return ProgressSummaryService.empty();
        }
        LearnerProfile profile = found.get();
        if (profile.getUserId() != null && (principal == null || !clientId.equals(principal.clientId()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bu profil sizniki emas");
        }
        return progressSummaryService.summaryOf(profile);
    }
}
