package uz.tiriktarix.profile;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.chat.ConversationRepository;
import uz.tiriktarix.classroom.TeacherAwardService;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    public record ProfileDto(String clientId, int xp, int streakDays, int level,
                             String rankUz, String rankEmoji, int xpIntoLevel, int xpForNext,
                             boolean activeToday, String rankRu, String mascot,
                             boolean streakAtRisk, int streakShields, boolean shieldUsedToday,
                             int pendingMilestone, List<Boolean> weekDays,
                             /** Ochilmagan o'qituvchi xatlari (B30) — sarlavhadagi konvert; statik fabrika 0 beradi. */
                             long unseenAwards,
                             /** Sinf raqami (V350, B34); begonaga ko'rsatilmaydi. */
                             Integer grade) {

        private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");

        static ProfileDto from(LearnerProfile p) {
            return from(p, LocalDate.now(TASHKENT));
        }

        /** Hafta tarixisiz: faqat bugun (oxirgi faollik sanasidan) belgilanadi. */
        static ProfileDto from(LearnerProfile p, LocalDate today) {
            return from(p, today, onlyToday(today.equals(p.getLastActiveDate())));
        }

        /** 7 ta qiymat: avvalgi 6 kun noma'lum (false), oxirgisi — bugun. */
        static List<Boolean> onlyToday(boolean activeToday) {
            return List.of(false, false, false, false, false, false, activeToday);
        }

        /**
         * Bugungi sana tashqaridan beriladi — sinov soatga bog'lanib qolmasin.
         * «Seriya xavf ostida»: kecha faol edi, bugun hali yo'q. Serverda
         * streakDays keyingi touch() gacha nolga tushmaydi, shuning uchun
         * kechadan oldingi sanada seriya allaqachon uzilgan va xavf haqida
         * gapirish noto'g'ri bo'lardi. Seriya ham «tirik» qiymat (LearnerProfile.liveStreak):
         * uzilgan seriyaning eski soni maskot, profil va reytingda ko'rinmasin.
         */
        static ProfileDto from(LearnerProfile p, LocalDate today, List<Boolean> weekDays) {
            Levels.LevelInfo info = Levels.of(p.getXp());
            boolean activeToday = today.equals(p.getLastActiveDate());
            int streak = p.liveStreak(today);
            boolean streakAtRisk = p.streakAtRisk(today);
            return new ProfileDto(p.getClientId(), p.getXp(), streak, info.level(),
                    info.rankUz(), info.rankEmoji(), info.xpIntoLevel(), info.xpForNext(),
                    activeToday, info.rankRu(), p.getMascot(), streakAtRisk,
                    p.getStreakShields(), p.shieldUsedToday(today), p.pendingMilestone(), weekDays, 0L,
                    p.getGrade());
        }

        /**
         * Begonaga ko'rinadigan shakl: reytingda baribir ochiq ko'rsatkichlar (XP, daraja, seriya)
         * qoladi; qalqon, bosqich, hafta doiralari va o'qituvchi xatlari (sinfda ekanini bildiradi) yo'q.
         */
        ProfileDto publicView() {
            return new ProfileDto(clientId, xp, streakDays, level, rankUz, rankEmoji, xpIntoLevel, xpForNext,
                    activeToday, rankRu, mascot, streakAtRisk, 0, false, 0, onlyToday(false), 0L, null);
        }

        ProfileDto withUnseenAwards(long unseen) {
            return new ProfileDto(clientId, xp, streakDays, level, rankUz, rankEmoji, xpIntoLevel, xpForNext,
                    activeToday, rankRu, mascot, streakAtRisk, streakShields, shieldUsedToday,
                    pendingMilestone, weekDays, unseen, grade);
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
    private final DailyQuestService dailyQuestService;
    private final NextStepsService nextStepsService;
    /** O'qituvchi maqtovlari (B30); null bo'lsa (eski sinovlar) maqtov endpointlari bo'sh ishlaydi. */
    private final TeacherAwardService teacherAwardService;

    /** Maqtovsiz shakl: eski sinovlar uchun. */
    public ProfileController(ProfileService profileService,
                             QuizResultRepository quizResultRepository,
                             ConversationRepository conversationRepository,
                             AchievementService achievementService,
                             ProgressSummaryService progressSummaryService,
                             DailyQuestService dailyQuestService,
                             NextStepsService nextStepsService) {
        this(profileService, quizResultRepository, conversationRepository, achievementService,
                progressSummaryService, dailyQuestService, nextStepsService, null);
    }

    @Autowired
    public ProfileController(ProfileService profileService,
                             QuizResultRepository quizResultRepository,
                             ConversationRepository conversationRepository,
                             AchievementService achievementService,
                             ProgressSummaryService progressSummaryService,
                             DailyQuestService dailyQuestService,
                             NextStepsService nextStepsService,
                             TeacherAwardService teacherAwardService) {
        this.teacherAwardService = teacherAwardService;
        this.profileService = profileService;
        this.quizResultRepository = quizResultRepository;
        this.conversationRepository = conversationRepository;
        this.achievementService = achievementService;
        this.progressSummaryService = progressSummaryService;
        this.dailyQuestService = dailyQuestService;
        this.nextStepsService = nextStepsService;
    }

    /**
     * Profil. Hisobga bog'langan profilni egasidan boshqaga faqat ochiq (reytingdagi)
     * ko'rsatkichlar beriladi: clientId reytingda hammaga ko'rinadi, shuning uchun u
     * shaxsiy ma'lumotga (sinfdaligi, faollik jadvali) ruxsat bermaydi.
     */
    @GetMapping("/{clientId}")
    public ProfileDto get(@PathVariable String clientId, @AuthenticationPrincipal AuthPrincipal principal) {
        LearnerProfile profile = profileService.getOrCreate(clientId);
        return isOwnerOrGuest(profile, clientId, principal) ? dtoOf(profile) : publicDtoOf(profile);
    }

    private static boolean isOwnerOrGuest(LearnerProfile profile, String clientId, AuthPrincipal principal) {
        return profile.getUserId() == null || (principal != null && clientId.equals(principal.clientId()));
    }

    private ProfileDto publicDtoOf(LearnerProfile profile) {
        return ProfileDto.from(profile, LocalDate.now(ZoneId.of("Asia/Tashkent"))).publicView();
    }

    /** Profil + haftalik doiralar (oxirgi 7 kun, Toshkent). */
    private ProfileDto dtoOf(LearnerProfile profile) {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Tashkent"));
        List<Boolean> week = profileService.weekDays(profile, today);
        ProfileDto dto = ProfileDto.from(profile, today, week == null ? ProfileDto.onlyToday(false) : week);
        return teacherAwardService == null ? dto : dto.withUnseenAwards(teacherAwardService.unseenCount(profile));
    }

    /** Milestone-seen so'rovi: bola ko'rgan bosqich. */
    public record MilestoneSeen(int milestone) {
    }

    /**
     * Bosqich bayrami ko'rildi: ekran shu bosqich uchun qayta chiqmaydi. Egalik tekshiruvi
     * boshqa yozuvchi endpointlar bilan bir xil; profil yo'q bo'lsa — 404 (yaratilmaydi).
     */
    @PostMapping("/{clientId}/milestone-seen")
    public ProfileDto milestoneSeen(@PathVariable String clientId,
                                    @RequestBody MilestoneSeen body,
                                    @AuthenticationPrincipal AuthPrincipal principal) {
        LearnerProfile profile = profileService.find(clientId).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profil topilmadi"));
        requireOwnerIfLinked(profile, clientId, principal);
        boolean known = false;
        for (int m : LearnerProfile.MILESTONES) {
            known |= m == body.milestone();
        }
        if (!known) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Noma'lum bosqich");
        }
        return dtoOf(profileService.markMilestoneSeen(clientId, body.milestone()));
    }

    @GetMapping("/{clientId}/stats")
    public StatsDto stats(@PathVariable String clientId, @AuthenticationPrincipal AuthPrincipal principal) {
        LearnerProfile profile = profileService.getOrCreate(clientId);
        if (!isOwnerOrGuest(profile, clientId, principal)) {
            // Begonaga faqat ochiq profil; faollik jamlanmalari va yutuqlar berilmaydi
            return new StatsDto(publicDtoOf(profile), 0, 0, 0, 0, 0, 0, List.of());
        }
        List<QuizResult> results = quizResultRepository.findByProfileIdOrderByCreatedAtDesc(profile.getId());
        // Halol nazorat (B91) bali muddatgacha yopiq, «Kim bu?» bali — urinish kodi: ular to'g'ri
        // javoblar yig'indisiga kirmaydi (aks holda yuborishdan oldin/keyin farq ballni oshkor qilardi)
        int correct = results.stream().filter(AchievementService::countsAsQuiz).mapToInt(QuizResult::getScore).sum();

        // Yutuq ko'rsatkichlari bir joyda hisoblanadi (o'qituvchi hisoboti ham shu usulni ishlatadi)
        AchievementService.Inputs inputs = achievementService.inputsFor(profile, results,
                conversationRepository.findByClientId(clientId));
        List<AchievementService.Achievement> achievements = achievementService.compute(inputs);

        return new StatsDto(dtoOf(profile), results.size(), inputs.perfectQuizzes(), correct,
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
        requireOwnerIfLinked(profile, clientId, principal);
        return progressSummaryService.summaryOf(profile);
    }

    /**
     * «Keyingi qadam» (B07): 3–5 shaxsiy tavsiya. Himoya progress-summary bilan bir xil:
     * hisobga bog'langan profilni faqat egasi o'qiydi (tavsiya o'qituvchi topshirig'ini ham
     * o'z ichiga oladi), mehmon profil clientId bo'yicha ochiq.
     */
    @GetMapping("/{clientId}/next-steps")
    public List<NextStepsService.NextStep> nextSteps(@PathVariable String clientId,
                                                     @AuthenticationPrincipal AuthPrincipal principal) {
        LearnerProfile profile = profileService.getOrCreate(clientId);
        requireOwnerIfLinked(profile, clientId, principal);
        return nextStepsService.forProfile(profile);
    }

    /**
     * Hisobga bog'langan profilni faqat egasi ko'radi (clientId reytingda ochiq,
     * shuning uchun u o'zi ruxsat bermaydi). Mehmon profil clientId bo'yicha ochiq.
     * Paket ichida ochiq: albom (B48) ham shu qoidani ishlatadi.
     */
    static void requireOwnerIfLinked(LearnerProfile profile, String clientId, AuthPrincipal principal) {
        if (profile.getUserId() != null && (principal == null || !clientId.equals(principal.clientId()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bu profil sizniki emas");
        }
    }

    /**
     * «Bugun» bloki: kunning uchta topshirig'i va sandiq holati. Himoya
     * progress-summary bilan bir xil: hisobga bog'langan profilni faqat egasi
     * ko'radi (kunlik faollik — bolaning xulq-atvori). Mehmon profil clientId
     * bo'yicha ochiq. GET profil yaratmaydi: yo'q bo'lsa bo'sh holat qaytadi.
     */
    @GetMapping("/{clientId}/daily")
    public DailyQuestService.DailyState daily(@PathVariable String clientId,
                                              @AuthenticationPrincipal AuthPrincipal principal) {
        Optional<LearnerProfile> found = profileService.find(clientId);
        if (found.isEmpty()) {
            return DailyQuestService.emptyState();
        }
        requireOwnerIfLinked(found.get(), clientId, principal);
        return dailyQuestService.stateOf(found.get());
    }

    /**
     * Uchala topshiriq bajarilgach sandiqni ochadi (kuniga bir marta). Egalik
     * tekshiruvi GET bilan bir xil; profil yo'q bo'lsa — 404 (yaratilmaydi).
     */
    @PostMapping("/{clientId}/daily/chest")
    public DailyQuestService.ChestResult openChest(@PathVariable String clientId,
                                                   @AuthenticationPrincipal AuthPrincipal principal) {
        LearnerProfile profile = profileService.find(clientId).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profil topilmadi"));
        requireOwnerIfLinked(profile, clientId, principal);
        return dailyQuestService.openChest(clientId);
    }

    // ===================== O'qituvchi maqtovlari (B30) =====================

    /**
     * Bolaning «xatlari»: ochilmaganlari birinchi. Himoya progress-summary bilan bir xil —
     * hisobga bog'langan profilni faqat egasi o'qiydi. GET profil yaratmaydi.
     */
    @GetMapping("/{clientId}/awards")
    public List<TeacherAwardService.AwardView> awards(@PathVariable String clientId,
                                                      @AuthenticationPrincipal AuthPrincipal principal) {
        Optional<LearnerProfile> found = profileService.find(clientId);
        if (found.isEmpty() || teacherAwardService == null) {
            return List.of();
        }
        requireOwnerIfLinked(found.get(), clientId, principal);
        return teacherAwardService.forPupil(clientId);
    }

    /** Xat ochildi (takroriy chaqiruv xavfsiz). Profil yo'q bo'lsa — 404, yaratilmaydi. */
    @PostMapping("/{clientId}/awards/{id}/seen")
    public TeacherAwardService.AwardView awardSeen(@PathVariable String clientId, @PathVariable Long id,
                                                   @AuthenticationPrincipal AuthPrincipal principal) {
        requireAwardOwner(clientId, principal);
        return teacherAwardService.markSeen(clientId, id);
    }

    /** «Rahmat» — yagona javob; takroriy chaqiruv hech narsani o'zgartirmaydi. */
    @PostMapping("/{clientId}/awards/{id}/thanks")
    public TeacherAwardService.AwardView awardThanks(@PathVariable String clientId, @PathVariable Long id,
                                                     @AuthenticationPrincipal AuthPrincipal principal) {
        requireAwardOwner(clientId, principal);
        return teacherAwardService.thank(clientId, id);
    }

    private void requireAwardOwner(String clientId, AuthPrincipal principal) {
        LearnerProfile profile = profileService.find(clientId).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profil topilmadi"));
        if (teacherAwardService == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Maqtov topilmadi");
        }
        requireOwnerIfLinked(profile, clientId, principal);
    }
}
