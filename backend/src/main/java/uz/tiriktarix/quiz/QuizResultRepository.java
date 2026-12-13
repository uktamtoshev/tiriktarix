package uz.tiriktarix.quiz;

import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface QuizResultRepository extends JpaRepository<QuizResult, Long> {

    List<QuizResult> findByProfileIdOrderByCreatedAtDesc(Long profileId);

    // ===== «XP faqat birinchi urinish uchun» tekshiruvlari =====

    /** era:/hero: — natija qiyinlik qo'shimchasi bilan saqlanadi, prefiks yetadi. */
    boolean existsByProfileIdAndScopeStartingWith(Long profileId, String scopePrefix);

    /** Butun sinf uchun bitta so'rov (jadval: N+1 siz). */
    List<QuizResult> findByProfileIdInAndScopeStartingWithAndCreatedAtAfter(
            java.util.Collection<Long> profileIds, String scopePrefix, OffsetDateTime after);

    List<QuizResult> findByProfileIdInAndScopeAndCreatedAtAfter(
            java.util.Collection<Long> profileIds, String scope, OffsetDateTime after);

    /** film:{id} — scope aynan shu ko'rinishda saqlanadi. */
    boolean existsByProfileIdAndScope(Long profileId, String scope);

    /**
     * «Ikkinchi imkoniyat» (V339): avvalgi eng yaxshi natijani topish uchun.
     * era:/hero: — barcha qiyinliklar birga (prefiks «era:x:»).
     */
    List<QuizResult> findByProfileIdAndScopeStartingWith(Long profileId, String scopePrefix);

    /** film:{id} — scope aynan shu ko'rinishda saqlanadi. */
    List<QuizResult> findByProfileIdAndScope(Long profileId, String scope);

    /** Kunlik topishmoq: bugungi (Toshkent) urinish bormi. */
    boolean existsByProfileIdAndScopeAndCreatedAtAfter(Long profileId, String scope,
                                                       OffsetDateTime after);

    /**
     * «Bugun» bloki (B02): berilgan vaqtdan keyingi sinovlar soni, topishmoqdan
     * tashqari (u alohida topshiriq).
     */
    long countByProfileIdAndScopeNotAndCreatedAtAfter(Long profileId, String scope,
                                                      OffsetDateTime after);

    // ===== Mikro-dars (B71) =====

    /**
     * Mavzu bo'yicha o'tilgan turli darslar soni. Prefiks «lesson:era:temuriylar:» —
     * oxiridagi ikki nuqta qo'shni davr kodini ushlamaydi.
     */
    @Query("""
            select count(distinct r.scope) from QuizResult r
             where r.profileId = :profileId and r.scope like concat(:prefix, '%')
            """)
    long countDistinctScopeStartingWith(@Param("profileId") Long profileId,
                                        @Param("prefix") String prefix);

    /** Mavzu bo'yicha dars urinishlari soni (takrorlar bilan) — sikl tugagach aylanish uchun. */
    long countByProfileIdAndScopeStartingWith(Long profileId, String scopePrefix);

    // ===== Boshqaruv paneli =====

    long countByCreatedAtAfter(OffsetDateTime since);

    void deleteByProfileId(Long profileId);

    /**
     * Kunlik faollik grafigi. Sana Toshkent mintaqasida hisoblanadi — aks holda
     * kechqurungi sinovlar ertangi kunga tushib qolardi.
     */
    @Query(value = """
            select to_char((created_at at time zone 'Asia/Tashkent')::date, 'YYYY-MM-DD') as day,
                   count(*)                                                                as attempts,
                   coalesce(sum(score), 0)                                                 as correct,
                   coalesce(sum(total), 0)                                                 as asked
              from quiz_results
             where created_at >= :since
             group by day
             order by day
            """, nativeQuery = true)
    List<Object[]> dailyActivity(@Param("since") OffsetDateTime since);

    // ===== Reyting jadvali: davr bo'yicha kesim =====

    /**
     * Davr ichida yig'ilgan XP — profil bo'yicha jamlangan holda, kamayish
     * tartibida.
     *
     * NEGA SHUNDAY. `learner_profiles.xp` faqat JAMI qiymatni saqlaydi, unda
     * tarix yo'q. «Hafta» va «oy» kesimini olish uchun yagona manba —
     * `quiz_results`: har bir yozuvda `xp_earned` va `created_at` bor.
     * XP hisoblash mantig'iga tegilmaydi, faqat mavjud yozuvlar o'qiladi.
     */
    @Query("""
            select r.profileId, coalesce(sum(r.xpEarned), 0) as gained
              from QuizResult r
             where r.createdAt >= :since
             group by r.profileId
            having coalesce(sum(r.xpEarned), 0) > 0
             order by gained desc, r.profileId asc
            """)
    List<Object[]> xpEarnedSince(@Param("since") OffsetDateTime since);

    /** Eng ko'p yechilgan sinovlar: `hero:{slug}` / `era:{code}` / `riddle`. */
    @Query("""
            select r.scope, count(r), coalesce(avg(cast(r.score as double) / r.total), 0)
              from QuizResult r
             group by r.scope
             order by count(r) desc
            """)
    List<Object[]> scopePopularity();

    // ===== O'qituvchi hisoboti (V320) =====

    long countByProfileId(Long profileId);

    long countByProfileIdAndCreatedAtAfter(Long profileId, OffsetDateTime since);

    /** Ota-ona kartasi (B50): oynadagi natijalar. */
    List<QuizResult> findByProfileIdAndCreatedAtAfterOrderByCreatedAtDesc(Long profileId, OffsetDateTime after);

    // ===== O'qituvchi topshiriqlari (V337) =====

    /**
     * era:/hero: topshirig'i: topshiriq berilgandan keyingi natijalar. Prefiks
     * «era:temuriylar:» — oxiridagi ikki nuqta qo'shni davr kodini ushlamaydi.
     */
    List<QuizResult> findByProfileIdAndScopeStartingWithAndCreatedAtAfter(
            Long profileId, String scopePrefix, OffsetDateTime after);

    /** film:{id} — scope aynan shu ko'rinishda saqlanadi. */
    List<QuizResult> findByProfileIdAndScopeAndCreatedAtAfter(Long profileId, String scope,
                                                              OffsetDateTime after);

    // ===== «Kim bu?» kun jumbog'i (B47, indeks V352) =====

    /** «Kim bu?» (B47): bugun shu jumboqni tugatganlar (yutgan va yutqazgan). */
    long countByScopeAndCreatedAtAfter(String scope, OffsetDateTime since);

    /** «Kim bu?» (B47): bugun topganlar (score &gt; 0). */
    long countByScopeAndScoreGreaterThanAndCreatedAtAfter(String scope, int score, OffsetDateTime since);
}
