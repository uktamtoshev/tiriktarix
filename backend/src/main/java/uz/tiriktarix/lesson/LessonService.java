package uz.tiriktarix.lesson;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Random;
import java.util.Set;
import java.util.function.Supplier;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.config.AppProperties;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.factcard.FactCardRepository;
import uz.tiriktarix.factcard.LibraryController.FactCardDto;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.quiz.QuizQuestion;
import uz.tiriktarix.quiz.QuizQuestionRepository;
import uz.tiriktarix.quiz.QuizResultRepository;
import uz.tiriktarix.quiz.QuizService.QuestionDto;

/**
 * B71. «Mikro-dars» — 3 daqiqalik porsiya: 4–6 ta kartochka va 2–3 ta savol.
 *
 * <p>Dars mavzu (davr yoki qahramon) tasdiqlangan kartochkalaridan id tartibida
 * (metodist kiritgan tartib = davr xronologiyasi) porsiyalarga bo'linadi. Qaysi
 * porsiya navbatda ekani bolaning o'tgan darslari soniga qarab aniqlanadi —
 * alohida jadval kerak emas: natija {@code quiz_results} ga {@code lesson:{mavzu}:{indeks}}
 * scope bilan yoziladi.
 */
@Service
public class LessonService {

    /** Porsiya hajmining yuqori chegarasi (kartochkalar). */
    static final int MAX_PORTION = 6;

    /** Savollar shu sondan kam bo'lsa, mavzu pulidan to'ldiriladi. */
    static final int MIN_QUESTIONS = 2;

    /**
     * Dars. {@code scope} — frontend aynan shuni {@code /api/quiz/submit} ga yuboradi.
     * Kartochkalarda {@code detailUz/detailRu} yo'q (javob ~10 KB).
     */
    public record LessonDto(String topic, int index, int total, boolean cycleDone,
                            List<FactCardDto> cards, List<QuestionDto> questions, String scope) {
    }

    /** Bolaning joriy o'rni: {@code cycleDone} — barcha darslar o'tilgan, takrorlash. */
    public record Position(int index, boolean cycleDone) {
    }

    /** {@code era:temuriylar} → tur va kalit. */
    record Topic(String kind, String key) {
    }

    private final FactCardRepository cardRepository;
    private final QuizQuestionRepository questionRepository;
    private final QuizResultRepository resultRepository;
    private final EraRepository eraRepository;
    private final HeroRepository heroRepository;
    private final ProfileService profileService;
    private final AppProperties properties;

    public LessonService(FactCardRepository cardRepository,
                         QuizQuestionRepository questionRepository,
                         QuizResultRepository resultRepository,
                         EraRepository eraRepository,
                         HeroRepository heroRepository,
                         ProfileService profileService,
                         AppProperties properties) {
        this.cardRepository = cardRepository;
        this.questionRepository = questionRepository;
        this.resultRepository = resultRepository;
        this.eraRepository = eraRepository;
        this.heroRepository = heroRepository;
        this.profileService = profileService;
        this.properties = properties;
    }

    /**
     * Navbatdagi dars. {@code topic} — {@code era:{code}} yoki {@code hero:{slug}}
     * ({@code QuizService} scope grammatikasi). Mehmon ham dars ola oladi: profil
     * yo'q bo'lsa indeks 0 (GET profil yaratmaydi).
     */
    @Transactional(readOnly = true)
    public LessonDto next(String topic, String clientId) {
        Topic parsed = parseTopic(topic);
        Long ownerId = resolveOwnerId(parsed);
        List<FactCard> cards = new ArrayList<>(parsed.kind().equals("era")
                ? cardRepository.findByEraIdAndVerifiedTrue(ownerId)
                : cardRepository.findByHeroIdAndVerifiedTrue(ownerId));
        cards.sort(Comparator.comparing(FactCard::getId));
        if (cards.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bu mavzuda dars hali yo'q");
        }

        List<List<FactCard>> portions = portions(cards, properties.quiz().lessonCards());
        Position position = position(countDistinct(clientId, topic), countAttempts(clientId, topic),
                portions.size());
        List<FactCard> portion = portions.get(position.index());

        List<QuizQuestion> questions = pickQuestions(
                questionsOf(portion, parsed, ownerId),
                () -> parsed.kind().equals("era")
                        ? questionRepository.findByEraId(ownerId)
                        : questionRepository.findByHeroId(ownerId),
                lessonQuestions(), new Random());
        if (questions.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bu mavzuda savollar hali yo'q");
        }
        return new LessonDto(topic, position.index(), portions.size(), position.cycleDone(),
                portion.stream().map(LessonService::light).toList(),
                questions.stream().map(QuestionDto::from).toList(),
                scopeOf(topic, position.index()));
    }

    // ============================ Sof mantiq ============================

    /** Mavzu satrini ajratadi: faqat {@code era:} / {@code hero:}, kalit bo'sh emas; aks holda 404. */
    static Topic parseTopic(String topic) {
        int colon = topic == null ? -1 : topic.indexOf(':');
        if (colon <= 0 || colon == topic.length() - 1) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Dars mavzusi topilmadi");
        }
        String kind = topic.substring(0, colon);
        String key = topic.substring(colon + 1);
        if ((!kind.equals("era") && !kind.equals("hero")) || key.contains(":")) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Dars mavzusi topilmadi");
        }
        return new Topic(kind, key);
    }

    /** {@code lesson:era:temuriylar:3} — submit shu scope bilan keladi. */
    static String scopeOf(String topic, int index) {
        return "lesson:" + topic + ":" + index;
    }

    /**
     * Kartochkalarni teng porsiyalarga bo'ladi: soni = jami / hajm (yaxlitlanadi),
     * hech bir porsiya {@value #MAX_PORTION} dan oshmaydi. Kartochkalar teng taqsimlanadi,
     * shuning uchun «dumi» 1–3 ta bo'lib qolmaydi: 13 → 5+4+4, 12 → 6+6, 23 → 5+5+5+4+4.
     * Juda kam kartochka (7 ta) bo'lsa 4+3 chiqadi — {@value #MAX_PORTION} dan oshmaslik shart.
     */
    public static <T> List<List<T>> portions(List<T> cards, int size) {
        int per = size <= 0 ? AppProperties.Quiz.DEFAULT_LESSON_CARDS : size;
        int n = cards.size();
        if (n == 0) {
            return List.of();
        }
        int parts = Math.max(1, (n + per / 2) / per);
        int cap = Math.max(per, MAX_PORTION);
        while ((n + parts - 1) / parts > cap) {
            parts++;
        }
        List<List<T>> result = new ArrayList<>(parts);
        int base = n / parts;
        int extra = n % parts;
        int from = 0;
        for (int i = 0; i < parts; i++) {
            int len = base + (i < extra ? 1 : 0);
            result.add(List.copyOf(cards.subList(from, from + len)));
            from += len;
        }
        return result;
    }

    /**
     * Bola o'rni. {@code distinct} — o'tilgan turli darslar. Hammasi o'tilmaguncha
     * keyingi dars = o'tilganlar soni; tugagach (sikl) — urinishlar soni modul bo'yicha,
     * shunda takrorlash 0-darsda qotib qolmaydi.
     */
    public static Position position(long distinct, long attempts, int total) {
        if (total <= 0) {
            return new Position(0, false);
        }
        if (distinct < total) {
            return new Position((int) Math.max(0, distinct), false);
        }
        return new Position((int) (Math.max(0, attempts) % total), true);
    }

    /**
     * Savollar: avval porsiya kartochkalariga tayangan savollar (aralashtirib, {@code limit}
     * gacha). {@link #MIN_QUESTIONS} dan kam bo'lsa — mavzu pulidan to'ldiriladi (olinganlarsiz).
     */
    static List<QuizQuestion> pickQuestions(List<QuizQuestion> linked,
                                            Supplier<List<QuizQuestion>> pool,
                                            int limit, Random random) {
        int max = limit <= 0 ? AppProperties.Quiz.DEFAULT_LESSON_QUESTIONS : limit;
        List<QuizQuestion> picked = new ArrayList<>(linked);
        Collections.shuffle(picked, random);
        if (picked.size() > max) {
            picked = new ArrayList<>(picked.subList(0, max));
        }
        if (picked.size() < MIN_QUESTIONS) {
            Set<Long> taken = new HashSet<>();
            picked.forEach(q -> taken.add(q.getId()));
            List<QuizQuestion> rest = new ArrayList<>();
            for (QuizQuestion q : pool.get()) {
                if (!taken.contains(q.getId())) {
                    rest.add(q);
                }
            }
            Collections.shuffle(rest, random);
            for (QuizQuestion q : rest) {
                if (picked.size() >= max) {
                    break;
                }
                picked.add(q);
            }
        }
        return picked;
    }

    /** Og'ir «Batafsil» matnsiz kartochka (detailUz/detailRu = null). */
    static FactCardDto light(FactCard c) {
        boolean hasDetail = c.getDetailUz() != null && !c.getDetailUz().isBlank();
        return new FactCardDto(c.getId(), c.getHeroId(), c.getEraId(), c.getTopicUz(),
                c.getQuestionUz(), c.getFactUz(), null, hasDetail, c.getSource(),
                c.getTopicRu(), c.getQuestionRu(), c.getFactRu(), null,
                c.getTopicEn(), c.getQuestionEn(), c.getFactEn(), null);
    }

    // ============================ Bazadan o'qish ============================

    private Long resolveOwnerId(Topic topic) {
        return topic.kind().equals("era")
                ? eraRepository.findByCode(topic.key())
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Davr topilmadi"))
                        .getId()
                : heroRepository.findBySlug(topic.key())
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Qahramon topilmadi"))
                        .getId();
    }

    /** Porsiya kartochkalariga tayangan, lekin AYNAN shu mavzuga tegishli savollar (submit belongs() bilan mos). */
    private List<QuizQuestion> questionsOf(List<FactCard> portion, Topic topic, Long ownerId) {
        List<Long> ids = portion.stream().map(FactCard::getId).toList();
        return questionRepository.findByFactCardIdIn(ids).stream()
                .filter(q -> topic.kind().equals("era")
                        ? Objects.equals(q.getEraId(), ownerId)
                        : Objects.equals(q.getHeroId(), ownerId))
                .toList();
    }

    private long countDistinct(String clientId, String topic) {
        Long id = profileId(clientId);
        return id == null ? 0
                : resultRepository.countDistinctScopeStartingWith(id, "lesson:" + topic + ":");
    }

    private long countAttempts(String clientId, String topic) {
        Long id = profileId(clientId);
        return id == null ? 0
                : resultRepository.countByProfileIdAndScopeStartingWith(id, "lesson:" + topic + ":");
    }

    private Long profileId(String clientId) {
        if (clientId == null || clientId.isBlank()) {
            return null;
        }
        return profileService.find(clientId).map(p -> p.getId()).orElse(null);
    }

    private int lessonQuestions() {
        return properties.quiz().lessonQuestions();
    }
}
