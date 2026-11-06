package uz.tiriktarix.classroom;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import uz.tiriktarix.quiz.QuizAnswer;
import uz.tiriktarix.quiz.QuizQuestion;

/**
 * Savollar hisobotining sof mantig'i (B57): «eng qiyin savollar», o'quvchining
 * xatolari. Baza va Spring yo'q — hammasi tayyor ro'yxatlar ustida ishlaydi,
 * shu sabab oddiy JUnit bilan sinaladi. {@link ClassroomService} faqat ro'yxatlarni
 * yig'ib, shu yerga beradi.
 */
public final class QuestionReport {

    /** Savol hisobotga kirishi uchun eng kam urinish (2 ta javob — statistika emas, tasodif). */
    public static final int MIN_ATTEMPTS = 3;
    /** «Eng qiyin savollar» ro'yxati uzunligi. */
    public static final int HARDEST_LIMIT = 10;
    /** O'quvchi xatolari ro'yxati uzunligi. */
    public static final int MISTAKES_LIMIT = 100;
    /** Davr (kun) uchun ruxsat etilgan qiymatlar; boshqasi — {@link #DEFAULT_DAYS}. */
    public static final List<Integer> DAYS = List.of(7, 30, 90);
    public static final int DEFAULT_DAYS = 30;

    private QuestionReport() {
    }

    /**
     * Savol qaysi mavzuga tegishli (ajdod yoki davr) — yorliq va havola uchun.
     * Hammasi bo'sh bo'lishi mumkin.
     */
    public record Topic(String heroSlug, String eraCode, String labelUz, String labelRu) {
        public static final Topic NONE = new Topic(null, null, null, null);
    }

    /**
     * Sinf bo'yicha bitta savol. {@code distribution} — variantlar tartibida tanlanganlar
     * soni; OXIRGI element — javobsiz (-1 yoki diapazondan tashqari), yig'indi doim
     * {@code attempts}. {@code wrongPct} — xato javoblar ulushi, butun foizda.
     */
    public record QuestionStat(Long questionId, String questionUz, String questionRu, List<String> options,
                               List<String> optionsRu, int correctIndex, Long factCardId, String heroSlug,
                               String eraCode, String scopeLabel, String scopeLabelRu, long attempts, long pupils,
                               int wrongPct, List<Long> distribution, long hintUsed) {
    }

    /**
     * O'quvchining bitta xatosi. {@code fixed} — shu savolga KEYINROQ to'g'ri javob
     * berilgan. Bir savolning bir nechta xatosi bitta qatorga yig'iladi (eng oxirgisi).
     */
    public record MistakeRow(Long questionId, String questionUz, String questionRu, String chosen, String chosenRu,
                             String correct, String correctRu, Long factCardId, OffsetDateTime at, boolean fixed) {
    }

    /** Foydalanuvchi bergan davrni ruxsat etilganga keltiradi (7 | 30 | 90). */
    public static int normalizeDays(int days) {
        return DAYS.contains(days) ? days : DEFAULT_DAYS;
    }

    /**
     * Savollar bo'yicha guruhlab: urinishlari {@link #MIN_ATTEMPTS} dan kam bo'lganlar
     * tashlanadi; xato ulushi kamayish tartibida, teng bo'lsa — urinishlar ko'pi birinchi;
     * {@link #HARDEST_LIMIT} tagacha. Bazada yo'q savol (o'chirilgan) tashlanadi.
     */
    public static List<QuestionStat> hardest(List<QuizAnswer> answers, Map<Long, QuizQuestion> questions,
                                             Function<QuizQuestion, Topic> topicOf) {
        Map<Long, List<QuizAnswer>> byQuestion = new LinkedHashMap<>();
        for (QuizAnswer a : answers) {
            if (a.getQuestionId() != null) {
                byQuestion.computeIfAbsent(a.getQuestionId(), k -> new ArrayList<>()).add(a);
            }
        }
        // Avval mavzusiz hisoblaymiz, saralab 10 taga qisqartiramiz — mavzu (bazaga so'rov)
        // faqat tanlangan savollar uchun olinadi, aks holda har savolga 4–5 ta so'rov ketardi.
        List<QuestionStat> out = new ArrayList<>();
        Map<Long, List<QuizAnswer>> listOf = new LinkedHashMap<>();
        for (Map.Entry<Long, List<QuizAnswer>> e : byQuestion.entrySet()) {
            QuizQuestion q = questions.get(e.getKey());
            List<QuizAnswer> list = e.getValue();
            if (q == null || list.size() < MIN_ATTEMPTS) {
                continue;
            }
            out.add(statOf(q, list, Topic.NONE));
            listOf.put(q.getId(), list);
        }
        out.sort(Comparator.comparingInt(QuestionStat::wrongPct).reversed()
                .thenComparing(Comparator.comparingLong(QuestionStat::attempts).reversed())
                .thenComparing(QuestionStat::questionId));
        List<QuestionStat> top = out.size() > HARDEST_LIMIT ? out.subList(0, HARDEST_LIMIT) : out;
        if (topicOf == null) {
            return new ArrayList<>(top);
        }
        List<QuestionStat> result = new ArrayList<>(top.size());
        for (QuestionStat stat : top) {
            Topic topic = topicOf.apply(questions.get(stat.questionId()));
            result.add(statOf(questions.get(stat.questionId()), listOf.get(stat.questionId()),
                    topic == null ? Topic.NONE : topic));
        }
        return result;
    }

    /** Bitta savol bo'yicha statistika: variantlar taqsimoti, xato ulushi, maslahatlar. */
    private static QuestionStat statOf(QuizQuestion q, List<QuizAnswer> list, Topic topic) {
        List<String> options = q.getOptions() == null ? List.of() : q.getOptions();
        long[] counts = new long[options.size() + 1];
        long wrong = 0;
        long hints = 0;
        for (QuizAnswer a : list) {
            int idx = a.getChosenIndex();
            counts[idx >= 0 && idx < options.size() ? idx : options.size()]++;
            if (!a.isCorrect()) wrong++;
            if (a.isHintUsed()) hints++;
        }
        List<Long> distribution = new ArrayList<>(counts.length);
        for (long c : counts) distribution.add(c);
        return new QuestionStat(q.getId(), q.getQuestionUz(), firstNonBlank(q.getQuestionRu(), q.getQuestionUz()),
                options, q.getOptionsRu() == null || q.getOptionsRu().isEmpty() ? options : q.getOptionsRu(),
                q.getCorrectIndex(), q.getFactCardId(), topic.heroSlug(), topic.eraCode(),
                topic.labelUz(), topic.labelRu(), list.size(),
                list.stream().map(QuizAnswer::getProfileId).distinct().count(),
                (int) Math.round(100.0 * wrong / list.size()), distribution, hints);
    }

    /**
     * Bolaning xatolari: har savol bo'yicha eng OXIRGI xato, yangilari birinchi,
     * {@link #MISTAKES_LIMIT} tagacha. {@code fixed} — shu savolga xatodan keyin to'g'ri
     * javob bor. {@code answers} tartibi muhim emas.
     */
    public static List<MistakeRow> mistakes(List<QuizAnswer> answers, Map<Long, QuizQuestion> questions) {
        Map<Long, QuizAnswer> lastWrong = new LinkedHashMap<>();
        Map<Long, OffsetDateTime> lastRight = new LinkedHashMap<>();
        for (QuizAnswer a : answers) {
            if (a.getQuestionId() == null) continue;
            if (a.isCorrect()) {
                lastRight.merge(a.getQuestionId(), orMin(a.getAnsweredAt()), QuestionReport::later);
            } else {
                lastWrong.merge(a.getQuestionId(), a,
                        (x, y) -> orMin(y.getAnsweredAt()).isAfter(orMin(x.getAnsweredAt())) ? y : x);
            }
        }
        List<MistakeRow> rows = new ArrayList<>();
        for (QuizAnswer w : lastWrong.values()) {
            QuizQuestion q = questions.get(w.getQuestionId());
            if (q == null) continue;
            List<String> uz = q.getOptions() == null ? List.of() : q.getOptions();
            List<String> ru = q.getOptionsRu() == null || q.getOptionsRu().isEmpty() ? uz : q.getOptionsRu();
            OffsetDateTime right = lastRight.get(w.getQuestionId());
            boolean fixed = right != null && right.isAfter(orMin(w.getAnsweredAt()));
            rows.add(new MistakeRow(q.getId(), q.getQuestionUz(), firstNonBlank(q.getQuestionRu(), q.getQuestionUz()),
                    option(uz, w.getChosenIndex()), option(ru, w.getChosenIndex()),
                    option(uz, q.getCorrectIndex()), option(ru, q.getCorrectIndex()),
                    q.getFactCardId(), w.getAnsweredAt(), fixed));
        }
        rows.sort(Comparator.comparing((MistakeRow r) -> orMin(r.at())).reversed());
        return rows.size() > MISTAKES_LIMIT ? new ArrayList<>(rows.subList(0, MISTAKES_LIMIT)) : rows;
    }

    /** Variant matni; indeks diapazondan tashqari (javobsiz) bo'lsa — «—». */
    static String option(List<String> options, int index) {
        return index >= 0 && index < options.size() ? options.get(index) : "—";
    }

    private static OffsetDateTime orMin(OffsetDateTime t) {
        return t == null ? OffsetDateTime.MIN : t;
    }

    private static OffsetDateTime later(OffsetDateTime a, OffsetDateTime b) {
        return b.isAfter(a) ? b : a;
    }

    private static String firstNonBlank(String preferred, String fallback) {
        return preferred == null || preferred.isBlank() ? fallback : preferred;
    }
}
