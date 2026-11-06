package uz.tiriktarix.quiz;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Modifier;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.LongStream;
import org.junit.jupiter.api.Test;

/**
 * Kunlik topishmoq tanlovi. Bankda savollar qahramon bo'yicha guruhlab
 * turadi, shuning uchun qo'shni kunlar qo'shni id larni bermasligi — asosiy
 * talab. Qolgan ikkitasi: bir kunda bitta savol (deterministik) va sikl
 * davomida har bir savol aynan bir marta (permutatsiya).
 */
class QuizServiceRiddleTest {

    private static final List<Long> IDS = LongStream.rangeClosed(1, 400).boxed().toList();

    @Test
    void birKundaBittaSavol() {
        assertEquals(QuizService.riddleIdForDay(20_000, IDS), QuizService.riddleIdForDay(20_000, IDS));
        assertEquals(QuizService.riddleIdForDay(-3, IDS), QuizService.riddleIdForDay(-3, IDS));
    }

    @Test
    void siklDavomidaHarSavolBirMarta() {
        Set<Long> seen = new HashSet<>();
        for (long day = 20_000; day < 20_000 + IDS.size(); day++) {
            seen.add(QuizService.riddleIdForDay(day, IDS));
        }
        assertEquals(IDS.size(), seen.size(), "sikl ichida takror yoki tushib qolgan savol bor");
    }

    @Test
    void qoshniKunlarQoshniSavollarniBermaydi() {
        // 20 talik qahramon guruhlari: qo'shni kun bir guruhga tushsa — bu klaster
        int sameGroup = 0;
        int days = 300;
        for (long day = 20_000; day < 20_000 + days; day++) {
            long a = QuizService.riddleIdForDay(day, IDS);
            long b = QuizService.riddleIdForDay(day + 1, IDS);
            if ((a - 1) / 20 == (b - 1) / 20) sameGroup++;
        }
        // Tasodifiy tanlovda kutilma ~5 % (20/400); eski usulda 95 % edi.
        assertTrue(sameGroup < days * 0.15, "qo'shni kunlar bir guruhga tushdi: " + sameGroup + "/" + days);
    }

    @Test
    void bankKengaysaHamIshlaydi() {
        List<Long> bigger = LongStream.rangeClosed(1, 401).boxed().toList();
        long id = QuizService.riddleIdForDay(20_000, bigger);
        assertTrue(id >= 1 && id <= 401);
    }

    @Test
    void mixOchiqVaQiymatiOzgarmagan() throws NoSuchMethodException {
        // «Bugun» bloki (DailyQuestService) mix ni paketdan tashqaridan chaqiradi;
        // qiymat o'zgarsa topishmoq va kunlik to'plam hamma bolada siljib ketadi.
        int modifiers = QuizService.class.getDeclaredMethod("mix", long.class).getModifiers();
        assertTrue(Modifier.isPublic(modifiers) && Modifier.isStatic(modifiers));
        assertEquals(6238072747940578789L, QuizService.mix(1L));
        assertEquals(-6387817139659442654L, QuizService.mix(42L));
    }
}
