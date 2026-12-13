package uz.tiriktarix.kimbu;

import java.time.LocalDate;
import java.util.List;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.hero.Hero;

/**
 * «Kim bu?» kun jumbog'i (B47) yozuvlari. Javob (ajdod slug i) o'yin tugamaguncha
 * mijozga HECH QACHON berilmaydi — u serverda ({@link KimBuService}) turadi.
 */
public final class KimBu {

    private KimBu() {
    }

    /** O'yin holati. */
    public static final String PLAYING = "PLAYING";
    public static final String SOLVED = "SOLVED";
    public static final String FAILED = "FAILED";

    /** Medalyon: portretsiz (aks holda 4-maslahat ma'nosiz). accent — Hero.accent. */
    public record Option(String slug, String nameUz, String nameRu, String portraitEmoji, String accent) {
    }

    /** Ochilgan maslahatlar: open = 1..4; hali ochilmagan maydonlar null. century &lt; 0 — miloddan avvalgi. */
    public record Hints(int open, String eraCode, String eraNameUz, String eraNameRu,
                       Integer century, String titleUz, String titleRu, String portraitUrl) {
    }

    /** solvedPct — finished &lt; MIN_STATS bo'lsa null. */
    public record Stats(long finished, long solved, Integer solvedPct) {
    }

    /**
     * Kun holati. status: PLAYING | SOLVED | FAILED. wrong — bugungi noto'g'ri tanlovlar (xotiradan;
     * server qayta ishga tushgandan keyin tugagan o'yinda bo'sh bo'lishi mumkin). answerSlug va stats
     * faqat tugaganda. xpEarned/totalXp/newlyUnlocked — faqat aynan shu POST o'yinni tugatganda, aks holda null/bo'sh.
     * attemptsUsed — o'yin davomida noto'g'ri tanlovlar soni, tugaganda sarflangan urinishlar soni.
     */
    public record DayState(String date, int maxAttempts, List<Option> options, Hints hints,
                           List<String> wrong, String status, int attemptsUsed, String answerSlug,
                           Stats stats, Integer xpEarned, Integer totalXp,
                           List<AvatarService.UnlockedItem> newlyUnlocked) {
    }

    /** Kun jumbog'i (keshlanadi): javob + 6 variant (tartib aralashgan). era — topilmasa null. */
    record Puzzle(LocalDate day, Hero answer, Era era, List<Hero> options) {
    }
}
