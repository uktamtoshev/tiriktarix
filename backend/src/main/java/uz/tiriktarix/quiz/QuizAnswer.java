package uz.tiriktarix.quiz;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

/**
 * Bitta savolga berilgan javob (V335).
 *
 * {@link QuizResult} sinovning JAMLANMASI (ball / jami) bo'lsa, bu — tafsiloti:
 * qaysi savolga qaysi variant tanlangani va to'g'ri bo'lgan-bo'lmagani.
 * Xatolar daftari, maslahatlar va o'qituvchining «eng qiyin savollar»
 * hisoboti shu yozuvlardan quriladi.
 *
 * {@code resultId} bo'sh bo'lishi mumkin — bellashuvda quiz_results yozilmaydi.
 * {@code profileId} va {@code scope} natijada ham bor, lekin bu yerda ataylab
 * takrorlanadi: «bolaning barcha xatolari» so'rovi join'siz ishlasin.
 */
@Entity
@Table(name = "quiz_answers")
public class QuizAnswer {

    /** Oddiy sinov (era:/hero:) — /api/quiz/submit orqali. */
    public static final String SOURCE_QUIZ = "QUIZ";
    /** Film testi (film:{id}). */
    public static final String SOURCE_FILM = "FILM";
    /** Kunlik topishmoq. */
    public static final String SOURCE_RIDDLE = "RIDDLE";
    /** Bellashuv — natija yozilmaydi, javob yoziladi. */
    public static final String SOURCE_DUEL = "DUEL";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** quiz_results.id; bellashuvda null. */
    private Long resultId;

    private Long profileId;

    private Long questionId;

    /** Qamrov — quiz_results.scope bilan bir xil ko'rinishda (masalan, era:temuriylar:hard). */
    private String scope;

    /** QUIZ | FILM | RIDDLE | DUEL. */
    private String source;

    private int chosenIndex;

    private boolean correct;

    /** Shu savolda maslahat ishlatilgan (B22): XP yarim bo'ladi, o'qituvchi hisobotida ko'rinadi. */
    private boolean hintUsed;

    private OffsetDateTime answeredAt;

    protected QuizAnswer() {
    }

    public QuizAnswer(Long resultId, Long profileId, Long questionId, String scope, String source,
                      int chosenIndex, boolean correct, boolean hintUsed) {
        this.resultId = resultId;
        this.profileId = profileId;
        this.questionId = questionId;
        this.scope = scope;
        this.source = source;
        this.chosenIndex = chosenIndex;
        this.correct = correct;
        this.hintUsed = hintUsed;
        this.answeredAt = OffsetDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Long getResultId() {
        return resultId;
    }

    public Long getProfileId() {
        return profileId;
    }

    public Long getQuestionId() {
        return questionId;
    }

    public String getScope() {
        return scope;
    }

    public String getSource() {
        return source;
    }

    public int getChosenIndex() {
        return chosenIndex;
    }

    public boolean isCorrect() {
        return correct;
    }

    public boolean isHintUsed() {
        return hintUsed;
    }

    public OffsetDateTime getAnsweredAt() {
        return answeredAt;
    }
}
