package uz.tiriktarix.chat;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.common.TextNormalizer;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.factcard.FactCardRepository;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.ProfileService;

/**
 * «Meni sinab ko'r» (B19): ajdod suhbatda aytgan kartochkalaridan bolaga savol
 * beradi. Hammasi deterministik va LLM kalitisiz: savol — kartochkaning
 * {@code questionUz}i, variantlar — shu ajdodning boshqa kartochkalaridagi
 * metodist tasdiqlagan faktlar, erkin matn esa kalit so'zlar bo'yicha
 * tekshiriladi. Hech qanday matn to'qilmaydi.
 *
 * <p>XP (kartochka uchun suhbatda BIR marta) haftalik reytingga tushmaydi:
 * {@code LeaderboardService} faqat {@code quiz_results} ni sanaydi — film XP si
 * kabi.
 */
@Service
public class ProbeService {

    /** To'g'ri javob uchun XP — kartochka uchun suhbatda bir marta. */
    public static final int PROBE_XP = 3;
    /** Javob variantlari soni (kartochka kam bo'lsa — kamroq). */
    public static final int OPTIONS = 3;
    /** Variant matnining eng uzun hajmi; gap chegarasida qirqiladi. */
    public static final int MAX_FACT_CHARS = 160;
    /** Erkin javobda hisobga olinadigan eng qisqa so'z. */
    private static final int MIN_WORD = 4;

    /** Savol. Ruscha maydonlar yo'q bo'lsa null — interfeys o'zbekchasini ko'rsatadi. */
    public record ProbeQuestion(Long probeId, Long factCardId, String questionUz, String questionRu,
                                List<String> optionsUz, List<String> optionsRu, int answered,
                                String questionEn, List<String> optionsEn) {
        public ProbeQuestion(Long probeId, Long factCardId, String questionUz, String questionRu,
                             List<String> optionsUz, List<String> optionsRu, int answered) {
            this(probeId, factCardId, questionUz, questionRu, optionsUz, optionsRu, answered, null, null);
        }
    }

    /** Javob natijasi: kartochka matni va manbasi har doim qaytadi («pergament»). */
    public record ProbeResult(boolean correct, String factUz, String factRu, String source,
                              int xpEarned, int totalXp, int answered, String factEn) {
        public ProbeResult(boolean correct, String factUz, String factRu, String source,
                           int xpEarned, int totalXp, int answered) {
            this(correct, factUz, factRu, source, xpEarned, totalXp, answered, null);
        }
    }

    /** Qurilgan variantlar: {@code correctIndex} — to'g'ri variantning o'rni. */
    record Options(List<String> uz, List<String> ru, int correctIndex, List<String> en) {
        Options(List<String> uz, List<String> ru, int correctIndex) {
            this(uz, ru, correctIndex, null);
        }
    }

    private final HeroRepository heroRepository;
    private final ConversationRepository conversationRepository;
    private final ChatMessageRepository messageRepository;
    private final ChatProbeRepository probeRepository;
    private final FactCardRepository factCardRepository;
    private final ProfileService profileService;

    public ProbeService(HeroRepository heroRepository,
                        ConversationRepository conversationRepository,
                        ChatMessageRepository messageRepository,
                        ChatProbeRepository probeRepository,
                        FactCardRepository factCardRepository,
                        ProfileService profileService) {
        this.heroRepository = heroRepository;
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.probeRepository = probeRepository;
        this.factCardRepository = factCardRepository;
        this.profileService = profileService;
    }

    /**
     * Yangi savol: avval suhbatda ishlatilgan kartochkalar, tugasa — qolganlari.
     * Suhbat YARATILMAYDI: ajdod kamida bitta kartochkali javob bergan suhbat bo'lishi
     * shart. Aks holda bo'sh suhbat «ajdod bilan gaplashdi» deb sanalib, jihozlar
     * ochilib, hisobotlar buzilardi. Tekshiruvlar yozuvdan oldin bajariladi.
     */
    @Transactional
    public ProbeQuestion next(String heroSlug, String clientId) {
        Hero hero = hero(heroSlug);
        List<FactCard> cards = probeCards(hero);
        if (cards.size() < 2) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "Bu ajdodda sinov uchun kartochka yetarli emas");
        }
        Conversation conversation = conversationRepository
                .findFirstByClientIdAndHeroIdOrderByStartedAtDesc(clientId, hero.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Avval ajdod bilan suhbatlashing"));
        List<Long> discussed = heroFactCardIds(conversation.getId());
        if (discussed.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Avval ajdod bilan suhbatlashing");
        }
        List<ChatProbe> probes = probeRepository.findByConversationIdOrderByCreatedAtDesc(conversation.getId());
        FactCard target = pickTarget(cards, discussed, probes);

        ChatProbe probe = probeRepository.save(new ChatProbe(conversation.getId(), target.getId()));
        Options options = buildOptions(conversation.getId(), probe.getId(), target, cards);
        return new ProbeQuestion(probe.getId(), target.getId(), target.getQuestionUz(),
                blankToNull(target.getQuestionRu()), options.uz(), options.ru(),
                (int) probeRepository.countByConversationIdAndCorrectIsNotNull(conversation.getId()),
                blankToNull(target.getQuestionEn()), options.en());
    }

    /**
     * Profil mehmonniki yoki shu hisob egasiniki: hisobga bog'langan profil faqat
     * egasiga ochiq (clientId reytingda hamma ko'radigan qiymat, ruxsat bermaydi).
     */
    @Transactional(readOnly = true)
    public boolean isOwnerOrGuest(String clientId, String principalClientId) {
        return profileService.find(clientId)
                .map(p -> p.getUserId() == null || clientId.equals(principalClientId))
                .orElse(true);
    }

    /** {@link #isOwnerOrGuest} — begona bo'lsa 403. */
    public void requireOwnerIfLinked(String clientId, String principalClientId) {
        if (!isOwnerOrGuest(clientId, principalClientId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bu profil sizniki emas");
        }
    }

    /**
     * Javobni tekshiradi. Variant ({@code chosenIndex}) yoki erkin matn
     * ({@code text}); ikkalasi ham yo'q bo'lsa — 400.
     */
    @Transactional
    public ProbeResult answer(String heroSlug, String clientId, Long probeId, Integer chosenIndex, String text) {
        Hero hero = hero(heroSlug);
        Conversation conversation = conversationRepository
                .findFirstByClientIdAndHeroIdOrderByStartedAtDesc(clientId, hero.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Savol topilmadi"));
        // Suhbat qatorini qulflaymiz: ikki parallel javob XPni ikki marta bermasin
        conversationRepository.lockById(conversation.getId());
        // Begona yoki boshqa ajdodning probasi ham «topilmadi» — mavjudligi oshkor bo'lmasin
        ChatProbe probe = probeRepository.findById(probeId)
                .filter(p -> Objects.equals(p.getConversationId(), conversation.getId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Savol topilmadi"));
        if (probe.getCorrect() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Bu savolga javob berilgan");
        }
        boolean hasText = text != null && !TextNormalizer.normalize(text).isBlank();
        if (chosenIndex == null && !hasText) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Javob bo'sh");
        }

        List<FactCard> cards = probeCards(hero);
        FactCard target = cards.stream()
                .filter(c -> Objects.equals(c.getId(), probe.getFactCardId()))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Kartochka topilmadi"));

        boolean correct;
        if (chosenIndex != null) {
            Options options = buildOptions(conversation.getId(), probe.getId(), target, cards);
            if (chosenIndex < 0 || chosenIndex >= options.uz().size()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Variant noto'g'ri");
            }
            correct = chosenIndex == options.correctIndex();
        } else {
            correct = checkText(target, cards, text);
        }

        boolean firstCorrect = correct && !probeRepository
                .existsByConversationIdAndFactCardIdAndCorrectTrue(conversation.getId(), target.getId());
        int xp = firstCorrect ? PROBE_XP : 0;
        probe.answer(correct, xp);
        probeRepository.save(probe);
        LearnerProfile profile = profileService.recordActivity(clientId, xp);

        return new ProbeResult(correct, target.getFactUz(), blankToNull(target.getFactRu()), target.getSource(),
                xp, profile == null ? 0 : profile.getXp(),
                (int) probeRepository.countByConversationIdAndCorrectIsNotNull(conversation.getId()),
                blankToNull(target.getFactEn()));
    }

    /**
     * Suhbatda muhokama qilingan kartochkalar: ajdod javoblaridagi va so'ralgan
     * (proba) kartochkalar, takrorsiz, yangisi birinchi. Mikro-sinov shulardan tuziladi.
     */
    @Transactional(readOnly = true)
    public List<Long> discussedFactCardIds(String heroSlug, String clientId) {
        Hero hero = hero(heroSlug);
        Conversation conversation = conversationRepository
                .findFirstByClientIdAndHeroIdOrderByStartedAtDesc(clientId, hero.getId()).orElse(null);
        if (conversation == null) {
            return List.of();
        }
        record Seen(Long cardId, java.time.OffsetDateTime at) {
        }
        List<Seen> seen = new ArrayList<>();
        for (ChatMessage m : messageRepository.findByConversationIdOrderByCreatedAt(conversation.getId())) {
            if (m.getRole() == ChatMessage.Role.HERO && m.getFactCardId() != null) {
                seen.add(new Seen(m.getFactCardId(), m.getCreatedAt()));
            }
        }
        List<ChatProbe> probes = new ArrayList<>(
                probeRepository.findByConversationIdOrderByCreatedAtDesc(conversation.getId()));
        Collections.reverse(probes);
        for (ChatProbe p : probes) {
            seen.add(new Seen(p.getFactCardId(), p.getCreatedAt()));
        }
        // Eskisi birinchi (barqaror saralash), so'ng aylantiramiz — yangisi birinchi bo'ladi
        seen.sort(Comparator.comparing(Seen::at, Comparator.nullsFirst(Comparator.naturalOrder())));
        Collections.reverse(seen);
        Set<Long> unique = new LinkedHashSet<>();
        seen.forEach(s -> unique.add(s.cardId()));
        return List.copyOf(unique);
    }

    // ===== Ichki mantiq =====

    private Hero hero(String heroSlug) {
        return heroRepository.findBySlug(heroSlug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Qahramon topilmadi"));
    }

    /** Sinov uchun yaroqli kartochkalar: tasdiqlangan, savoli va fakti bor; id bo'yicha tartiblangan. */
    private List<FactCard> probeCards(Hero hero) {
        return factCardRepository.findByHeroIdAndVerifiedTrue(hero.getId()).stream()
                .filter(c -> c.getQuestionUz() != null && !c.getQuestionUz().isBlank())
                .filter(c -> c.getFactUz() != null && !c.getFactUz().isBlank())
                .sorted(Comparator.comparing(FactCard::getId, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
    }

    /** Ajdod javoblaridagi kartochkalar, yangisi birinchi (takrorsiz). */
    private List<Long> heroFactCardIds(Long conversationId) {
        List<ChatMessage> messages = messageRepository.findByConversationIdOrderByCreatedAt(conversationId);
        Set<Long> ids = new LinkedHashSet<>();
        for (int i = messages.size() - 1; i >= 0; i--) {
            ChatMessage m = messages.get(i);
            if (m.getRole() == ChatMessage.Role.HERO && m.getFactCardId() != null) {
                ids.add(m.getFactCardId());
            }
        }
        return List.copyOf(ids);
    }

    /**
     * Qaysi kartochkadan so'rash. (a) muhokama qilinganlar, to'g'ri javob berilmaganlari:
     * hali so'ralmagani birinchi, hammasi so'ralgan bo'lsa — eng erta so'ralgani
     * (xato qilgan bolaga ayni shu savol darrov qaytmasin). (b) muhokama qilinganlar
     * tugasa — qolgan kartochkalar id tartibida, siljish = suhbatdagi probalar soni.
     */
    static FactCard pickTarget(List<FactCard> cards, List<Long> discussedFresh, List<ChatProbe> probesNewestFirst) {
        Set<Long> correctIds = new HashSet<>();
        Map<Long, Integer> lastAsked = new HashMap<>();
        for (int i = 0; i < probesNewestFirst.size(); i++) {
            ChatProbe p = probesNewestFirst.get(i);
            if (Boolean.TRUE.equals(p.getCorrect())) {
                correctIds.add(p.getFactCardId());
            }
            lastAsked.putIfAbsent(p.getFactCardId(), i);
        }
        Map<Long, FactCard> byId = new HashMap<>();
        cards.forEach(c -> byId.put(c.getId(), c));

        FactCard best = null;
        int bestAge = -1;
        for (Long id : discussedFresh) {
            FactCard card = byId.get(id);
            if (card == null || correctIds.contains(id)) {
                continue;
            }
            Integer age = lastAsked.get(id);
            if (age == null) {
                return card;
            }
            if (age > bestAge) {
                bestAge = age;
                best = card;
            }
        }
        if (best != null) {
            return best;
        }
        List<FactCard> rest = cards.stream().filter(c -> !correctIds.contains(c.getId())).toList();
        if (rest.isEmpty()) {
            rest = cards;
        }
        return rest.get(probesNewestFirst.size() % rest.size());
    }

    /**
     * Variantlar: to'g'risi — maqsad kartochkaning fakti, qolganlari — shu ajdodning
     * boshqa kartochkalari faktlari. Tanlov va tartib proba id siga bog'liq, shuning
     * uchun javob tekshirilganda ayni shu variantlar qayta tiklanadi.
     */
    static Options buildOptions(Long conversationId, Long probeId, FactCard target, List<FactCard> cards) {
        long probeKey = probeId == null ? 0 : probeId;
        long targetId = target.getId() == null ? 0 : target.getId();
        Set<String> seen = new HashSet<>();
        seen.add(shorten(target.getFactUz()));
        List<FactCard> others = cards.stream()
                .filter(c -> !Objects.equals(c.getId(), target.getId()))
                .toList();
        int want = Math.min(OPTIONS, cards.size()) - 1;
        List<FactCard> entries = new ArrayList<>();
        entries.add(target);
        if (!others.isEmpty()) {
            int start = (int) Math.floorMod(targetId + probeKey, (long) others.size());
            for (int i = 0; i < others.size() && entries.size() <= want; i++) {
                FactCard c = others.get((start + i) % others.size());
                if (seen.add(shorten(c.getFactUz()))) {
                    entries.add(c);
                }
            }
        }
        List<Integer> order = new ArrayList<>();
        for (int i = 0; i < entries.size(); i++) {
            order.add(i);
        }
        long convKey = conversationId == null ? 0 : conversationId;
        Collections.shuffle(order, new Random(convKey * 1_000_003L + targetId * 31L + probeKey));

        List<String> uz = new ArrayList<>();
        List<String> ru = new ArrayList<>();
        List<String> en = new ArrayList<>();
        boolean allRu = true;
        boolean allEn = true;
        for (int idx : order) {
            FactCard c = entries.get(idx);
            uz.add(shorten(c.getFactUz()));
            String factRu = blankToNull(c.getFactRu());
            if (factRu == null) {
                allRu = false;
            } else {
                ru.add(shorten(factRu));
            }
            String factEn = blankToNull(c.getFactEn());
            if (factEn == null) {
                allEn = false;
            } else {
                en.add(shorten(factEn));
            }
        }
        return new Options(uz, allRu ? ru : null, order.indexOf(0), allEn ? en : null);
    }

    /** Matnni {@link #MAX_FACT_CHARS} gacha gap chegarasida qisqartiradi (gap topilmasa — so'z chegarasida). */
    static String shorten(String text) {
        String t = text == null ? "" : text.strip();
        if (t.length() <= MAX_FACT_CHARS) {
            return t;
        }
        String head = t.substring(0, MAX_FACT_CHARS);
        for (int i = head.length() - 1; i >= 20; i--) {
            char c = head.charAt(i);
            if (c == '.' || c == '!' || c == '?') {
                return head.substring(0, i + 1);
            }
        }
        int space = head.lastIndexOf(' ');
        return (space > 20 ? head.substring(0, space) : head).stripTrailing() + "…";
    }

    /**
     * Erkin matn kartochkaga mosmi. Ball = kartochka kalit so'zlari (xuddi chat
     * dvigatelidagidek) + javob so'zlarining kartochka faktida uchrashi. Maqsad
     * kartochka ball olsa va boshqalardan kam bo'lmasa — to'g'ri (teng ballda bola
     * foydasiga: bolalar platformasi). Ko'p kartochkada takrorlanadigan so'zlar
     * (ajdod ismi kabi) hisobga olinmaydi — faqat ism yozish «to'g'ri» bo'lib qolmasin.
     */
    static boolean checkText(FactCard target, List<FactCard> cards, String text) {
        String normalized = TextNormalizer.normalize(text);
        if (normalized.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Javob bo'sh");
        }
        Set<String> answerWords = new HashSet<>();
        for (String w : normalized.split(" ")) {
            if (w.length() >= MIN_WORD) {
                answerWords.add(w);
            }
        }
        Set<String> common = commonTokens(cards);
        int targetScore = score(target, normalized, answerWords, common);
        if (targetScore <= 0) {
            return false;
        }
        for (FactCard c : cards) {
            if (!Objects.equals(c.getId(), target.getId())
                    && score(c, normalized, answerWords, common) > targetScore) {
                return false;
            }
        }
        return true;
    }

    private static int score(FactCard card, String normalized, Set<String> answerWords, Set<String> common) {
        List<String> keywords = card.getKeywords() == null ? List.of() : card.getKeywords().stream()
                .filter(k -> !common.contains(TextNormalizer.normalize(k)))
                .toList();
        int score = FactCardRetrievalEngine.matchScore(normalized, keywords);
        Set<String> factWords = factWords(card);
        for (String w : answerWords) {
            if (factWords.contains(w) && !common.contains(w)) {
                score++;
            }
        }
        return score;
    }

    /** Kartochka faktidagi (uz + ru) kamida {@link #MIN_WORD} harfli so'zlar. */
    private static Set<String> factWords(FactCard card) {
        Set<String> words = new HashSet<>();
        String joined = TextNormalizer.normalize(
                (card.getFactUz() == null ? "" : card.getFactUz()) + " "
                        + (card.getFactRu() == null ? "" : card.getFactRu()));
        Arrays.stream(joined.split(" ")).filter(w -> w.length() >= MIN_WORD).forEach(words::add);
        return words;
    }

    /**
     * Kartochkalarning kamida yarmida uchraydigan kalit so'z va so'zlar (3 va undan ko'p
     * kartochka bo'lganda): ular maqsadni ajratmaydi.
     */
    private static Set<String> commonTokens(List<FactCard> cards) {
        if (cards.size() < 3) {
            return Set.of();
        }
        Map<String, Integer> frequency = new HashMap<>();
        for (FactCard c : cards) {
            Set<String> tokens = new HashSet<>(factWords(c));
            if (c.getKeywords() != null) {
                c.getKeywords().forEach(k -> tokens.add(TextNormalizer.normalize(k)));
            }
            tokens.forEach(t -> frequency.merge(t, 1, Integer::sum));
        }
        Set<String> common = new HashSet<>();
        frequency.forEach((token, n) -> {
            if (n * 2 >= cards.size()) {
                common.add(token);
            }
        });
        return common;
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s;
    }
}
