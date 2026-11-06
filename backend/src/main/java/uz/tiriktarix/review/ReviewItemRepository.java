package uz.tiriktarix.review;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** Xatolar daftari (V338). */
public interface ReviewItemRepository extends JpaRepository<ReviewItem, Long> {

    Optional<ReviewItem> findByProfileIdAndQuestionId(Long profileId, Long questionId);

    /** Bolaning barcha ochiq xatolari — eng avval muddati yetganlari. */
    List<ReviewItem> findByProfileIdAndClosedAtIsNullOrderByDueAtAsc(Long profileId);

    /** Takrorlash vaqti kelgan ochiq xatolar. */
    List<ReviewItem> findByProfileIdAndClosedAtIsNullAndDueAtLessThanEqualOrderByDueAtAsc(
            Long profileId, OffsetDateTime now);

    /** Aynan shu savollar bo'yicha ochiq xatolar (muddat tekshirilmaydi). */
    List<ReviewItem> findByProfileIdAndQuestionIdInAndClosedAtIsNull(
            Long profileId, Collection<Long> questionIds);

    long countByProfileIdAndClosedAtIsNull(Long profileId);

    long countByProfileIdAndClosedAtIsNullAndDueAtLessThanEqual(Long profileId, OffsetDateTime now);

    long countByProfileIdAndClosedAtIsNotNull(Long profileId);

    /** Profil o'chirilganda (bazada CASCADE ham bor — bu aniq chaqiruv uchun). */
    void deleteByProfileId(Long profileId);
}
