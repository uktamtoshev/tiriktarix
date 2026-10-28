package uz.tiriktarix.chat;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;

import org.junit.jupiter.api.Test;
import uz.tiriktarix.chat.HeroDialogueEngine.DialogueAnswer;
import uz.tiriktarix.config.AppProperties;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.profile.ProfileService;

/**
 * Ruscha javob (V335): faqat kartochkaning tasdiqlangan ruscha fakti yoki
 * ruscha rad javobi — tarjima o'ylab topilmaydi, bo'lmasa null qaytadi va
 * interfeys o'zbekchasini ko'rsatadi.
 */
class ChatServiceTest {

    static final String NO_FACT_RU = "Об этом история умалчивает.";
    static final String OFF_TOPIC_RU = "Пожалуйста, спроси меня обо мне.";

    static ChatService service() {
        AppProperties properties = new AppProperties(null,
                new AppProperties.Chat("Sukut.", "Men haqimda so'ra.", NO_FACT_RU, OFF_TOPIC_RU, "m"),
                null, null, null, null, null);
        return new ChatService(mock(HeroRepository.class), mock(ConversationRepository.class),
                mock(ChatMessageRepository.class), mock(HeroDialogueEngine.class),
                mock(ProfileService.class), properties);
    }

    static FactCard card(String factUz, String factRu) {
        FactCard c = new FactCard();
        c.setFactUz(factUz);
        c.setFactRu(factRu);
        return c;
    }

    @Test
    void russianAnswerIsTheCardsRussianFact() {
        FactCard card = card("Samarqand poytaxt edi.", "Самарканд был столицей.");
        String ru = service().answerRu(new DialogueAnswer(card.getFactUz(), ChatMessage.RefusalType.NONE, card));

        assertEquals("Самарканд был столицей.", ru);
    }

    /** Ruscha fakt yo'q — null: interfeys o'zbekcha aslini ko'rsatadi, tarjima to'qilmaydi. */
    @Test
    void missingRussianFactGivesNull() {
        FactCard card = card("Samarqand poytaxt edi.", "  ");
        assertNull(service().answerRu(new DialogueAnswer(card.getFactUz(), ChatMessage.RefusalType.NONE, card)));
    }

    @Test
    void refusalsAreTranslated() {
        ChatService s = service();
        assertEquals(NO_FACT_RU, s.answerRu(new DialogueAnswer("Sukut.", ChatMessage.RefusalType.NO_FACT, null)));
        assertEquals(OFF_TOPIC_RU, s.answerRu(new DialogueAnswer("So'ra.", ChatMessage.RefusalType.OFF_TOPIC, null)));
    }
}
