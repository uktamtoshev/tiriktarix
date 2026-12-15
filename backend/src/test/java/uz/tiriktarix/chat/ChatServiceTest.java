package uz.tiriktarix.chat;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import uz.tiriktarix.chat.HeroDialogueEngine.DialogueAnswer;
import uz.tiriktarix.config.AppProperties;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.hero.Hero;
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

    // ===== Inglizcha javob (LLM tarjimasi; rad javoblari qat'iy) =====

    @Test
    void englishRefusalsAreFixedTexts() {
        ChatService s = service();
        assertEquals(ChatService.REFUSAL_NO_FACT_EN,
                s.answerEn(new DialogueAnswer("Sukut.", ChatMessage.RefusalType.NO_FACT, null)));
        assertEquals(ChatService.REFUSAL_OFF_TOPIC_EN,
                s.answerEn(new DialogueAnswer("So'ra.", ChatMessage.RefusalType.OFF_TOPIC, null)));
    }

    /** Inglizcha tarjima yo'q (retrieval rejimi) — null: interfeys o'zbekchasini ko'rsatadi. */
    @Test
    void englishFactAnswerIsEngineTranslationOrNull() {
        ChatService s = service();
        assertEquals("Samarkand was the capital.", s.answerEn(
                new DialogueAnswer("Samarqand poytaxt edi.", ChatMessage.RefusalType.NONE, null, "Samarkand was the capital.")));
        assertNull(s.answerEn(new DialogueAnswer("Samarqand poytaxt edi.", ChatMessage.RefusalType.NONE, null)));
    }

    @Test
    void englishAskUsesEnglishEngineAndReturnsAnswerEn() {
        Rig rig = new Rig();
        when(rig.engine.answer(any(), any(), org.mockito.ArgumentMatchers.eq(true))).thenReturn(
                new DialogueAnswer("Javob", ChatMessage.RefusalType.NONE, card("Fakt.", null), "Answer"));
        ChatService.ChatAnswer a = rig.service.ask("temur", "c1", "savol", true);
        assertEquals("Javob", a.answerUz());
        assertEquals("Answer", a.answerEn());
        // Oddiy so'rovda inglizcha javob umuman so'ralmaydi
        assertNull(rig.ask(ChatMessage.RefusalType.NONE).answerEn());
    }

    // ===== Suhbat uchun XP (B19) =====

    /** Mock bilan yig'ilgan xizmat: ajdod, suhbat va xabarlar ro'yxati sinov ichida boshqariladi. */
    static class Rig {
        final HeroDialogueEngine engine = mock(HeroDialogueEngine.class);
        final ProfileService profiles = mock(ProfileService.class);
        final ChatMessageRepository messages = mock(ChatMessageRepository.class);
        final List<ChatMessage> history = new ArrayList<>();
        final ChatService service;
        final Hero hero = new Hero();

        Rig() {
            ReflectionTestUtils.setField(hero, "id", 1L);
            HeroRepository heroes = mock(HeroRepository.class);
            when(heroes.findBySlug("temur")).thenReturn(Optional.of(hero));
            ConversationRepository conversations = mock(ConversationRepository.class);
            Conversation conversation = new Conversation(1L, "c1");
            ReflectionTestUtils.setField(conversation, "id", 10L);
            when(conversations.findFirstByClientIdAndHeroIdOrderByStartedAtDesc("c1", 1L))
                    .thenReturn(Optional.of(conversation));
            when(messages.findByConversationIdOrderByCreatedAt(10L)).thenAnswer(inv -> new ArrayList<>(history));
            when(messages.save(any())).thenAnswer(inv -> {
                ChatMessage m = inv.getArgument(0);
                history.add(m);
                return m;
            });
            AppProperties properties = new AppProperties(null,
                    new AppProperties.Chat("Sukut.", "Men haqimda so'ra.", NO_FACT_RU, OFF_TOPIC_RU, "m"),
                    null, null, null, null, null);
            service = new ChatService(heroes, conversations, messages, engine, profiles, properties);
        }

        ChatService.ChatAnswer ask(ChatMessage.RefusalType type) {
            FactCard fact = type == ChatMessage.RefusalType.NONE ? card("Fakt.", null) : null;
            when(engine.answer(any(), any())).thenReturn(new DialogueAnswer("Javob", type, fact));
            return service.ask("temur", "c1", "savol");
        }
    }

    @Test
    void kunningBirinchiFaktJavobi2XpBerib_keyingilari0() {
        Rig rig = new Rig();

        assertEquals(ChatService.CHAT_XP, rig.ask(ChatMessage.RefusalType.NONE).xpEarned());
        verify(rig.profiles).recordActivity("c1", 2);

        assertEquals(0, rig.ask(ChatMessage.RefusalType.NONE).xpEarned());
        verify(rig.profiles).recordActivity("c1", 0);
    }

    @Test
    void radJavoblarXpBermaydi_vaBirinchiFaktniYutmaydi() {
        Rig rig = new Rig();

        assertEquals(0, rig.ask(ChatMessage.RefusalType.NO_FACT).xpEarned());
        assertEquals(0, rig.ask(ChatMessage.RefusalType.OFF_TOPIC).xpEarned());
        // Rad javoblardan keyin ham birinchi fakt javobi XP beradi
        assertEquals(2, rig.ask(ChatMessage.RefusalType.NONE).xpEarned());
    }

    @Test
    void kechagiFaktJavobiBugungiXpgaToskinlikQilmaydi() {
        Rig rig = new Rig();
        ChatMessage yesterday = new ChatMessage(10L, ChatMessage.Role.HERO, "x", ChatMessage.RefusalType.NONE, 5L);
        ReflectionTestUtils.setField(yesterday, "createdAt", OffsetDateTime.now().minusDays(2));
        rig.history.add(yesterday);

        assertEquals(2, rig.ask(ChatMessage.RefusalType.NONE).xpEarned());
    }
}
