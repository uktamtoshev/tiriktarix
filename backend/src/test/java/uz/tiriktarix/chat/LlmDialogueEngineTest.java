package uz.tiriktarix.chat;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static uz.tiriktarix.chat.FactCardRetrievalEngineTest.NO_FACT;
import static uz.tiriktarix.chat.FactCardRetrievalEngineTest.card;
import static uz.tiriktarix.chat.FactCardRetrievalEngineTest.hero;
import static uz.tiriktarix.chat.FactCardRetrievalEngineTest.properties;

import com.anthropic.client.AnthropicClient;
import java.util.List;
import org.junit.jupiter.api.Test;
import uz.tiriktarix.chat.HeroDialogueEngine.DialogueAnswer;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.factcard.FactCardRepository;

/**
 * LLM dvigateli modelga faqat SHAKLNI ishonadi. Bu yerda tekshiriladigan narsa
 * — model ishtirokisiz bajariladigan qismlar: vafot chegarasi modelga
 * yuborilmasdan ishlashi va har qanday nosozlikda suhbat kalit so'z rejimiga
 * o'tib, uzilmasligi.
 */
class LlmDialogueEngineTest {

    private static FactCardRepository repositoryWith(FactCard... cards) {
        FactCardRepository repo = mock(FactCardRepository.class);
        when(repo.findByHeroIdAndVerifiedTrue(any())).thenReturn(List.of(cards));
        return repo;
    }

    private static LlmDialogueEngine engine(AnthropicClient client, FactCardRepository repo) {
        return new LlmDialogueEngine(client, new FactCardRetrievalEngine(repo, properties()),
                repo, properties());
    }

    /**
     * Vafot chegarasi modeldan oldin ishlaydi: so'rov umuman yuborilmaydi.
     * Shu bilan qoida modelning kayfiyatiga bog'liq bo'lmay qoladi (va bir
     * tanga ham behuda sarflanmaydi).
     */
    @Test
    void afterDeathQuestionNeverReachesTheModel() {
        AnthropicClient client = mock(AnthropicClient.class);
        FactCard card = card("Mustaqillik", "Mustaqillik — 1991 yil.", "mustaqillik", "1991");

        DialogueAnswer answer = engine(client, repositoryWith(card))
                .answer(hero("Amir Temur", 1405), "1991 yilda nima bo'ldi?");

        assertEquals(ChatMessage.RefusalType.NO_FACT, answer.refusalType());
        assertEquals(NO_FACT, answer.textUz());
        verifyNoInteractions(client);
    }

    /** Tasdiqlangan kartochkasi yo'q ajdodda modelga bormaydi — uydirmaga asos yo'q. */
    @Test
    void heroWithoutVerifiedCardsNeverReachesTheModel() {
        AnthropicClient client = mock(AnthropicClient.class);

        DialogueAnswer answer = engine(client, repositoryWith())
                .answer(hero("Shiroq", null, "shiroq"), "Kim eding?");

        assertEquals(ChatMessage.RefusalType.NO_FACT, answer.refusalType());
        verifyNoInteractions(client);
    }

    /**
     * API kaliti tugasa yoki tarmoq uzilsa — suhbat o'lmaydi, kalit so'z
     * rejimi javobni o'sha tasdiqlangan kartochkadan beradi.
     */
    @Test
    void modelFailureFallsBackToKeywordSearch() {
        AnthropicClient client = mock(AnthropicClient.class);
        when(client.messages()).thenThrow(new IllegalStateException("API kaliti yo'q"));
        FactCard samarqand = card("Poytaxt", "Samarqandni poytaxt qilib tanladim.", "samarqand", "poytaxt");

        DialogueAnswer answer = engine(client, repositoryWith(samarqand))
                .answer(hero("Amir Temur", 1405), "Poytaxting qayerda edi?");

        assertEquals(ChatMessage.RefusalType.NONE, answer.refusalType());
        assertEquals(samarqand.getFactUz(), answer.textUz());
        assertEquals(samarqand, answer.usedFact(), "zaxira rejimda ham manba ko'rsatiladi");
    }

    /** Nosozlik javobni o'ylab topishga aylanmaydi: kartochka mos kelmasa — rad. */
    @Test
    void modelFailureStillRefusesWhenNoCardMatches() {
        AnthropicClient client = mock(AnthropicClient.class);
        when(client.messages()).thenThrow(new IllegalStateException("tarmoq uzildi"));

        DialogueAnswer answer = engine(client, repositoryWith(card("Poytaxt", "Samarqand.", "samarqand")))
                .answer(hero("Amir Temur", 1405, "temur"), "Sen nechta kitob o'qigansan?");

        assertEquals(ChatMessage.RefusalType.NO_FACT, answer.refusalType());
        assertEquals(NO_FACT, answer.textUz());
    }
}
