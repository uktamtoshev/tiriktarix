package uz.tiriktarix.quiz;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface QuizQuestionRepository extends JpaRepository<QuizQuestion, Long> {

    List<QuizQuestion> findByHeroId(Long heroId);

    /** «Meni sinab ko'r» (B19): qahramonning muhokama qilingan kartochkalariga tayangan savollar. */
    List<QuizQuestion> findByHeroIdAndFactCardIdIn(Long heroId, java.util.Collection<Long> factCardIds);

    List<QuizQuestion> findByEraId(Long eraId);

    /** Boshlang'ich sinov (B34): bir necha ajdodning savollari bitta so'rovda. */
    List<QuizQuestion> findByHeroIdIn(java.util.Collection<Long> heroIds);

    /** Mikro-dars (B71): dars kartochkalariga tayangan savollar. */
    List<QuizQuestion> findByFactCardIdIn(java.util.Collection<Long> factCardIds);

    // ===== Boshqaruv paneli =====

    List<QuizQuestion> findAllByOrderByIdAsc();

    long countByHeroId(Long heroId);

    long countByEraId(Long eraId);

    long countByFactCardId(Long factCardId);

    /** Manbasiz savol — ishonchlilik konturidagi teshik, panel buni alohida sanaydi. */
    long countByFactCardIdIsNull();

    /** Kartochkalar ro'yxati uchun: har biriga nechta savol tayangan (bitta so'rovda). */
    @Query("""
            select q.factCardId, count(q) from QuizQuestion q
             where q.factCardId is not null
             group by q.factCardId
            """)
    List<Object[]> countGroupedByFactCard();

    /** Albom (B48): savoli bor ajdodlar — yopiq kartadagi «mini-test» maslahati uchun. */
    @Query("select q.heroId, count(q) from QuizQuestion q where q.heroId is not null group by q.heroId")
    List<Object[]> countGroupedByHero();
}
