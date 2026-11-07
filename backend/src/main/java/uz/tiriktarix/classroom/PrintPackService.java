package uz.tiriktarix.classroom;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Random;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.factcard.FactCardRepository;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.quiz.QuizQuestion;
import uz.tiriktarix.quiz.QuizQuestionRepository;

/**
 * Chop etish materiallari (B63): kalitli test, kartochkalar, dars paketi.
 *
 * <p>Ommaviy {@code /api/quiz/**} javoblarida {@code correctIndex} va izoh yo'q — shuning
 * uchun kalitni faqat o'qituvchi so'rovi (/api/teacher/print/**) beradi. Faqat o'qish:
 * bazaga hech narsa yozilmaydi, bolalar ma'lumoti ochilmaydi.
 */
@Service
public class PrintPackService {

    public static final int MIN_N = 5;
    public static final int MAX_N = 20;
    /** Dars paketidagi «davr haqida» xulosa uzunligi. */
    static final int SUMMARY_MAX = 1200;
    static final int MAIN_HEROES = 3;
    static final int DISCUSSION = 3;

    public record PrintQuestion(Long id, String questionUz, String questionRu, List<String> options,
                                List<String> optionsRu, int correctIndex, String explanationUz,
                                String explanationRu) {
    }

    public record PrintCard(Long id, String questionUz, String questionRu, String factUz, String factRu,
                            String source) {
    }

    public record PrintHero(String slug, String nameUz, String nameRu, String titleUz, String titleRu,
                            Integer birthYear, Integer deathYear) {
    }

    public record PrintPack(String scope, String titleUz, String titleRu, String summaryUz, String summaryRu,
                            List<PrintHero> heroes, List<PrintQuestion> questions, List<PrintCard> cards,
                            List<String> discussionUz, List<String> discussionRu) {
    }

    private final EraRepository eras;
    private final HeroRepository heroes;
    private final QuizQuestionRepository questions;
    private final FactCardRepository cards;

    public PrintPackService(EraRepository eras, HeroRepository heroes, QuizQuestionRepository questions,
                            FactCardRepository cards) {
        this.eras = eras;
        this.heroes = heroes;
        this.questions = questions;
        this.cards = cards;
    }

    /** {@code scope}: «era:{code}» yoki «hero:{slug}»; {@code n} 5..20 ga to'g'rilanadi. */
    public PrintPack build(String scope, int n, long seed) {
        int size = Math.max(MIN_N, Math.min(MAX_N, n));
        String s = scope == null ? "" : scope.strip();
        int colon = s.indexOf(':');
        if (colon <= 0 || colon == s.length() - 1) throw unknown();
        String kind = s.substring(0, colon);
        String key = s.substring(colon + 1);
        return switch (kind) {
            case "era" -> buildEra(s, key, size, seed);
            case "hero" -> buildHero(s, key, size, seed);
            default -> throw unknown();
        };
    }

    private static ResponseStatusException unknown() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Noma'lum mavzu");
    }

    private PrintPack buildEra(String scope, String code, int n, long seed) {
        Era era = eras.findByCode(code).orElseThrow(PrintPackService::unknown);
        String country = era.getCountry() == null ? "UZ" : era.getCountry();
        List<PrintHero> main = heroes.findByCountryOrderByFame(country).stream()
                .filter(h -> era.getId().equals(h.getEraId()))
                .limit(MAIN_HEROES)
                .map(PrintPackService::toHero)
                .toList();
        String bio = summarize(era.getBiographyUz());
        String summaryUz = bio.isBlank() ? clean(era.getDescriptionUz()) : bio;
        List<FactCard> pool = verified(cards.findByEraIdAndVerifiedTrue(era.getId()));
        return assemble(scope, era.getNameUz(), era.getNameRu(), summaryUz, blankToNull(clean(era.getDescriptionRu())),
                main, questions.findByEraId(era.getId()), pool, n, seed);
    }

    private PrintPack buildHero(String scope, String slug, int n, long seed) {
        Hero hero = heroes.findBySlug(slug).orElseThrow(PrintPackService::unknown);
        String summaryUz = firstNonBlank(hero.getSummaryUz(), hero.getBioUz());
        List<FactCard> pool = verified(cards.findByHeroIdAndVerifiedTrue(hero.getId()));
        return assemble(scope, hero.getNameUz(), hero.getNameRu(), clean(summaryUz), blankToNull(clean(hero.getBioRu())),
                List.of(toHero(hero)), questions.findByHeroId(hero.getId()), pool, n, seed);
    }

    private PrintPack assemble(String scope, String titleUz, String titleRu, String summaryUz, String summaryRu,
                               List<PrintHero> main, List<QuizQuestion> questionPool, List<FactCard> cardPool,
                               int n, long seed) {
        List<QuizQuestion> qs = new ArrayList<>(questionPool);
        // Boshlang'ich tartib barqaror bo'lsin: bir xil seed har doim bir xil to'plam beradi
        qs.sort(Comparator.comparing(QuizQuestion::getId, Comparator.nullsLast(Comparator.naturalOrder())));
        Collections.shuffle(qs, new Random(seed));
        List<PrintQuestion> printQuestions = qs.stream().limit(n).map(PrintPackService::toQuestion).toList();

        List<FactCard> shuffled = new ArrayList<>(cardPool);
        Collections.shuffle(shuffled, new Random(seed));
        List<PrintCard> printCards = shuffled.stream().limit(n).map(PrintPackService::toCard).toList();

        // Muhokama: eng uzun batafsil matnli kartochkalar (tanlanmasi seed'ga bog'liq emas)
        List<FactCard> deepest = cardPool.stream()
                .sorted(Comparator.comparingInt((FactCard c) -> length(c.getDetailUz())).reversed()
                        .thenComparing(FactCard::getId, Comparator.nullsLast(Comparator.naturalOrder())))
                .limit(DISCUSSION)
                .toList();
        List<String> discussionUz = new ArrayList<>();
        List<String> discussionRu = new ArrayList<>();
        for (FactCard c : deepest) {
            discussionUz.add("Muhokama: " + c.getQuestionUz().strip());
            if (c.getQuestionRu() != null && !c.getQuestionRu().isBlank()) {
                discussionRu.add("Обсуждение: " + c.getQuestionRu().strip());
            }
        }
        return new PrintPack(scope, titleUz, titleRu, summaryUz, summaryRu, main, printQuestions, printCards,
                discussionUz, discussionRu);
    }

    private static List<FactCard> verified(List<FactCard> list) {
        return list.stream().filter(c -> c.getQuestionUz() != null && !c.getQuestionUz().isBlank()).toList();
    }

    private static PrintHero toHero(Hero h) {
        return new PrintHero(h.getSlug(), h.getNameUz(), h.getNameRu(), h.getTitleUz(), h.getTitleRu(),
                h.getBirthYear(), h.getDeathYear());
    }

    private static PrintQuestion toQuestion(QuizQuestion q) {
        return new PrintQuestion(q.getId(), q.getQuestionUz(), q.getQuestionRu(), q.getOptions(), q.getOptionsRu(),
                q.getCorrectIndex(), q.getExplanationUz(), q.getExplanationRu());
    }

    private static PrintCard toCard(FactCard c) {
        return new PrintCard(c.getId(), c.getQuestionUz(), c.getQuestionRu(), c.getFactUz(), c.getFactRu(),
                c.getSource());
    }

    // ============================ Matn yordamchilari ============================

    /**
     * Davr tarjimai holining dastlabki ikki bo'limi: «## sarlavha» qatorlari tashlanadi,
     * markdown belgilari tozalanadi, {@value #SUMMARY_MAX} belgigacha gap chegarasida kesiladi.
     */
    static String summarize(String biography) {
        if (biography == null || biography.isBlank()) return "";
        // Boshiga \n qo'shamiz: «## ...» bilan boshlangan matn ham «\n## » bo'yicha bo'linadi
        String[] parts = ("\n" + biography.strip()).split("\n## ", -1);
        List<String> bodies = new ArrayList<>();
        for (int i = 0; i < parts.length && bodies.size() < 2; i++) {
            String body = parts[i];
            if (i > 0) {
                // birinchi qator — sarlavha
                int nl = body.indexOf('\n');
                body = nl < 0 ? "" : body.substring(nl + 1);
            }
            body = stripMarkdown(body);
            if (!body.isBlank()) bodies.add(body);
        }
        return cutAtSentence(String.join("\n\n", bodies), SUMMARY_MAX);
    }

    /** Sarlavha (#), qalin/kursiv (*, _), iqtibos (>) va ro'yxat belgilarini olib tashlaydi; bo'sh joylarni yig'adi. */
    static String stripMarkdown(String text) {
        if (text == null) return "";
        List<String> paragraphs = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        for (String raw : text.replace("\r", "").split("\n", -1)) {
            String line = raw.strip().replaceFirst("^(#{1,6}\\s+|>\\s*|[-*+]\\s+)", "")
                    .replace("**", "").replace("__", "").replace("*", "").strip();
            if (line.isEmpty()) {
                if (!cur.isEmpty()) paragraphs.add(cur.toString());
                cur = new StringBuilder();
            } else {
                if (!cur.isEmpty()) cur.append(' ');
                cur.append(line.replaceAll("\\s+", " "));
            }
        }
        if (!cur.isEmpty()) paragraphs.add(cur.toString());
        return String.join("\n\n", paragraphs);
    }

    /** {@code max} dan oshsa — oxirgi to'liq gapgacha (agar juda qisqa bo'lmasa), aks holda so'z chegarasida «…». */
    static String cutAtSentence(String text, int max) {
        if (text.length() <= max) return text;
        String head = text.substring(0, max);
        int end = -1;
        for (int i = head.length() - 1; i >= 0; i--) {
            char ch = head.charAt(i);
            boolean stop = ch == '.' || ch == '!' || ch == '?';
            if (stop && (i == head.length() - 1 || Character.isWhitespace(head.charAt(i + 1)))) {
                end = i;
                break;
            }
        }
        if (end >= max / 4) return head.substring(0, end + 1);
        int space = head.lastIndexOf(' ');
        return (space > 0 ? head.substring(0, space) : head).strip() + "…";
    }

    private static String clean(String s) {
        return s == null ? "" : stripMarkdown(s);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s;
    }

    private static String firstNonBlank(String a, String b) {
        return a != null && !a.isBlank() ? a : b;
    }

    private static int length(String s) {
        return s == null ? 0 : s.length();
    }
}
