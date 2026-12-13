package uz.tiriktarix.profile;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.chat.ChatMessage;
import uz.tiriktarix.chat.ChatMessageRepository;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmWatchRepository;
import uz.tiriktarix.quiz.QuizResultRepository;
import uz.tiriktarix.quiz.QuizService;

/**
 * «Bugun» bloki (B02): kunning uchta topshirig'i va sandiq.
 *
 * <p>NEGA BAZADA SAQLANMAYDI. To'plam {@code hash(profil, kun)} dan
 * deterministik tanlanadi, bajarilish esa mavjud jadvallardan (sinovlar,
 * suhbat xabarlari, film ko'rishlar) har so'rovda qayta hisoblanadi. Bazada
 * faqat «sandiq ochildi» fakti turadi ({@link DailyChest}). Seriya (streak)
 * uchun hech narsa o'zgarmaydi: {@code LearnerProfile.touch} sinov, suhbat va
 * film tugatilganda allaqachon chaqiriladi — demak har bir bajarilgan band
 * kunni hisobga oladi.
 */
@Service
public class DailyQuestService {

    public static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");

    /** Sandiqdagi mukofot: hozircha doim XP. */
    public static final int CHEST_XP = 20;

    static final String REWARD_XP = "XP";

    /** Topshiriq turi va uning maqsadi (nechta marta bajarish kerak). */
    public enum QuestKind {
        QUIZ(1), CHAT(2), RIDDLE(1), FILM(1);

        private final int target;

        QuestKind(int target) {
            this.target = target;
        }

        public int target() {
            return target;
        }

        /** Topshiriq bosilganda ochiladigan sahifa. */
        String href() {
            return switch (this) {
                case QUIZ -> "/testlar";
                case CHAT -> "/qahramonlar";
                case RIDDLE -> "/#topishmoq";
                case FILM -> "/filmlar";
            };
        }
    }

    public record Quest(QuestKind kind, int target, int progress, boolean done, String href) {

        static Quest of(QuestKind kind, long rawProgress) {
            int progress = (int) Math.min(rawProgress, kind.target());
            return new Quest(kind, kind.target(), progress, progress >= kind.target(), kind.href());
        }
    }

    public record DailyState(LocalDate day, List<Quest> quests, boolean allDone, boolean chestOpened,
                             int chestXp, int streakDays, boolean activeToday) {
    }

    public record ChestResult(boolean opened, boolean alreadyOpened, int xpEarned, int totalXp,
                              int streakDays, List<AvatarService.UnlockedItem> newlyUnlocked) {
    }

    private final ProfileService profileService;
    private final QuizResultRepository quizResultRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final FilmWatchRepository filmWatchRepository;
    private final FilmRepository filmRepository;
    private final DailyChestRepository dailyChestRepository;
    private final AvatarService avatarService;

    public DailyQuestService(ProfileService profileService,
                             QuizResultRepository quizResultRepository,
                             ChatMessageRepository chatMessageRepository,
                             FilmWatchRepository filmWatchRepository,
                             FilmRepository filmRepository,
                             DailyChestRepository dailyChestRepository,
                             AvatarService avatarService) {
        this.profileService = profileService;
        this.quizResultRepository = quizResultRepository;
        this.chatMessageRepository = chatMessageRepository;
        this.filmWatchRepository = filmWatchRepository;
        this.filmRepository = filmRepository;
        this.dailyChestRepository = dailyChestRepository;
        this.avatarService = avatarService;
    }

    /**
     * Kun to'plami: sinov har doim birinchi, qolgan ikkitasi uch juftdan biri —
     * {suhbat, topishmoq}, {suhbat, film}, {topishmoq, film}. Film chiqarilgan
     * bo'lmasa, doim {suhbat, topishmoq}. Sof funksiya: bir xil kirish — bir xil
     * natija (server qayta ishga tushsa ham, JVM ga bog'liq emas).
     */
    static List<QuestKind> pickKinds(long profileId, long epochDay, boolean filmsAvailable) {
        int pair = filmsAvailable
                ? Math.floorMod(QuizService.mix(profileId * 1_000_003L + epochDay), 3)
                : 0;
        return switch (pair) {
            case 1 -> List.of(QuestKind.QUIZ, QuestKind.CHAT, QuestKind.FILM);
            case 2 -> List.of(QuestKind.QUIZ, QuestKind.RIDDLE, QuestKind.FILM);
            default -> List.of(QuestKind.QUIZ, QuestKind.CHAT, QuestKind.RIDDLE);
        };
    }

    /** Profil hali yo'q (GET hech narsa yaratmaydi): bo'sh holat — «Bugun» bloki chizilmaydi. */
    public static DailyState emptyState() {
        return new DailyState(LocalDate.now(TASHKENT), List.of(), false, false, CHEST_XP, 0, false);
    }

    /** Bugungi (Toshkent) holat: to'plam, progress, sandiq. Profil bo'lmasa yaratiladi. */
    public DailyState state(String clientId) {
        return stateOf(profileService.getOrCreate(clientId));
    }

    /** Mavjud profil uchun bugungi holat (hech narsa yaratmaydi). */
    public DailyState stateOf(LearnerProfile profile) {
        String clientId = profile.getClientId();
        Long profileId = profile.getId();
        LocalDate today = LocalDate.now(TASHKENT);
        OffsetDateTime start = today.atStartOfDay(TASHKENT).toOffsetDateTime();

        boolean filmsAvailable = filmRepository.existsByStatusAndVideoUrlIsNotNull("PUBLISHED");
        List<Quest> quests = pickKinds(profileId, today.toEpochDay(), filmsAvailable).stream()
                .map(kind -> Quest.of(kind, progressOf(kind, clientId, profileId, start)))
                .toList();
        boolean allDone = quests.stream().allMatch(Quest::done);
        boolean chestOpened = dailyChestRepository.existsByProfileIdAndDay(profileId, today);
        return new DailyState(today, quests, allDone, chestOpened, CHEST_XP,
                profile.liveStreak(today), today.equals(profile.getLastActiveDate()));
    }

    private long progressOf(QuestKind kind, String clientId, Long profileId, OffsetDateTime start) {
        return switch (kind) {
            case QUIZ -> quizResultRepository.countByProfileIdAndScopeNotAndCreatedAtAfter(
                    profileId, "riddle", start);
            case RIDDLE -> quizResultRepository.existsByProfileIdAndScopeAndCreatedAtAfter(
                    profileId, "riddle", start) ? 1 : 0;
            case CHAT -> chatMessageRepository.countUserMessagesSince(
                    clientId, ChatMessage.Role.USER, start);
            case FILM -> filmWatchRepository.countByProfileIdAndCompletedAtAfter(profileId, start);
        };
    }

    /**
     * Sandiqni ochish. Method ATAYLAB bitta tranzaksiyada emas: ikki parallel
     * bosishda ikkinchi {@code saveAndFlush} UNIQUE ni buzadi va uning
     * tranzaksiyasi bekor bo'ladi — agar XP berish ham shu tranzaksiyada
     * bo'lsa, butun amal "rollback-only" bo'lib qolardi. Endi yozuv alohida
     * qisqa tranzaksiyada: yutgan XP oladi, yutqazgan {@code alreadyOpened}.
     */
    public ChestResult openChest(String clientId) {
        DailyState state = state(clientId);
        if (!state.allDone()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Avval uchala topshiriqni bajar");
        }
        LearnerProfile profile = profileService.getOrCreate(clientId);
        if (state.chestOpened()) {
            return alreadyOpened(profile);
        }
        DailyChest chest;
        try {
            chest = dailyChestRepository.saveAndFlush(
                    new DailyChest(profile.getId(), state.day(), REWARD_XP, CHEST_XP));
        } catch (DataIntegrityViolationException race) {
            return alreadyOpened(profile);
        }
        try {
            var statsBefore = avatarService.statsOf(profile);
            LearnerProfile updated = profileService.recordActivity(clientId, CHEST_XP);
            var unlocked = avatarService.newlyUnlocked(statsBefore, avatarService.statsOf(updated));
            return new ChestResult(true, false, CHEST_XP, updated.getXp(), updated.getStreakDays(), unlocked);
        } catch (RuntimeException failure) {
            // XP berilmadi — «ochildi» belgisi qolmasin, bola qayta urinib ko'ra olsin
            dailyChestRepository.delete(chest);
            throw failure;
        }
    }

    private static ChestResult alreadyOpened(LearnerProfile profile) {
        return new ChestResult(false, true, 0, profile.getXp(), profile.getStreakDays(), List.of());
    }
}
