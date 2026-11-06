package uz.tiriktarix.quiz;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/** Savollar bo'yicha javoblar (V335). Keyingi sprintlar o'z so'rovlarini qo'shadi. */
public interface QuizAnswerRepository extends JpaRepository<QuizAnswer, Long> {

    /** Bolaning barcha javoblari — eng yangisi birinchi (xatolar daftari). */
    List<QuizAnswer> findByProfileIdOrderByAnsweredAtDesc(Long profileId);

    /** Bitta sinov natijasining tafsiloti. */
    List<QuizAnswer> findByResultId(Long resultId);

    /** Nechta xato javob bor — takrorlash ro'yxati hajmi. */
    long countByProfileIdAndCorrectFalse(Long profileId);

    // ===== O'qituvchi hisoboti (B57): butun sinf uchun BITTA so'rov =====

    /** Sinf o'quvchilarining davr ichidagi javoblari («eng qiyin savollar»). */
    List<QuizAnswer> findByProfileIdInAndAnsweredAtAfter(Collection<Long> profileIds, OffsetDateTime after);

    /** era:/hero: topshirig'i — prefiks «era:temuriylar:» (qiyinlik qo'shimchasi bilan saqlanadi). */
    List<QuizAnswer> findByProfileIdInAndScopeStartingWithAndAnsweredAtAfter(
            Collection<Long> profileIds, String scopePrefix, OffsetDateTime after);

    /** film:{id} — scope aynan shu ko'rinishda saqlanadi. */
    List<QuizAnswer> findByProfileIdInAndScopeAndAnsweredAtAfter(
            Collection<Long> profileIds, String scope, OffsetDateTime after);

    /** «Shu savollardan topshiriq» (QUESTIONS): butun sinfning aynan shu savollarga javoblari. */
    List<QuizAnswer> findByProfileIdInAndQuestionIdInAndAnsweredAtAfter(
            Collection<Long> profileIds, Collection<Long> questionIds, OffsetDateTime after);

    /** Bitta bolaning aynan shu savollarga javoblari (o'quvchi ro'yxati). */
    List<QuizAnswer> findByProfileIdAndQuestionIdInAndAnsweredAtAfter(
            Long profileId, Collection<Long> questionIds, OffsetDateTime after);

    /** Profil o'chirilganda (bazada CASCADE ham bor — bu aniq chaqiruv uchun). */
    void deleteByProfileId(Long profileId);
}
