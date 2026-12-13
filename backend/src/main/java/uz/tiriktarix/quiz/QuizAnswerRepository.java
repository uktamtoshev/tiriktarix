package uz.tiriktarix.quiz;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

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

    /**
     * Albom (B48): har bir ajdod bo'yicha to'g'ri javob berilgan TURLI savollar soni.
     * Halol nazorat (B91, scope «assignment:{id}») javoblari hisobga kirmaydi: aks holda
     * muddatgacha yopiq test qaysi savolga to'g'ri javob berilganini karta orqali oshkor qilardi.
     */
    @Query("""
            select q.heroId, count(distinct a.questionId) from QuizAnswer a, QuizQuestion q
             where q.id = a.questionId and a.profileId = :profileId
               and a.correct = true and q.heroId is not null
               and (a.scope is null or a.scope not like 'assignment:%')
             group by q.heroId
            """)
    List<Object[]> countCorrectQuestionsByHero(@Param("profileId") Long profileId);

    /** Profil o'chirilganda (bazada CASCADE ham bor — bu aniq chaqiruv uchun). */
    void deleteByProfileId(Long profileId);
}
