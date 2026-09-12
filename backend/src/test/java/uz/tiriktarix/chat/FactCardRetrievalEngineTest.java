package uz.tiriktarix.chat;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import org.junit.jupiter.api.Test;
import uz.tiriktarix.chat.HeroDialogueEngine.DialogueAnswer;
import uz.tiriktarix.config.AppProperties;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.factcard.FactCardRepository;
import uz.tiriktarix.hero.Hero;

/**
 * Loyihaning bosh va'dasi shu yerda tekshiriladi: «II shaklni yaratadi —
 * haqiqat uchun odamlar javob beradi». Javob faqat tasdiqlangan kartochkadan
 * olinishi, kartochkada javob bo'lmasa qahramon ochiq rad etishi, vafotidan
 * keyingi voqealarni esa umuman bilmasligi kerak.
 */
class FactCardRetrievalEngineTest {

    static final String NO_FACT = "Bu haqda tarix sukut saqlaydi";
    static final String OFF_TOPIC = "Iltimos, men haqimda savol ber";

    static AppProperties properties() {
        return new AppProperties(null,
                new AppProperties.Chat(NO_FACT, OFF_TOPIC, "claude-opus-5"),
                null, null, null, null, null);
    }

    static Hero hero(String nameUz, Integer deathYear, String... onTopic) {
        Hero h = new Hero();
        h.setNameUz(nameUz);
        h.setDeathYear(deathYear);
        h.setOnTopicKeywords(List.of(onTopic));
        return h;
    }

    static FactCard card(String topicUz, String factUz, String... keywords) {
        FactCard c = new FactCard();
        c.setTopicUz(topicUz);
        c.setFactUz(factUz);
        c.setKeywords(List.of(keywords));
        c.setVerified(true);
        return c;
    }

    private static FactCardRetrievalEngine engineWith(FactCard... cards) {
        FactCardRepository repo = mock(FactCardRepository.class);
        when(repo.findByHeroIdAndVerifiedTrue(any())).thenReturn(List.of(cards));
        return new FactCardRetrievalEngine(repo, properties());
    }

    // ===================== 1-qoida: javob kartochkadan =====================

    @Test
    void answerComesFromTheCardWordForWord() {
        FactCard samarqand = card("Poytaxt", "Samarqandni poytaxt qilib tanladim.", "samarqand", "poytaxt");
        DialogueAnswer answer = engineWith(samarqand).answer(hero("Amir Temur", 1405), "Poytaxting qayerda edi?");

        assertEquals(ChatMessage.RefusalType.NONE, answer.refusalType());
        assertEquals("Samarqandni poytaxt qilib tanladim.", answer.textUz());
        assertEquals(samarqand, answer.usedFact(), "javob ostida manba kartochkasi turishi shart");
    }

    /** Ko'proq kalit so'z mos kelgan kartochka tanlanadi. */
    @Test
    void bestMatchingCardWins() {
        FactCard weak = card("Tug'ilgan yer", "Shahrisabzda tug'ilganman.", "tugilgan");
        FactCard strong = card("Ulug'bek rasadxonasi", "Nabiram Ulug'bek rasadxona qurdi.", "ulugbek", "rasadxona");
        DialogueAnswer answer = engineWith(weak, strong)
                .answer(hero("Amir Temur", 1405), "Ulug'bek rasadxonasi haqida gapir");

        assertEquals(strong.getFactUz(), answer.textUz());
    }

    /** Bola apostrofni boshqacha yozsa ham kartochka topilishi kerak. */
    @Test
    void apostropheShapeDoesNotHideTheCard() {
        FactCard card = card("Ulug'bek", "Nabiram Ulug'bek — olim edi.", "ulug'bek");
        DialogueAnswer answer = engineWith(card).answer(hero("Amir Temur", 1405), "Ulugʻbek kim edi?");

        assertEquals(ChatMessage.RefusalType.NONE, answer.refusalType());
    }

    // ================ 2 va 3-qoida: ikki darajali rad etish ================

    @Test
    void onTopicQuestionWithoutCardIsHonestSilence() {
        DialogueAnswer answer = engineWith(card("Poytaxt", "Samarqand.", "samarqand"))
                .answer(hero("Amir Temur", 1405, "temur"), "Sen nechta kitob o'qigansan?");

        assertEquals(ChatMessage.RefusalType.NO_FACT, answer.refusalType());
        assertEquals(NO_FACT, answer.textUz());
        assertNull(answer.usedFact(), "rad etishda manba bo'lmaydi");
    }

    @Test
    void offTopicQuestionIsSentBackPolitely() {
        DialogueAnswer answer = engineWith(card("Poytaxt", "Samarqand.", "samarqand"))
                .answer(hero("Amir Temur", 1405, "temur"), "Pizza retsepti bormi");

        assertEquals(ChatMessage.RefusalType.OFF_TOPIC, answer.refusalType());
        assertEquals(OFF_TOPIC, answer.textUz());
    }

    // ==================== 4-qoida: vafot yili chegarasi ====================

    /**
     * Eng muhim tekshiruv: vafotdan keyingi yil so'ralganda kartochka mos
     * kelsa ham javob berilmaydi. Aks holda Amir Temur 1991 yilgi
     * mustaqillik haqida «guvoh» bo'lib qolardi.
     */
    @Test
    void heroKnowsNothingAfterOwnDeath() {
        FactCard card = card("Mustaqillik", "Mustaqillik — 1991 yil.", "mustaqillik", "1991");
        DialogueAnswer answer = engineWith(card).answer(hero("Amir Temur", 1405), "1991 yilda nima bo'ldi?");

        assertEquals(ChatMessage.RefusalType.NO_FACT, answer.refusalType());
        assertNull(answer.usedFact());
    }

    @Test
    void yearsBeforeDeathStayAnswerable() {
        FactCard card = card("Yurish", "1398 yilda Hindistonga yurish qildim.", "1398", "hindiston");
        DialogueAnswer answer = engineWith(card).answer(hero("Amir Temur", 1405), "1398 yilda qayerda eding?");

        assertEquals(ChatMessage.RefusalType.NONE, answer.refusalType());
    }

    /**
     * Vafot sanasi manbada yo'q ajdodlar (To'maris, Shiroq) — chegara
     * qo'llanmaydi, yil aytilgan savol suhbatni uzmasligi kerak.
     */
    @Test
    void heroWithUnknownDeathYearIsNotCutOff() {
        FactCard card = card("Jang", "Forslar bilan jang qildim.", "jang", "fors");
        DialogueAnswer answer = engineWith(card).answer(hero("To'maris", null), "1991 yilda jang bo'lganmi?");

        assertEquals(ChatMessage.RefusalType.NONE, answer.refusalType());
    }

    /** Umuman kartochkasi yo'q ajdod ham xato bermaydi — jim qoladi. */
    @Test
    void heroWithoutCardsRefusesInsteadOfFailing() {
        DialogueAnswer answer = engineWith().answer(hero("Shiroq", null, "shiroq"), "Kim eding?");

        assertEquals(ChatMessage.RefusalType.NO_FACT, answer.refusalType());
    }
}
