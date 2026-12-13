package uz.tiriktarix.game;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.quiz.QuizService;

/**
 * O'yin shablonlari (B73) yozuvlari: tur, raund, javob va natija.
 * Raund yechimi mijozga HECH QACHON berilmaydi — u serverda ({@code GameService}) turadi.
 */
public final class GameRound {

    private GameRound() {
    }

    /** O'yin turi: URL kodi va o'qituvchi hisobotidagi nom (uz/ru). */
    public enum GameKind {
        JUFTLASH("juftlash", "Juftlash", "Пары"),
        TARTIBLA("tartibla", "Tartibla", "По порядку"),
        QAYSI_DAVR("qaysi-davr", "Qaysi davr?", "Какая эпоха?"),
        TEZKOR("tezkor", "Tezkor takror", "Быстрое повторение"),
        XARITADA("xaritada", "Xaritada top", "Найди на карте"),
        QACHON("qachon", "Qachon?", "Когда?");

        private final String code;
        private final String labelUz;
        private final String labelRu;

        GameKind(String code, String labelUz, String labelRu) {
            this.code = code;
            this.labelUz = labelUz;
            this.labelRu = labelRu;
        }

        public String code() {
            return code;
        }

        public String labelUz() {
            return labelUz;
        }

        public String labelRu() {
            return labelRu;
        }

        /** URL kodidan tur; noma'lum kod — bo'sh. */
        public static Optional<GameKind> fromCode(String code) {
            return Arrays.stream(values()).filter(k -> k.code.equals(code)).findFirst();
        }
    }

    /**
     * Raundning bitta elementi: juftlashda chap ustun, tartiblashda voqea, xaritada shahar.
     * {@code kind}: hero | event | title | year | city | era | birth (qachon: ajdodning tug'ilgani).
     */
    public record RoundItem(String id, String labelUz, String labelRu, String kind) {
    }

    /**
     * Mijozga beriladigan raund. {@code targets}: juftlashda o'ng ustun, qaysi-davrda davrlar
     * ({@code id}=kod); {@code questions} — faqat tezkor (to'g'ri javobsiz);
     * {@code tolerance} — xaritada viewBox 1000×700 birligida; qachon'da «aniq» dopuski, yil
     * (shkala kengligining ±5 %); boshqalarda 0. {@code attempts} — faqat xaritada: bir shaharga urinishlar
     * soni (oddiy 2, «qiyin» 1); boshqalarda 0. {@code yearMin}/{@code yearMax} — faqat qachon:
     * yil surgichi shkalasining chegaralari (o'nlikka yaxlitlangan); boshqalarda 0/0.
     */
    public record RoundDto(String roundId, String kind, String era, List<RoundItem> items,
                           List<RoundItem> targets, List<QuizService.QuestionDto> questions,
                           int tolerance, int yearMin, int yearMax, int attempts) {
    }

    /** Bitta javob: {@code itemId} → {@code value} (juftlash: target id; tartibla: o'rin; xarita: «x,y»). */
    public record Answer(String itemId, String value) {
    }

    /**
     * Bitta javobni darhol tekshirish. {@code expected} — faqat xaritada va faqat javob to'g'ri
     * bo'lsa yoki shu shaharga urinishlar server hisobida tugagan bo'lsa: to'g'ri nuqta «x,y» (mijoz uni chizadi).
     * qachon: {@code expected} — to'g'ri yil (birinchi taxmindan keyin har doim), {@code ok} — points ≥
     * {@code GameService.QACHON_CLOSE}; {@code points} — shu fakt uchun ball (0..100), boshqa o'yinlarda null.
     */
    public record Check(boolean ok, String expected, Integer points) {
    }

    /**
     * Elementlar bo'yicha hukm. {@code note}: tartiblashda voqea yili (natijadan keyin ko'rsatiladi),
     * qachon'da fakt uchun ball (satr «0».."100"), boshqalarda null.
     */
    public record Verdict(String itemId, String expected, String got, boolean ok, String note) {
    }

    /** Yakuniy natija: ball va XP (XP qoidasi {@code QuizService.recordGame} da). */
    public record GameResult(int score, int total, int xpEarned, int totalXp, int streakDays,
                             boolean firstAttempt, List<Verdict> verdicts,
                             List<AvatarService.UnlockedItem> newlyUnlocked) {
    }
}
