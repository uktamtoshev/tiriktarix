package uz.tiriktarix.chat;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ConversationRepository extends JpaRepository<Conversation, Long> {

    Optional<Conversation> findFirstByClientIdAndHeroIdOrderByStartedAtDesc(String clientId, Long heroId);

    /** Suhbat qatorini yozish uchun qulflaydi (probaga parallel javoblar ketma-ket bo'lsin). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Conversation c where c.id = :id")
    Optional<Conversation> lockById(@Param("id") Long id);

    long countByClientId(String clientId);

    @Query("select count(distinct c.heroId) from Conversation c where c.clientId = :clientId")
    long countDistinctHeroesByClientId(@Param("clientId") String clientId);

    // ===== Boshqaruv paneli =====

    Page<Conversation> findAllByOrderByStartedAtDesc(Pageable pageable);

    Page<Conversation> findByHeroIdOrderByStartedAtDesc(Long heroId, Pageable pageable);

    long countByHeroId(Long heroId);

    List<Conversation> findByClientId(String clientId);

    /** Qaysi ajdod bilan qancha suhbat bo'lgan — panel reytingi. */
    @Query("select c.heroId, count(c) from Conversation c group by c.heroId order by count(c) desc")
    List<Object[]> countGroupedByHero();

    /** O'qituvchi hisoboti (V320): oxirgi hafta ichida boshlangan suhbatlar. */
    long countByClientIdAndStartedAtAfter(String clientId, OffsetDateTime since);

    /**
     * O'qituvchi topshirig'i (V337): berilgan vaqtdan keyingi birinchi suhbat
     * (bor-yo'qligi va qachon boshlangani — muddatga ulgurganini aniqlash uchun).
     */
    Optional<Conversation> findFirstByClientIdAndHeroIdAndStartedAtAfterOrderByStartedAtAsc(
            String clientId, Long heroId, OffsetDateTime after);

    /** Butun sinf uchun bitta so'rov: eng eskisi birinchi (jadval, N+1 siz). */
    List<Conversation> findByClientIdInAndHeroIdAndStartedAtAfterOrderByStartedAtAsc(
            java.util.Collection<String> clientIds, Long heroId, OffsetDateTime after);
}
