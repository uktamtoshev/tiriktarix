package uz.tiriktarix.chat;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChatProbeRepository extends JpaRepository<ChatProbe, Long> {

    /** Suhbatdagi barcha tekshiruv savollari, yangisi birinchi. */
    List<ChatProbe> findByConversationIdOrderByCreatedAtDesc(Long conversationId);

    /** Shu kartochka bo'yicha suhbatda allaqachon to'g'ri javob berilganmi (XP bir marta). */
    boolean existsByConversationIdAndFactCardIdAndCorrectTrue(Long conversationId, Long factCardId);

    /** Javob berilgan savollar soni (null bo'lmagan correct). */
    long countByConversationIdAndCorrectIsNotNull(Long conversationId);
}
