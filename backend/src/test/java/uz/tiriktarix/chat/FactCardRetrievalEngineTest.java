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
    static final String NO_FACT_RU = "Об этом история умалчивает";
    static final String OFF_TOPIC_RU = "Пожалуйста, спроси меня обо мне";

    static AppProperties properties() {
        return new AppProperties(null,
                new AppProperties.Chat(NO_FACT, OFF_TOPIC, NO_FACT_RU, OFF_TOPIC_RU, "claude-opus-5"),
                null, null, null, null, null);
    }

    static Hero hero(String nameUz, Integer deathYear, String... onTopic) {
        Hero h = new Hero();
        h.setNameUz(nameUz);
        h.setDeathYear(deathYear);
        h.setOnTopicKeywords(List.of(onTopic));
        return h;
    }

    static Hero russianHero() {
        Hero h = hero("Amir Temur", 1405, "temur");
        h.setNameRu("Амир Темур");
        return h;
    }

    /** Ruscha mavzu va savoli ham bor kartochka (bazadagi V108 ustunlari). */
    static FactCard ruCard(String topicUz, String factUz, String topicRu, String questionRu, String... keywords) {
        FactCard c = card(topicUz, factUz, keywords);
        c.setTopicRu(topicRu);
        c.setQuestionRu(questionRu);
        return c;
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

    // ==================== Ruscha savol (V335) ====================

    /** Taklif tugmasi ruscha mavzuning o'zini yuboradi — o'z kartochkasini topishi shart. */
    @Test
    void russianTopicFindsItsOwnCard() {
        FactCard birth = ruCard("Tug'ilishi", "Keshda tug'ilganman.", "Рождение",
                "Когда и где родился Амир Темур?", "tugil", "kesh");
        FactCard wars = ruCard("Harbiy yurishlar", "Ko'p yurish qildim.", "Военные походы",
                "Какие военные походы совершил Амир Темур?", "jang", "yurish");
        DialogueAnswer answer = engineWith(birth, wars).answer(russianHero(), "Военные походы");

        assertEquals(ChatMessage.RefusalType.NONE, answer.refusalType());
        assertEquals(wars, answer.usedFact());
    }

    /** So'zning boshqa shakli («походах», «основал») ham o'zak bilan topiladi. */
    @Test
    void russianQuestionMatchesByWordStem() {
        FactCard state = ruCard("Davlat", "1370 yilda davlat tuzdim.", "Основание государства",
                "В каком году Амир Темур основал государство?", "davlat", "1370");
        FactCard wars = ruCard("Harbiy yurishlar", "Ko'p yurish qildim.", "Военные походы",
                "Какие военные походы совершил Амир Темур?", "jang", "yurish");
        DialogueAnswer answer = engineWith(state, wars)
                .answer(russianHero(), "Расскажи о своих походах в Индию");

        assertEquals(wars, answer.usedFact());
    }

    /**
     * Ajdod nomi har bir ruscha savolda bor — u kartochkani tanlamasligi kerak:
     * ism aytilgan, lekin javobi yo'q savol halol sukut bilan tugaydi.
     */
    @Test
    void heroNameAloneDoesNotPickACard() {
        FactCard birth = ruCard("Tug'ilishi", "Keshda tug'ilganman.", "Рождение",
                "Когда и где родился Амир Темур?", "tugil");
        FactCard wars = ruCard("Harbiy yurishlar", "Ko'p yurish qildim.", "Военные походы",
                "Какие военные походы совершил Амир Темур?", "jang");
        DialogueAnswer answer = engineWith(birth, wars)
                .answer(russianHero(), "Амир Темур, сколько книг ты прочитал?");

        assertEquals(ChatMessage.RefusalType.NO_FACT, answer.refusalType());
        assertNull(answer.usedFact());
    }

    /** Ism kelishikda («Темура», «Темуре») ham kartochkani tanlamaydi. */
    @Test
    void heroNameInAnotherCaseDoesNotPickACard() {
        FactCard code = ruCard("Tuzuklar", "Tuzuklarimni yozdim.", "«Уложение Темура»",
                "Что за труд «Уложение Темура» и о чём в нём говорится?", "tuzuk");
        FactCard build = ruCard("Bunyodkorlik", "Ko'p bino qurdirdim.", "Созидание",
                "Какие здания были построены при Амире Темуре?", "bino");
        DialogueAnswer answer = engineWith(code, build)
                .answer(russianHero(), "Амир Темур, сколько книг ты прочитал?");

        assertEquals(ChatMessage.RefusalType.NO_FACT, answer.refusalType());
        assertNull(answer.usedFact());
    }

    @Test
    void russianOffTopicQuestionIsSentBack() {
        FactCard wars = ruCard("Harbiy yurishlar", "Ko'p yurish qildim.", "Военные походы",
                "Какие военные походы совершил Амир Темур?", "jang");
        DialogueAnswer answer = engineWith(wars).answer(russianHero(), "Есть рецепт пиццы?");

        assertEquals(ChatMessage.RefusalType.OFF_TOPIC, answer.refusalType());
    }

    @Test
    void stemCutsRussianEndings() {
        assertEquals("поход", FactCardRetrievalEngine.stem("походы"));
        assertEquals("основа", FactCardRetrievalEngine.stem("основание"));
        assertEquals("государс", FactCardRetrievalEngine.stem("государства"));
        assertEquals("семь", FactCardRetrievalEngine.stem("семья"));
        assertEquals("дети", FactCardRetrievalEngine.stem("дети"));
    }

    // ==================== Inglizcha savol ====================

    private static FactCard enCard(String topicUz, String factUz, String topicEn, String questionEn) {
        FactCard c = card(topicUz, factUz);
        c.setTopicEn(topicEn);
        c.setQuestionEn(questionEn);
        c.setFactEn("EN: " + factUz);
        return c;
    }

    /** Inglizcha mavzu (taklif tugmasi matni) o'z kartochkasini topadi. */
    @Test
    void englishQuestionFindsCardByEnglishTopic() {
        FactCardRetrievalEngine engine = engineWith(
                enCard("Davlat asoslashi", "Uz1", "Founding of the state", "Which year did you found the state?"),
                enCard("Harbiy yurishlar", "Uz2", "Military campaigns", "Which campaigns did you lead?"),
                enCard("Oila", "Uz3", "Family", "Who were your children?"),
                enCard("Tug'ilishi", "Uz4", "Birth story", "When were you born?"));
        DialogueAnswer a = engine.answer(russianHero(), "Founding of the state", true);
        assertEquals(ChatMessage.RefusalType.NONE, a.refusalType());
        assertEquals("Uz1", a.textUz());
        assertEquals("Uz2", engine.answer(russianHero(), "Tell me about your military campaigns", true).textUz());
    }

    /** Inglizcha o'zaklar faqat inglizcha rejimda qo'llanadi. */
    @Test
    void englishStemsIgnoredWhenNotEnglish() {
        FactCardRetrievalEngine engine = engineWith(
                enCard("Davlat asoslashi", "Uz1", "Founding of the state", "x"),
                enCard("Oila", "Uz3", "Family", "y"),
                enCard("Tug'ilishi", "Uz4", "Birth story", "z"));
        assertEquals(ChatMessage.RefusalType.OFF_TOPIC, engine.answer(russianHero(), "Founding of the state").refusalType());
    }
}
