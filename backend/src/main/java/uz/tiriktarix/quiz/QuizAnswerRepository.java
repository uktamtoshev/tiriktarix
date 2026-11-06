package uz.tiriktarix.quiz;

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

    /** Profil o'chirilganda (bazada CASCADE ham bor — bu aniq chaqiruv uchun). */
    void deleteByProfileId(Long profileId);
}
