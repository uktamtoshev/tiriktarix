package uz.tiriktarix.chat;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

/**
 * «Meni sinab ko'r» (V345): ajdod suhbatda bergan bitta tekshiruv savoli.
 *
 * <p>Jadval ikki narsa uchun kerak: kartochka uchun XP suhbatda BIR marta
 * beriladi, va bir kartochka ketma-ket ikki marta so'ralmaydi. {@code correct}
 * null — savol berilgan, javob hali yo'q.
 */
@Entity
@Table(name = "chat_probes")
public class ChatProbe {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long conversationId;

    private Long factCardId;

    /** null — javob berilmagan; true/false — natija. */
    private Boolean correct;

    private int xpEarned;

    private OffsetDateTime createdAt;

    protected ChatProbe() {
    }

    public ChatProbe(Long conversationId, Long factCardId) {
        this.conversationId = conversationId;
        this.factCardId = factCardId;
        this.createdAt = OffsetDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Long getConversationId() {
        return conversationId;
    }

    public Long getFactCardId() {
        return factCardId;
    }

    public Boolean getCorrect() {
        return correct;
    }

    public int getXpEarned() {
        return xpEarned;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    /** Javob yoziladi: to'g'ri-noto'g'ri va berilgan XP. */
    public void answer(boolean correct, int xpEarned) {
        this.correct = correct;
        this.xpEarned = xpEarned;
    }
}
