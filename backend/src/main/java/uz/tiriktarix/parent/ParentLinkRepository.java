package uz.tiriktarix.parent;

import java.time.OffsetDateTime;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ParentLinkRepository extends JpaRepository<ParentLink, Long> {

    /** O'quvchining faol havolasi (qisman UNIQUE indeks — ko'pi bilan bitta). */
    Optional<ParentLink> findFirstByProfileIdAndRevokedAtIsNull(Long profileId);

    /** Ota-ona ochgan havola: faqat bekor qilinmagani. */
    Optional<ParentLink> findByTokenAndRevokedAtIsNull(String token);

    /** Kunlik chegara: {@code after} dan keyin yaratilgan havolalar soni. */
    long countByProfileIdAndCreatedAtAfter(Long profileId, OffsetDateTime after);

    /** Ko'rishni qayd etish — bitta UPDATE, bir vaqtdagi ochilishlarda poyga yo'q. */
    @Modifying
    @Query("update ParentLink l set l.viewCount = l.viewCount + 1, l.lastViewedAt = :now where l.id = :id")
    int markViewed(@Param("id") Long id, @Param("now") OffsetDateTime now);
}
