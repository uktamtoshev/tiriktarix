package uz.tiriktarix.chat;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.chat.ProbeService.ProbeQuestion;
import uz.tiriktarix.chat.ProbeService.ProbeResult;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.factcard.FactCardRepository;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.ProfileService;

/**
 * «Meni sinab ko'r» (B19): savol tanlash, variantlar, javobni tekshirish va XP.
 * Hammasi moklar bilan — baza ham, LLM ham kerak emas.
 */
class ProbeServiceTest {

    private static final long HERO_ID = 7L;
    private static final long CONV_ID = 100L;
    private static final String CLIENT = "client-1";

    private final HeroRepository heroes = mock(HeroRepository.class);
    private final ConversationRepository conversations = mock(ConversationRepository.class);
    private final ChatMessageRepository messages = mock(ChatMessageRepository.class);
    private final ChatProbeRepository probes = mock(ChatProbeRepository.class);
    private final FactCardRepository factCards = mock(FactCardRepository.class);
    private final ProfileService profiles = mock(ProfileService.class);
    private final ProbeService service =
            new ProbeService(heroes, conversations, messages, probes, factCards, profiles);

    private final List<ChatProbe> stored = new ArrayList<>();
    private final LearnerProfile profile = new LearnerProfile(CLIENT);
    private long nextProbeId = 1;

    ProbeServiceTest() {
        Hero hero = new Hero();
        ReflectionTestUtils.setField(hero, "id", HERO_ID);
        when(heroes.findBySlug("temur")).thenReturn(Optional.of(hero));
        Conversation conversation = new Conversation(HERO_ID, CLIENT);
        ReflectionTestUtils.setField(conversation, "id", CONV_ID);
        when(conversations.findFirstByClientIdAndHeroIdOrderByStartedAtDesc(CLIENT, HERO_ID))
                .thenReturn(Optional.of(conversation));
        when(probes.save(any())).thenAnswer(inv -> {
            ChatProbe p = inv.getArgument(0);
            if (p.getId() == null) {
                ReflectionTestUtils.setField(p, "id", nextProbeId++);
                stored.add(p);
            }
            return p;
        });
        // Yangisi birinchi
        when(probes.findByConversationIdOrderByCreatedAtDesc(CONV_ID)).thenAnswer(inv -> {
            List<ChatProbe> copy = new ArrayList<>(stored);
            java.util.Collections.reverse(copy);
            return copy;
        });
        when(probes.findById(any())).thenAnswer(inv ->
                stored.stream().filter(p -> p.getId().equals(inv.getArgument(0))).findFirst());
        when(probes.countByConversationIdAndCorrectIsNotNull(CONV_ID)).thenAnswer(inv ->
                stored.stream().filter(p -> p.getCorrect() != null).count());
        when(probes.existsByConversationIdAndFactCardIdAndCorrectTrue(eq(CONV_ID), any())).thenAnswer(inv ->
                stored.stream().anyMatch(p -> Boolean.TRUE.equals(p.getCorrect())
                        && p.getFactCardId().equals(inv.getArgument(1))));
        when(profiles.recordActivity(any(), anyInt())).thenAnswer(inv -> {
            profile.addXp(inv.getArgument(1));
            return profile;
        });
        ReflectionTestUtils.setField(profile, "id", 5L);
    }

    private static FactCard card(long id, String question, String fact, String factRu, String... keywords) {
        FactCard c = new FactCard();
        ReflectionTestUtils.setField(c, "id", id);
        c.setHeroId(HERO_ID);
        c.setQuestionUz(question);
        c.setFactUz(fact);
        c.setFactRu(factRu);
        c.setKeywords(List.of(keywords));
        c.setSource("Manba " + id);
        c.setVerified(true);
        return c;
    }

    /** Uch kartochka: 1 — tug'ilgan joy, 2 — poytaxt, 3 — yurish. */
    private List<FactCard> threeCards() {
        List<FactCard> cards = List.of(
                card(1, "Qayerda tug'ilgansan?", "Shahrisabz yaqinida tug'ilgan.", "Родился близ Шахрисабза.",
                        "tugilgan", "shahrisabz"),
                card(2, "Poytaxting qayer edi?", "Poytaxt Samarqand edi.", "Столицей был Самарканд.",
                        "poytaxt", "samarqand"),
                card(3, "Qaysi yurishlarni qilgansan?", "Hindistonga yurish qilgan.", "Совершил поход в Индию.",
                        "yurish", "hindiston"));
        when(factCards.findByHeroIdAndVerifiedTrue(HERO_ID)).thenReturn(new ArrayList<>(cards));
        return cards;
    }

    private void heroSaid(long cardId, OffsetDateTime at) {
        ChatMessage m = new ChatMessage(CONV_ID, ChatMessage.Role.HERO, "x", ChatMessage.RefusalType.NONE, cardId);
        ReflectionTestUtils.setField(m, "createdAt", at);
        said.add(m);
        when(messages.findByConversationIdOrderByCreatedAt(CONV_ID)).thenReturn(said);
    }

    private final List<ChatMessage> said = new ArrayList<>();

    private ProbeQuestion askAndFind(long wantedCardId) {
        ProbeQuestion q = service.next("temur", CLIENT);
        assertEquals(wantedCardId, q.factCardId());
        return q;
    }

    // ===== next() =====

    @Test
    void savolMuhokamaQilinganKartochkadanBeriladi() {
        threeCards();
        OffsetDateTime now = OffsetDateTime.now();
        heroSaid(3, now.minusMinutes(5));
        heroSaid(2, now.minusMinutes(1));

        ProbeQuestion q = service.next("temur", CLIENT);

        // Eng yangi muhokama qilingan — 2-kartochka; 1-kartochka (muhokama qilinmagan) emas
        assertEquals(2L, q.factCardId());
        assertEquals("Poytaxting qayer edi?", q.questionUz());
        assertNull(q.questionRu());
        assertEquals(0, q.answered());
    }

    @Test
    void variantlarUchtaVaMaqsadFaktiniOz_ichigaOladi() {
        List<FactCard> cards = threeCards();
        heroSaid(2, OffsetDateTime.now());

        ProbeQuestion q = service.next("temur", CLIENT);

        assertEquals(3, q.optionsUz().size());
        assertTrue(q.optionsUz().contains(cards.get(1).getFactUz()));
        // Qolgan ikkitasi — shu ajdodning boshqa kartochkalari faktlari
        assertTrue(q.optionsUz().contains(cards.get(0).getFactUz()));
        assertTrue(q.optionsUz().contains(cards.get(2).getFactUz()));
        assertNotNull(q.optionsRu());
        assertEquals(3, q.optionsRu().size());
    }

    @Test
    void ruscha_matnYoq_bolsaOptionsRuNull() {
        List<FactCard> cards = threeCards();
        cards.get(0).setFactRu(" ");
        heroSaid(2, OffsetDateTime.now());

        assertNull(service.next("temur", CLIENT).optionsRu());
    }

    @Test
    void variantTartibiBirXilProbaUchunBarqaror() {
        List<FactCard> cards = threeCards();
        ProbeService.Options a = ProbeService.buildOptions(CONV_ID, 9L, cards.get(1), cards);
        ProbeService.Options b = ProbeService.buildOptions(CONV_ID, 9L, cards.get(1), cards);

        assertEquals(a, b);
        assertEquals(cards.get(1).getFactUz(), a.uz().get(a.correctIndex()));
        assertEquals("Столицей был Самарканд.", a.ru().get(a.correctIndex()));
    }

    @Test
    void toGriJavobBerilganKartochkaTakrorlanmaydi() {
        threeCards();
        OffsetDateTime now = OffsetDateTime.now();
        heroSaid(3, now.minusMinutes(5));
        heroSaid(2, now.minusMinutes(1));

        ProbeQuestion first = askAndFind(2);
        service.answer("temur", CLIENT, first.probeId(), correctIndexOf(first, "Poytaxt Samarqand edi."), null);

        // 2 hal qilindi; muhokama qilinganlardan faqat 3 qoldi
        askAndFind(3);
    }

    @Test
    void muhokamaTugasaQolganKartochkalarIdTartibida() {
        threeCards();
        heroSaid(2, OffsetDateTime.now());

        ProbeQuestion first = askAndFind(2);
        service.answer("temur", CLIENT, first.probeId(), correctIndexOf(first, "Poytaxt Samarqand edi."), null);

        // Muhokamada boshqa kartochka yo'q: qolganlar 1 va 3; siljish = proba soni (1) -> 3
        ProbeQuestion second = service.next("temur", CLIENT);
        assertEquals(3L, second.factCardId());
        assertEquals(1, second.answered());
    }

    @Test
    void xatoQilinganKartochkaDarrovQaytmaydi() {
        threeCards();
        OffsetDateTime now = OffsetDateTime.now();
        heroSaid(3, now.minusMinutes(5));
        heroSaid(2, now.minusMinutes(1));

        ProbeQuestion first = askAndFind(2);
        service.answer("temur", CLIENT, first.probeId(), wrongIndexOf(first, "Poytaxt Samarqand edi."), null);

        // 3 hali so'ralmagan — u birinchi; keyin eng erta so'ralgan (2) qaytadi
        ProbeQuestion second = askAndFind(3);
        service.answer("temur", CLIENT, second.probeId(), wrongIndexOf(second, "Hindistonga yurish qilgan."), null);
        askAndFind(2);
    }

    @Test
    void kartochkaYetarliEmas404() {
        when(factCards.findByHeroIdAndVerifiedTrue(HERO_ID)).thenReturn(List.of(
                card(1, "Savol?", "Fakt.", null, "fakt")));

        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> service.next("temur", CLIENT));
        assertEquals(HttpStatus.NOT_FOUND, e.getStatusCode());
    }

    @Test
    void suhbatYoqBolsaSavolBerilmaydiVaSuhbatYaratilmaydi() {
        threeCards();
        when(conversations.findFirstByClientIdAndHeroIdOrderByStartedAtDesc(CLIENT, HERO_ID))
                .thenReturn(Optional.empty());

        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> service.next("temur", CLIENT));

        assertEquals(HttpStatus.NOT_FOUND, e.getStatusCode());
        org.mockito.Mockito.verify(conversations, org.mockito.Mockito.never()).save(any());
        org.mockito.Mockito.verify(probes, org.mockito.Mockito.never()).save(any());
    }

    @Test
    void ajdodKartochkaliJavobBermaganSuhbatdaSavolBerilmaydi() {
        threeCards();
        // Suhbat bor, lekin ajdod hali birorta kartochkali javob bermagan

        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> service.next("temur", CLIENT));

        assertEquals(HttpStatus.NOT_FOUND, e.getStatusCode());
        org.mockito.Mockito.verify(probes, org.mockito.Mockito.never()).save(any());
    }

    @Test
    void savolsizKartochkaSinovgaKirmaydi() {
        when(factCards.findByHeroIdAndVerifiedTrue(HERO_ID)).thenReturn(List.of(
                card(1, "Savol?", "Fakt bir.", null, "bir"),
                card(2, "  ", "Fakt ikki.", null, "ikki")));

        assertThrows(ResponseStatusException.class, () -> service.next("temur", CLIENT));
    }

    // ===== answer() =====

    private static int correctIndexOf(ProbeQuestion q, String fact) {
        return q.optionsUz().indexOf(fact);
    }

    private static int wrongIndexOf(ProbeQuestion q, String fact) {
        return q.optionsUz().indexOf(fact) == 0 ? 1 : 0;
    }

    @Test
    void variantTanlashToGriVaNotogri() {
        threeCards();
        heroSaid(2, OffsetDateTime.now());
        ProbeQuestion q = service.next("temur", CLIENT);

        ProbeResult wrong = service.answer("temur", CLIENT, q.probeId(), wrongIndexOf(q, "Poytaxt Samarqand edi."), null);

        assertFalse(wrong.correct());
        assertEquals(0, wrong.xpEarned());
        // Noto'g'ri javobda ham kartochkaning o'z matni va manbasi qaytadi, to'qilgani yo'q
        assertEquals("Poytaxt Samarqand edi.", wrong.factUz());
        assertEquals("Столицей был Самарканд.", wrong.factRu());
        assertEquals("Manba 2", wrong.source());
        assertEquals(Boolean.FALSE, stored.get(0).getCorrect());

        ProbeQuestion q2 = service.next("temur", CLIENT);
        ProbeResult right = service.answer("temur", CLIENT, q2.probeId(), correctIndexOf(q2, q2.optionsUz().stream()
                .filter(o -> o.equals(factOf(q2.factCardId()))).findFirst().orElseThrow()), null);
        assertTrue(right.correct());
        assertEquals(ProbeService.PROBE_XP, right.xpEarned());
        assertEquals(ProbeService.PROBE_XP, right.totalXp());
        assertEquals(2, right.answered());
    }

    private String factOf(Long id) {
        return factCards.findByHeroIdAndVerifiedTrue(HERO_ID).stream()
                .filter(c -> c.getId().equals(id)).findFirst().orElseThrow().getFactUz();
    }

    @Test
    void xpBirKartochkaUchunBirMarta() {
        threeCards();
        heroSaid(2, OffsetDateTime.now());

        ProbeQuestion q1 = service.next("temur", CLIENT);
        ProbeResult first = service.answer("temur", CLIENT, q1.probeId(), correctIndexOf(q1, "Poytaxt Samarqand edi."), null);
        assertEquals(3, first.xpEarned());

        // Shu kartochkaning ikkinchi to'g'ri javobi (qo'lda yangi proba) — XP yo'q
        ChatProbe again = probes.save(new ChatProbe(CONV_ID, 2L));
        ProbeResult second = service.answer("temur", CLIENT, again.getId(), null, "samarqand");

        assertTrue(second.correct());
        assertEquals(0, second.xpEarned());
        verify(profiles).recordActivity(CLIENT, 3);
    }

    @Test
    void erkinMatnKalitSoz_bilanToGri() {
        threeCards();
        heroSaid(2, OffsetDateTime.now());
        ProbeQuestion q = service.next("temur", CLIENT);

        ProbeResult r = service.answer("temur", CLIENT, q.probeId(), null, "Poytaxt Samarqand bo'lgan");

        assertTrue(r.correct());
        assertEquals(3, r.xpEarned());
    }

    @Test
    void boshqaKartochkaKalitSozi_notogri() {
        threeCards();
        heroSaid(2, OffsetDateTime.now());
        ProbeQuestion q = service.next("temur", CLIENT);

        ProbeResult r = service.answer("temur", CLIENT, q.probeId(), null, "Hindiston");

        assertFalse(r.correct());
        assertEquals(0, r.xpEarned());
    }

    @Test
    void boshJavob400() {
        threeCards();
        heroSaid(2, OffsetDateTime.now());
        ProbeQuestion q = service.next("temur", CLIENT);

        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> service.answer("temur", CLIENT, q.probeId(), null, "  ?! "));
        assertEquals(HttpStatus.BAD_REQUEST, e.getStatusCode());
        assertThrows(ResponseStatusException.class,
                () -> service.answer("temur", CLIENT, q.probeId(), null, null));
        verify(profiles, never()).recordActivity(any(), anyInt());
    }

    @Test
    void ismYozishToGriJavobHisoblanmaydi() {
        List<FactCard> cards = threeCards();
        // Ajdod ismi uch kartochkada ham kalit so'z
        for (FactCard c : cards) {
            c.setKeywords(new ArrayList<>(c.getKeywords()) {{ add("temur"); }});
        }
        // Ism hamma kartochkada — ball bermaydi
        assertFalse(ProbeService.checkText(cards.get(1), cards, "Temur"));
        assertTrue(ProbeService.checkText(cards.get(1), cards, "Temur poytaxti Samarqand"));
    }

    @Test
    void begonaYokiBoshqaSuhbatProbasi404() {
        threeCards();
        ChatProbe foreign = new ChatProbe(999L, 2L);
        ReflectionTestUtils.setField(foreign, "id", 50L);
        stored.add(foreign);

        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> service.answer("temur", CLIENT, 50L, 0, null));
        assertEquals(HttpStatus.NOT_FOUND, e.getStatusCode());
        assertThrows(ResponseStatusException.class,
                () -> service.answer("temur", CLIENT, 777L, 0, null));
    }

    @Test
    void javobBerilganProba409() {
        threeCards();
        heroSaid(2, OffsetDateTime.now());
        ProbeQuestion q = service.next("temur", CLIENT);
        service.answer("temur", CLIENT, q.probeId(), 0, null);

        ResponseStatusException e = assertThrows(ResponseStatusException.class,
                () -> service.answer("temur", CLIENT, q.probeId(), 0, null));
        assertEquals(HttpStatus.CONFLICT, e.getStatusCode());
    }

    @Test
    void variantIndeksiChegaradan_chiqsa400() {
        threeCards();
        heroSaid(2, OffsetDateTime.now());
        ProbeQuestion q = service.next("temur", CLIENT);

        assertThrows(ResponseStatusException.class,
                () -> service.answer("temur", CLIENT, q.probeId(), 5, null));
    }

    // ===== discussedFactCardIds =====

    @Test
    void muhokamaQilinganlarTakrorsizVaYangisiBirinchi() {
        threeCards();
        OffsetDateTime now = OffsetDateTime.now();
        heroSaid(1, now.minusMinutes(10));
        heroSaid(3, now.minusMinutes(8));
        heroSaid(1, now.minusMinutes(6));
        // Proba 2-kartochka bo'yicha — eng oxirgi
        ChatProbe p = new ChatProbe(CONV_ID, 2L);
        ReflectionTestUtils.setField(p, "id", 1L);
        ReflectionTestUtils.setField(p, "createdAt", now.minusMinutes(1));
        stored.add(p);

        assertEquals(List.of(2L, 1L, 3L), service.discussedFactCardIds("temur", CLIENT));
    }

    @Test
    void suhbatYoqBolsaMuhokamaBosh() {
        when(conversations.findFirstByClientIdAndHeroIdOrderByStartedAtDesc("yangi", HERO_ID))
                .thenReturn(Optional.empty());

        assertTrue(service.discussedFactCardIds("temur", "yangi").isEmpty());
    }

    // ===== qisqartirish =====

    @Test
    void uzunFaktGapChegarasidaQirqiladi() {
        String sentence = "Bu birinchi gap, u yetarlicha uzun bo'lsin deb yozildi.";
        String text = sentence + " " + "Ikkinchi gap juda uzun davom etadi va hech qachon tugamaydi ".repeat(5);
        String cut = ProbeService.shorten(text);

        assertEquals(sentence, cut);
        assertTrue(cut.length() <= ProbeService.MAX_FACT_CHARS);
        assertEquals("Qisqa.", ProbeService.shorten("Qisqa."));
    }
}
