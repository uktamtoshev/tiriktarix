package uz.tiriktarix.chat;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;
import uz.tiriktarix.common.TextNormalizer;
import uz.tiriktarix.config.AppProperties;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.factcard.FactCardRepository;
import uz.tiriktarix.hero.Hero;

/**
 * M1 qat'iy qoidalari:
 * 1) javob faqat metodist tasdiqlagan fakt kartochkasidan olinadi;
 * 2) savol qahramon haqida, lekin kartochkada javob yo'q — «Bu haqda tarix sukut saqlaydi»;
 * 3) savol mavzudan tashqari — «Iltimos, men haqimda savol ber»;
 * 4) qahramon o'z vafotidan keyingi voqealarni «bilmaydi».
 *
 * <p>Savol RUSCHA bo'lsa ham xuddi shu qoidalar ishlaydi (V335): kalit so'zlar
 * bazada faqat o'zbekcha, shuning uchun ruscha savol kartochkaning ruscha
 * mavzusi va savolidan olingan so'z o'zaklari bilan solishtiriladi
 * («походы» → «поход», «основание» → «основа»). Interfeysdagi taklif
 * tugmalari ruscha mavzuning o'zini yuboradi — ular har doim o'z
 * kartochkasini topadi.
 */
@Component
public class FactCardRetrievalEngine implements HeroDialogueEngine {

    /** Har qanday qahramonga oid umumiy so'zlar — savol mavzuga oidligini baholash uchun. */
    private static final List<String> GENERIC_ON_TOPIC = List.of(
            "sen", "siz", "hayot", "tarix", "qachon", "qayerda", "kim", "nima",
            "tugilgan", "vafot", "yashagan", "davr", "asr", "yil");

    /**
     * O'sha umumiy so'zlar ruscha. Qisqa so'zlar («ты», «кто», «год») butun
     * so'z sifatida tekshiriladi — «ты» har qanday matn ichidan topilib
     * ketmasin; uzunroqlari o'zak sifatida («жизн» — «жизнь», «жизни»).
     */
    private static final Pattern GENERIC_ON_TOPIC_RU = Pattern.compile(
            "\\b(ты|вы|кто|где|что|когда|век|года?|годы|тебя|тебе|твой|твоя|твои|твоё)\\b"
            + "|жизн|истор|родил|умер|эпох|расскаж|правил");

    /** Kirill so'zi — o'zak uchun; 4 harfdan qisqa so'zlar hisobga olinmaydi. */
    private static final Pattern CYRILLIC_WORD = Pattern.compile("[а-яё]{4,}");

    /** Savol shakli so'zlari — mavzuni ajratmaydi, o'zakka aylantirilmaydi. */
    private static final Set<String> RU_STOP = Set.of(
            "когда", "какой", "какие", "каким", "какая", "какое", "каких", "какую", "каком",
            "почему", "зачем", "сколько", "расскажи", "расскажите", "году", "года", "годах",
            "была", "были", "было", "твой", "твоя", "твои", "твоё", "тебя", "тебе", "тобой",
            "себя", "своей", "своих", "свои", "свой", "свою", "своё", "этот", "этой", "этом",
            "этого", "чего", "кого", "кому", "есть", "быть", "стал", "стала", "стали",
            "после", "перед", "между", "через", "очень", "также", "только", "именно",
            "либо", "если", "который", "которые", "которой", "которых", "какими", "чему");

    private final FactCardRepository factCardRepository;
    private final AppProperties properties;

    public FactCardRetrievalEngine(FactCardRepository factCardRepository, AppProperties properties) {
        this.factCardRepository = factCardRepository;
        this.properties = properties;
    }

    @Override
    public DialogueAnswer answer(Hero hero, String question) {
        return answer(hero, question, false);
    }

    /**
     * {@code english} — savol inglizcha deb qaraladi: kartochkaning inglizcha mavzusi va savolidan
     * olingan o'zaklar ham solishtiriladi (faqat shunda — o'zbekcha savolga aralashmasin).
     */
    @Override
    public DialogueAnswer answer(Hero hero, String question, boolean english) {
        String normalized = TextNormalizer.normalize(question);

        // 4-qoida: vafotdan keyingi yillar haqida qahramon hech narsa bilmaydi.
        // Vafot yili NOMA'LUM ajdodlar ham bor (To'maris, Shiroq, xoqonlar —
        // ularda sana manbada yo'q va o'ylab topilmaydi). Ularda chegara
        // qo'llanmaydi: aks holda getDeathYear() null bo'lib, bola yil aytilgan
        // savol yozganda suhbat javob o'rniga xato bilan uzilardi.
        Integer deathYear = hero.getDeathYear();
        boolean asksAboutAfterDeath = deathYear != null
                && TextNormalizer.extractYears(normalized).stream()
                        .anyMatch(year -> year > deathYear);
        if (asksAboutAfterDeath) {
            return new DialogueAnswer(properties.chat().refusalNoFact(),
                    ChatMessage.RefusalType.NO_FACT, null);
        }

        // Teng ochkoda ESKIROQ kartochka g'olib — tartib aniq bo'lsin: so'rovda
        // ORDER BY yo'q, jadval qayta yozilganda qatorlar o'rni o'zgarib, bir xil
        // savolga har safar boshqa javob chiqishi mumkin edi.
        List<FactCard> cards = factCardRepository.findByHeroIdAndVerifiedTrue(hero.getId()).stream()
                .sorted(java.util.Comparator.comparing(FactCard::getId,
                        java.util.Comparator.nullsLast(java.util.Comparator.naturalOrder())))
                .toList();
        List<Set<String>> russianStems = russianStems(cards, hero);
        List<Set<String>> englishStems = english ? englishStems(cards, hero) : null;
        FactCard best = null;
        int bestScore = 0;
        for (int i = 0; i < cards.size(); i++) {
            FactCard card = cards.get(i);
            int score = matchScore(normalized, card.getKeywords())
                    + matchStems(normalized, russianStems.get(i))
                    + (english ? matchStems(normalized, englishStems.get(i)) : 0);
            if (score > bestScore) {
                bestScore = score;
                best = card;
            }
        }
        if (best != null) {
            return new DialogueAnswer(best.getFactUz(), ChatMessage.RefusalType.NONE, best);
        }

        return isOnTopic(normalized, hero) || (english && isOnTopicEn(normalized, hero))
                ? new DialogueAnswer(properties.chat().refusalNoFact(), ChatMessage.RefusalType.NO_FACT, null)
                : new DialogueAnswer(properties.chat().refusalOffTopic(), ChatMessage.RefusalType.OFF_TOPIC, null);
    }

    /** Savoldagi kalit so'zlar soni. {@code ProbeService} ham shuni qayta ishlatadi. */
    static int matchScore(String normalizedQuestion, List<String> keywords) {
        if (keywords == null) {
            return 0;
        }
        int score = 0;
        for (String keyword : keywords) {
            if (normalizedQuestion.contains(TextNormalizer.normalize(keyword))) {
                score++;
            }
        }
        return score;
    }

    private static int matchStems(String normalizedQuestion, Set<String> stems) {
        int score = 0;
        for (String stem : stems) {
            if (normalizedQuestion.contains(stem)) {
                score++;
            }
        }
        return score;
    }

    /**
     * Har bir kartochkaning ruscha o'zaklari (kartochkalar tartibida) —
     * ruscha mavzu va savol so'zlaridan. Ikki narsa tashlab yuboriladi:
     * ajdod nomining o'zaklari va kartochkalarning ko'pchiligida takrorlanadigan
     * o'zaklar. Ular mavzuni ajratmaydi — aks holda ismi aytilgan har qanday
     * ruscha savol «mos kelib», ro'yxatdagi birinchi kartochka javob bo'lardi.
     */
    private static List<Set<String>> russianStems(List<FactCard> cards, Hero hero) {
        Set<String> nameStems = stemsOf(TextNormalizer.normalize(hero.getNameRu()));
        List<Set<String>> perCard = new ArrayList<>(cards.size());
        Map<String, Integer> frequency = new HashMap<>();
        for (FactCard card : cards) {
            Set<String> stems = stemsOf(TextNormalizer.normalize(
                    nullToEmpty(card.getTopicRu()) + " " + nullToEmpty(card.getQuestionRu())));
            // Ism kelishikda boshqacha kesiladi («Темур» → «тему», «Темура» →
            // «темур»), shuning uchun teng emas, boshlanishi bir xil o'zaklar olinadi
            stems.removeIf(stem -> nameStems.stream()
                    .anyMatch(name -> stem.startsWith(name) || name.startsWith(stem)));
            perCard.add(stems);
            for (String stem : stems) {
                frequency.merge(stem, 1, Integer::sum);
            }
        }
        int common = Math.max(3, (int) Math.ceil(cards.size() * 0.4));
        for (Set<String> stems : perCard) {
            stems.removeIf(stem -> frequency.get(stem) >= common);
        }
        return perCard;
    }

    /** Inglizcha savol shakli so'zlari — mavzuni ajratmaydi. */
    private static final Set<String> EN_STOP = Set.of(
            "when", "where", "what", "which", "whom", "whose", "why", "how", "tell", "about",
            "your", "yours", "were", "have", "from", "with", "that", "this", "does",
            "year", "years", "into", "they", "them", "their", "there", "also", "only", "very");

    private static final Pattern LATIN_WORD = Pattern.compile("[a-z]{4,}");

    private static final Pattern GENERIC_ON_TOPIC_EN = Pattern.compile(
            "\\b(you|your|yours|who|when|where|what|born|died|life|lived|history|century|era|tell)\\b");

    /** Inglizcha o'zak: ko'plik/qo'shimchasiz boshlanish («campaigns» → «campa», «built» → «buil»). */
    static String stemEn(String word) {
        return word.length() <= 5 ? word : word.substring(0, 5);
    }

    static Set<String> stemsOfEn(String normalized) {
        Set<String> stems = new HashSet<>();
        Matcher m = LATIN_WORD.matcher(normalized);
        while (m.find()) {
            String word = m.group();
            if (!EN_STOP.contains(word)) {
                stems.add(stemEn(word));
            }
        }
        return stems;
    }

    /** Ruscha o'zaklar kabi: ajdod nomi va ko'p kartochkada takrorlanuvchi o'zaklar tashlanadi. */
    private static List<Set<String>> englishStems(List<FactCard> cards, Hero hero) {
        Set<String> nameStems = stemsOfEn(TextNormalizer.normalize(
                nullToEmpty(hero.getNameUz()) + " " + nullToEmpty(hero.getTitleUz())));
        List<Set<String>> perCard = new ArrayList<>(cards.size());
        Map<String, Integer> frequency = new HashMap<>();
        for (FactCard card : cards) {
            Set<String> stems = stemsOfEn(TextNormalizer.normalize(
                    nullToEmpty(card.getTopicEn()) + " " + nullToEmpty(card.getQuestionEn())));
            stems.removeIf(stem -> nameStems.stream()
                    .anyMatch(name -> stem.startsWith(name) || name.startsWith(stem)));
            perCard.add(stems);
            for (String stem : stems) {
                frequency.merge(stem, 1, Integer::sum);
            }
        }
        int common = Math.max(3, (int) Math.ceil(cards.size() * 0.4));
        for (Set<String> stems : perCard) {
            stems.removeIf(stem -> frequency.get(stem) >= common);
        }
        return perCard;
    }

    private static boolean isOnTopicEn(String normalizedQuestion, Hero hero) {
        return GENERIC_ON_TOPIC_EN.matcher(normalizedQuestion).find()
                || stemsOfEn(TextNormalizer.normalize(nullToEmpty(hero.getNameUz()))).stream()
                        .anyMatch(normalizedQuestion::contains);
    }

    /** Normallashtirilgan matndagi kirill so'zlarining o'zaklari (to'xtash so'zlarisiz). */
    static Set<String> stemsOf(String normalized) {
        Set<String> stems = new HashSet<>();
        Matcher m = CYRILLIC_WORD.matcher(normalized);
        while (m.find()) {
            String word = m.group();
            if (!RU_STOP.contains(word)) {
                stems.add(stem(word));
            }
        }
        return stems;
    }

    /**
     * Ruscha so'z o'zagi — qo'shimchani kesish: «походы» → «поход»,
     * «основание» → «основа», «государства» → «государс». Morfologik tahlil
     * emas, bola savolidagi boshqa shakl («походах», «основал») shu boshlanish
     * bilan topilsa yetarli.
     */
    static String stem(String word) {
        int n = word.length();
        int keep = n <= 5 ? 4 : n <= 8 ? 5 : n - 3;
        return word.substring(0, Math.min(n, keep));
    }

    private static String nullToEmpty(String s) {
        return s == null ? "" : s;
    }

    private boolean isOnTopic(String normalizedQuestion, Hero hero) {
        List<String> heroWords = hero.getOnTopicKeywords() == null ? List.of() : hero.getOnTopicKeywords();
        boolean uz = java.util.stream.Stream.concat(heroWords.stream(), GENERIC_ON_TOPIC.stream())
                .map(TextNormalizer::normalize)
                .anyMatch(normalizedQuestion::contains);
        if (uz) {
            return true;
        }
        return GENERIC_ON_TOPIC_RU.matcher(normalizedQuestion).find()
                || stemsOf(TextNormalizer.normalize(hero.getNameRu())).stream()
                        .anyMatch(normalizedQuestion::contains);
    }
}
