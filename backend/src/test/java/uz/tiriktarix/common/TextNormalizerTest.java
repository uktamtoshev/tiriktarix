package uz.tiriktarix.common;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import org.junit.jupiter.api.Test;

/**
 * Matn normallashtirish — suhbat qoidalarining poydevori. Agar apostrof
 * ko'rinishlari bir xilga kelmasa, bola «o'zbek» deb yozganda kartochkadagi
 * «oʻzbek» kalit so'zi topilmaydi va qahramon bekordan-bekor jim qoladi.
 * Yil ajratish esa vafot chegarasini ushlab turadi.
 */
class TextNormalizerTest {

    @Test
    void allApostropheShapesBecomeOne() {
        // Klaviatura, Unicode va «aqlli» apostroflar — hammasi bir xil natija
        String expected = TextNormalizer.normalize("o'zbek");
        assertEquals(expected, TextNormalizer.normalize("oʻzbek"));
        assertEquals(expected, TextNormalizer.normalize("o`zbek"));
        assertEquals(expected, TextNormalizer.normalize("o’zbek"));
        assertEquals(expected, TextNormalizer.normalize("O‘ZBEK"));
    }

    /**
     * Kirill matni saqlanadi (rus tarixi kontenti shu alifboda), lekin
     * o'zbekcha «ў» va «ғ» lotin juftiga keltiriladi — aralash yozuvda
     * kalit so'z yo'qolib qolmasin.
     */
    @Test
    void uzbekCyrillicPairsBecomeLatinAndTheRestSurvives() {
        assertEquals("тogри", TextNormalizer.normalize("Тўғри"));
        assertEquals("пётр первый", TextNormalizer.normalize("Пётр Первый"));
    }

    @Test
    void punctuationDoesNotBreakKeywordSearch() {
        assertEquals("samarqandni kim qurgan", TextNormalizer.normalize("  Samarqandni — kim qurgan?!  "));
    }

    @Test
    void nullIsEmptyNotCrash() {
        assertEquals("", TextNormalizer.normalize(null));
        assertTrue(TextNormalizer.extractYears(null).isEmpty());
    }

    @Test
    void yearsAreTakenFromThreeAndFourDigits() {
        assertEquals(List.of(1405), TextNormalizer.extractYears("1405 yilda nima bo'ldi"));
        assertEquals(List.of(985), TextNormalizer.extractYears("985 yil"));
        assertEquals(List.of(1370, 1405), TextNormalizer.extractYears("1370-1405 yillar"));
    }

    /**
     * Ikki xonali son yil emas: «10 yoshda» vafot chegarasini ishga
     * tushirmasligi kerak, aks holda qahramon bekorga rad etadi.
     */
    @Test
    void shortNumbersAreNotYears() {
        assertTrue(TextNormalizer.extractYears("10 yoshda nima qilgansan").isEmpty());
    }
}
