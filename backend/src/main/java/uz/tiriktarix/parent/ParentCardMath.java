package uz.tiriktarix.parent;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.regex.Pattern;
import uz.tiriktarix.classroom.ClassroomService;
import uz.tiriktarix.classroom.TeacherAward;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.quiz.QuizResult;

/**
 * Ota-ona kartasi hisobi (B50) — sof funksiyalar, Spring siz.
 *
 * <p>Token — 32 tasodifiy bayt (256 bit), base64url ko'rinishida 43 belgi. U clientId ham,
 * profil id si ham emas: havoladan bolaning boshqa ma'lumotiga yo'l yo'q.
 */
public final class ParentCardMath {

    /** Havola tokenining shakli: aynan 43 ta base64url belgi. */
    static final Pattern TOKEN = Pattern.compile("^[A-Za-z0-9_-]{43}$");

    private static final int TOKEN_BYTES = 32;

    /** Davr bo'yicha yig'indi: to'g'ri javoblar va urinishlar soni. */
    public record EraScore(String code, int correct, int attempts) {
    }

    private ParentCardMath() {
    }

    static boolean tokenShape(String t) {
        return t != null && TOKEN.matcher(t).matches();
    }

    static String newToken(SecureRandom r) {
        byte[] bytes = new byte[TOKEN_BYTES];
        r.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /**
     * Ota-onaga ko'rsatiladigan «tirik» seriya. Serverdagi {@code streakDays} keyingi
     * {@code touch()} gacha nolga tushmaydi — bola bir hafta kirmagan bo'lsa ham eski son
     * turadi. Kecha yoki bugun faol — seriya tirik; o'tgan kuni faol va qalqon (B05) bor —
     * qalqon hali qutqaradi; aks holda 0. Qoida bitta joyda — {@link LearnerProfile#liveStreak}.
     */
    static int liveStreak(int streakDays, LocalDate lastActive, int shields, LocalDate today) {
        return LearnerProfile.liveStreak(streakDays, lastActive, shields, today);
    }

    /**
     * Natija scope'idan davr kaliti: {@code era:{code}[:diff]} va {@code lesson:era:{code}:{n}}
     * → {@code code}; {@code game:{kind}:{era}} → {@code era} ({@code all} dan tashqari);
     * {@code hero:{slug}} → {@code "hero:" + slug}; qolganlari (topishmoq, film, starter,
     * takrorlash, topshiriq, «Kim bu?» — uning score/total i urinish kodi) → null.
     */
    static String eraKeyOf(String scope) {
        if (scope == null || scope.isBlank()) {
            return null;
        }
        if (scope.startsWith("era:") || scope.startsWith("lesson:era:")) {
            String base = ClassroomService.baseScope(scope);
            if (!base.startsWith("era:")) {
                return null;
            }
            String code = base.substring("era:".length());
            return code.isBlank() || code.contains(":") ? null : code;
        }
        String[] parts = scope.split(":");
        if (scope.startsWith("game:")) {
            if (parts.length < 3 || parts[2].isBlank() || "all".equals(parts[2])) {
                return null;
            }
            return parts[2];
        }
        if (scope.startsWith("hero:")) {
            return parts.length >= 2 && !parts[1].isBlank() ? "hero:" + parts[1] : null;
        }
        return null;
    }

    /**
     * Haftaning eng yaxshi davri: to'g'ri javoblar yig'indisi bo'yicha; tenglikda — ko'proq
     * urinish, keyin kod alifbo bo'yicha (natija doim bir xil). Ajdod scope'lari
     * {@code heroEraCode} orqali (slug → davr kodi yoki null) davrga yoyiladi.
     * Hammasida to'g'ri javob 0 bo'lsa — null.
     */
    static EraScore bestEra(List<QuizResult> results, Function<String, String> heroEraCode) {
        if (results == null || results.isEmpty()) {
            return null;
        }
        Map<String, int[]> byCode = new HashMap<>();
        for (QuizResult r : results) {
            String key = eraKeyOf(r.getScope());
            if (key == null) {
                continue;
            }
            String code = key.startsWith("hero:") ? heroEraCode.apply(key.substring("hero:".length())) : key;
            if (code == null || code.isBlank()) {
                continue;
            }
            int[] acc = byCode.computeIfAbsent(code, k -> new int[2]);
            acc[0] += Math.max(0, r.getScore());
            acc[1]++;
        }
        EraScore best = null;
        for (Map.Entry<String, int[]> e : byCode.entrySet()) {
            EraScore s = new EraScore(e.getKey(), e.getValue()[0], e.getValue()[1]);
            if (s.correct() <= 0) {
                continue;
            }
            if (best == null || better(s, best)) {
                best = s;
            }
        }
        return best;
    }

    private static boolean better(EraScore a, EraScore b) {
        if (a.correct() != b.correct()) {
            return a.correct() > b.correct();
        }
        if (a.attempts() != b.attempts()) {
            return a.attempts() > b.attempts();
        }
        return a.code().compareTo(b.code()) < 0;
    }

    /** Hafta XP si: sinovlar {@code xpEarned} + o'qituvchi maqtovlari XP si (oyna bo'yicha saralangan). */
    static int weekXp(List<QuizResult> results, List<TeacherAward> awards) {
        int sum = 0;
        if (results != null) {
            for (QuizResult r : results) {
                sum += r.getXpEarned();
            }
        }
        if (awards != null) {
            for (TeacherAward a : awards) {
                sum += a.getXp();
            }
        }
        return sum;
    }

    /**
     * Kartadagi «testlar», aniqlik va eng yaxshi davr uchun hisobga olinadigan natijalar.
     * Halol nazorat (B91, {@code assignment:{id}}) chiqariladi — aks holda bola o'z kartasini
     * yuborishdan oldin va keyin ochib, yopiq ballni aniqlikning o'zgarishidan topardi;
     * «Kim bu?» (B47, {@code kimbu:{slug}}) ham — uning score/total i urinish kodi, to'g'ri javob emas.
     */
    static List<QuizResult> forCard(List<QuizResult> results) {
        if (results == null) {
            return List.of();
        }
        return results.stream().filter(r -> {
            String scope = r.getScope();
            return scope == null || !(scope.startsWith("assignment:") || scope.startsWith("kimbu:"));
        }).toList();
    }

    /** To'g'ri javoblar foizi; savol bo'lmasa — null. */
    static Integer accuracyPct(List<QuizResult> results) {
        long score = 0;
        long total = 0;
        if (results != null) {
            for (QuizResult r : results) {
                score += r.getScore();
                total += r.getTotal();
            }
        }
        if (total <= 0) {
            return null;
        }
        return (int) Math.round(100.0 * score / total);
    }
}
