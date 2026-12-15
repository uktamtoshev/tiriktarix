package uz.tiriktarix.profile;

import java.time.DayOfWeek;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import uz.tiriktarix.chat.Conversation;
import uz.tiriktarix.film.FilmWatchRepository;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;

/**
 * Yutuqlarni hisoblash (V107, kengaytirildi V323).
 *
 * <p>MA'LUMOT BAZADA, QOIDA SHU YERDA. Bazada — yutuqning matni, emojisi va
 * chegarasi; bu yerda — qaysi ko'rsatkich uni oziqlantirishi. Shuning uchun
 * metodist yutuq nomini yoki chegarasini paneldan o'zgartira oladi, lekin
 * yangi TUR ko'rsatkich faqat kod bilan qo'shiladi.
 *
 * <p>Hech narsa saqlanmaydi: yutuq har safar profil ma'lumotlaridan qayta
 * hisoblanadi, shuning uchun olingan yutuq keyin yo'qolmaydi.
 *
 * <p>KO'RSATKICHLAR BIR JOYDA. {@link #inputsFor} profil, testlar va suhbatlar
 * ro'yxatidan barcha ko'rsatkichlarni chiqaradi — bola profili ham,
 * o'qituvchi hisoboti ham shu usulni chaqiradi, shuning uchun ikkalasida bir
 * xil yutuq ko'rinadi.
 *
 * <p>V323 ko'rsatkichlari maktab platformalaridagi nishonlardan olingan:
 * Duolingo («Weekend Warrior», «Sharpshooter», «Winner», «Wildfire» pog'onalari),
 * Kahoot («Archer» — aniqlik, «Marathoner» — seriya), Khan Academy (video
 * ko'rgan, mahorat va vaqt bo'yicha nishonlar) va ClassDojo (sinfga bog'liq
 * mukofotlar). Tungi («Nocturnal») nishon ataylab olinmadi: bolalar
 * platformasi kechqurun o'tirishni rag'batlantirmaydi.
 */
@Service
public class AchievementService {

    /** Interfeysga chiqadigan yutuq — ta'rif + shu bolaning holati. */
    public record Achievement(String code, String titleUz, String descriptionUz, String emoji,
                              boolean earned, int progress, int target,
                              String titleRu, String descriptionRu,
                              String titleEn, String descriptionEn) {
    }

    /**
     * Yutuqlarni hisoblash uchun kirish ma'lumotlari.
     *
     * @param perfectStreak  eng uzun ketma-ket xatosiz testlar qatori
     * @param erasExplored   test yechilgan turli davrlar soni
     * @param weekendDays    test yechilgan dam olish kunlari turi: shanba, yakshanba (0–2)
     * @param earlyQuizzes   Toshkent vaqti bilan ertalab 8 gacha yechilgan testlar
     * @param topOfClassWeek shu hafta sinfda eng ko'p XP to'plagan (sinfsiz bolada false)
     * @param bestAnswerStreak bitta testdagi eng uzun ketma-ket to'g'ri javoblar (V339)
     */
    public record Inputs(int xp, int streakDays, int totalQuizzes, int perfectQuizzes,
                         int totalQuestions, long conversations, long heroesTalked,
                         boolean riddleSolved,
                         long filmsCompleted, int duelWins, boolean classJoined,
                         int perfectStreak, int erasExplored, int weekendDays, int earlyQuizzes,
                         boolean topOfClassWeek, int bestAnswerStreak) {
    }

    private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");

    /** «Tong qushi»: shu soatgacha yechilgan test ertalabki hisoblanadi. */
    static final int EARLY_HOUR = 8;

    private final AchievementDefinitionRepository repository;
    private final FilmWatchRepository filmWatches;
    private final LearnerProfileRepository profiles;
    private final QuizResultRepository quizResults;

    public AchievementService(AchievementDefinitionRepository repository, FilmWatchRepository filmWatches,
                              LearnerProfileRepository profiles, QuizResultRepository quizResults) {
        this.repository = repository;
        this.filmWatches = filmWatches;
        this.profiles = profiles;
        this.quizResults = quizResults;
    }

    @Transactional(readOnly = true)
    public List<Achievement> compute(Inputs in) {
        return repository.findAllByOrderByOrdinalAsc().stream()
                .map(d -> {
                    int progress = progressFor(d.getMetric(), in);
                    int target = d.getTarget();
                    return new Achievement(d.getCode(), d.getTitleUz(), d.getDescriptionUz(),
                            d.getEmoji(), progress >= target, Math.min(progress, target), target,
                            d.getTitleRu(), d.getDescriptionRu(),
                            d.getTitleEn(), d.getDescriptionEn());
                })
                .toList();
    }

    /**
     * Profil, uning testlari (yangisi birinchi) va suhbatlaridan barcha
     * ko'rsatkichlar. Filmlar va sinfdagi o'rin uchun qo'shimcha so'rovlar
     * shu yerda — chaqiruvchi ularni bilishi shart emas.
     */
    @Transactional(readOnly = true)
    public Inputs inputsFor(LearnerProfile p, List<QuizResult> results, List<Conversation> talks) {
        int perfect = (int) results.stream().filter(AchievementService::isPerfect).count();
        // Savollar soni ham to'g'ri javoblar bilan bir xil filtrdan (ProfileController.stats): aniqlik foizi to'g'ri chiqsin
        int totalQuestions = results.stream().filter(AchievementService::countsAsQuiz).mapToInt(QuizResult::getTotal).sum();
        boolean riddle = results.stream().anyMatch(r -> "riddle".equals(r.getScope()) && r.getScore() > 0);
        long heroesTalked = talks.stream().map(Conversation::getHeroId).distinct().count();
        long films = filmWatches.findByProfileId(p.getId()).stream()
                .filter(fw -> fw.getCompletedAt() != null).count();
        return new Inputs(p.getXp(), p.getStreakDays(), results.size(), perfect, totalQuestions,
                talks.size(), heroesTalked, riddle,
                films, p.getDuelWins(), p.getClassroomId() != null,
                perfectStreak(results), erasExplored(results), weekendDays(results), earlyQuizzes(results),
                topOfClassWeek(p, results), bestAnswerStreak(results));
    }

    // ============================ Sof hisoblar ============================

    /** Eng uzun ketma-ket xatosiz testlar qatori (Kahoot «Archer», Duolingo «Sharpshooter»). */
    static int perfectStreak(List<QuizResult> results) {
        int best = 0;
        int run = 0;
        for (QuizResult r : results) {
            if (r.getTotal() <= 0 || !countsAsQuiz(r)) continue;
            run = isPerfect(r) ? run + 1 : 0;
            best = Math.max(best, run);
        }
        return best;
    }

    /** Hamma testlar ichida eng uzun ketma-ket to'g'ri javoblar qatori (V339). */
    static int bestAnswerStreak(List<QuizResult> results) {
        return results.stream().mapToInt(QuizResult::getBestStreak).max().orElse(0);
    }

    /** Turli davrlar: «era:temuriylar:hard» va «era:temuriylar:easy» — bitta davr. */
    static int erasExplored(List<QuizResult> results) {
        return (int) results.stream()
                .map(QuizResult::getScope)
                .filter(s -> s != null && s.startsWith("era:"))
                .map(s -> s.split(":")[1])
                .distinct()
                .count();
    }

    /** Shanba va yakshanba — test yechilgan kunlar turi (Duolingo «Weekend Warrior»). */
    static int weekendDays(List<QuizResult> results) {
        Set<DayOfWeek> seen = EnumSet.noneOf(DayOfWeek.class);
        for (QuizResult r : results) {
            DayOfWeek d = tashkent(r.getCreatedAt()).getDayOfWeek();
            if (d == DayOfWeek.SATURDAY || d == DayOfWeek.SUNDAY) {
                seen.add(d);
            }
        }
        return seen.size();
    }

    /** Ertalab 8 gacha yechilgan testlar — Toshkent vaqti bilan. */
    static int earlyQuizzes(List<QuizResult> results) {
        return (int) results.stream()
                .filter(r -> r.getCreatedAt() != null && tashkent(r.getCreatedAt()).getHour() < EARLY_HOUR)
                .count();
    }

    /**
     * Shu hafta sinfda birinchi o'rin (Duolingo «Winner»). Haftalik XP —
     * sinovlardan, xuddi reyting jadvalidagidek. Teng natijada ikkalasi ham
     * g'olib: bola «bir ochkoga» yutqazganini bilib xafa bo'lmasin.
     */
    private boolean topOfClassWeek(LearnerProfile p, List<QuizResult> results) {
        if (p.getClassroomId() == null) return false;
        OffsetDateTime weekAgo = OffsetDateTime.now(TASHKENT).minusDays(7);
        int mine = results.stream()
                .filter(r -> r.getCreatedAt() != null && !r.getCreatedAt().isBefore(weekAgo))
                .mapToInt(QuizResult::getXpEarned).sum();
        if (mine <= 0) return false;
        Map<Long, Integer> gained = new HashMap<>();
        for (Object[] pair : quizResults.xpEarnedSince(weekAgo)) {
            gained.put((Long) pair[0], ((Number) pair[1]).intValue());
        }
        return profiles.findByClassroomIdOrderByXpDesc(p.getClassroomId()).stream()
                .filter(m -> !java.util.Objects.equals(m.getId(), p.getId()))
                .mapToInt(m -> gained.getOrDefault(m.getId(), 0))
                .allMatch(x -> x <= mine);
    }

    private static boolean isPerfect(QuizResult r) {
        return countsAsQuiz(r) && r.getTotal() > 0 && r.getScore() == r.getTotal();
    }

    /**
     * «Xatosiz test» hisobiga kiradigan natija. Halol nazorat (B91, «assignment:{id}») —
     * muddatgacha ball yopiq, yutuq uni oshkor qilmasin; «Kim bu?» (B47, «kimbu:{slug}») —
     * score/total urinish kodi, to'g'ri javoblar emas.
     */
    public static boolean countsAsQuiz(QuizResult r) {
        String scope = r.getScope();
        return scope == null || !(scope.startsWith("assignment:") || scope.startsWith("kimbu:"));
    }

    private static ZonedDateTime tashkent(OffsetDateTime t) {
        return (t == null ? OffsetDateTime.now() : t).atZoneSameInstant(TASHKENT);
    }

    /**
     * Ko'rsatkichning joriy qiymati.
     *
     * <p>Noma'lum qiymat bazaga CHECK tufayli kira olmaydi; agar baribir kirsa
     * — yutuq shunchaki nol progress bilan ko'rinadi va sahifa yiqilmaydi.
     */
    private static int progressFor(String metric, Inputs in) {
        AchievementDefinition.Metric parsed;
        try {
            parsed = AchievementDefinition.Metric.valueOf(metric);
        } catch (IllegalArgumentException e) {
            return 0;
        }
        return switch (parsed) {
            case XP -> in.xp();
            case STREAK_DAYS -> in.streakDays();
            case TOTAL_QUIZZES -> in.totalQuizzes();
            case PERFECT_QUIZZES -> in.perfectQuizzes();
            case TOTAL_QUESTIONS -> in.totalQuestions();
            case CONVERSATIONS -> (int) Math.min(in.conversations(), Integer.MAX_VALUE);
            case HEROES_TALKED -> (int) Math.min(in.heroesTalked(), Integer.MAX_VALUE);
            case RIDDLE_SOLVED -> in.riddleSolved() ? 1 : 0;
            case FILMS_COMPLETED -> (int) Math.min(in.filmsCompleted(), Integer.MAX_VALUE);
            case DUEL_WINS -> in.duelWins();
            case CLASS_JOINED -> in.classJoined() ? 1 : 0;
            case PERFECT_STREAK -> in.perfectStreak();
            case ERAS_EXPLORED -> in.erasExplored();
            case WEEKEND_DAYS -> in.weekendDays();
            case EARLY_QUIZZES -> in.earlyQuizzes();
            case TOP_OF_CLASS_WEEK -> in.topOfClassWeek() ? 1 : 0;
            case BEST_ANSWER_STREAK -> in.bestAnswerStreak();
        };
    }
}
