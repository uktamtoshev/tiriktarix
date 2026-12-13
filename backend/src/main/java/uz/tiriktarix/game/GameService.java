package uz.tiriktarix.game;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Function;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.event.HistoricalEvent;
import uz.tiriktarix.event.HistoricalEventRepository;
import uz.tiriktarix.game.GameRound.Answer;
import uz.tiriktarix.game.GameRound.Check;
import uz.tiriktarix.game.GameRound.GameKind;
import uz.tiriktarix.game.GameRound.GameResult;
import uz.tiriktarix.game.GameRound.RoundDto;
import uz.tiriktarix.game.GameRound.RoundItem;
import uz.tiriktarix.game.GameRound.Verdict;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.map.MapFeature;
import uz.tiriktarix.map.MapFeatureRepository;
import uz.tiriktarix.quiz.QuizQuestion;
import uz.tiriktarix.quiz.QuizQuestionRepository;
import uz.tiriktarix.quiz.QuizService;

/**
 * O'yin shablonlari (B73): oltita o'yin mavjud ma'lumotlardan (ajdodlar, voqealar, savollar,
 * xarita shaharlari) — yangi kontentsiz. Oltinchisi — «Qachon?» (B86): yilni surgichda topish,
 * yaqinlik uchun 0..100 ball. Raundni server tuzadi, yechimni ham server saqlaydi
 * va javoblarni o'zi tekshiradi. XP {@link QuizService#recordGame} orqali: scope
 * {@code game:{tur}:{davr}}, kuniga bir marta.
 *
 * <p>Raundlar xotirada ({@code DuelService.rooms} kabi): server qayta ishga tushsa yo'qoladi —
 * mijoz «Raund eskirdi» deb qaytadan so'raydi. 30 daqiqadan eskilari har yangi raundda tozalanadi.
 */
@Service
public class GameService {

    /** Raund umri. */
    public static final Duration TTL = Duration.ofMinutes(30);
    /** Xaritada tap shu masofagacha (viewBox 1000×700 birligida) to'g'ri hisoblanadi. */
    public static final int TOLERANCE = 45;

    private static final String COUNTRY = "UZ";
    private static final String ALL = "all";
    private static final int PAIRS = 6;
    private static final int MIN_PAIRS = 4;
    private static final int ORDER_SIZE = 5;
    private static final int SORT_ITEMS = 8;
    private static final int SORT_MAX_ERAS = 4;
    private static final int SORT_MIN_ERAS = 3;
    private static final int RAPID_MAX = 40;
    private static final int RAPID_MIN = 5;
    private static final int CITIES = 5;
    private static final int MIN_CITIES = 3;
    /** Bir submit dagi javoblar chegarasi (tezkor — 40 tagacha). */
    static final int MAX_ANSWERS = 50;
    /** Xotiradagi raundlar soni chegarasi: to'lsa eng eskisi chiqarib tashlanadi (yangi raund rad etilmaydi). */
    static final int MAX_ROUNDS = 5000;
    /** Xaritada bir shaharga urinishlar: shuncha xatodan keyin to'g'ri nuqta ochiladi (va ball sanalmaydi). */
    static final int MAP_ATTEMPTS = 2;
    /** «Qiyin» xarita rejimi (B94): bitta urinish va torroq doira. Ball/XP hisobi o'zgarmaydi — faqat qiyinroq. */
    public static final String MODE_HARD = "qiyin";
    public static final int HARD_TOLERANCE = 25;
    static final int HARD_ATTEMPTS = 1;

    // ---- B86 «Qachon?» ----
    /** Raunddagi faktlar soni (= GameXp.MIN_TOTAL). */
    static final int QACHON_SIZE = 5;
    /** Raunddagi ajdod tug'ilishlari chegarasi, qolgani voqealar. */
    static final int QACHON_HEROES_MAX = 2;
    /** Tug'ilish davr boshidan ko'pi bilan shuncha yil oldin bo'lishi mumkin. */
    static final int QACHON_HERO_SLACK = 50;
    /** Shkalaning eng kichik kengligi, yil. */
    static final int QACHON_MIN_SPAN = 20;
    /** Kenglikning ±5 % — 100 ball. */
    static final double QACHON_EXACT_SHARE = 0.05;
    /** Kenglikning 35 % idan — 0 ball. */
    static final double QACHON_ZERO_SHARE = 0.35;
    /** «Deyarli» uchun eng ko'p ball: aniq topishdan pastroq. */
    static final int QACHON_NEAR_MAX = 90;
    /** Shuncha balldan ok=true (yashil belgi). */
    static final int QACHON_CLOSE = 50;
    static final int QACHON_MAX_POINTS = 100;

    /**
     * Raund yechimi: {@code solution} — element → to'g'ri qiymat; {@code notes} — natijada
     * ko'rsatiladigan izoh. {@code misses} — element bo'yicha xato urinishlar (server hisobi:
     * mijoz bayrog'iga ishonilmaydi), {@code mistakes} — raund bo'yicha jami xatolar (juftlash balli).
     * {@code guesses} — qachon: fakt bo'yicha birinchi taxmin (qayta yuborilsa o'zgarmaydi);
     * {@code yearMin}/{@code yearMax} — qachon shkalasi (boshqalarda 0/0).
     */
    record StoredRound(GameKind kind, String era, Map<String, String> solution,
                       Map<String, String> notes, Instant createdAt,
                       Map<String, Integer> misses, AtomicInteger mistakes,
                       Map<String, String> guesses, int yearMin, int yearMax, boolean hard) {
        StoredRound(GameKind kind, String era, Map<String, String> solution,
                    Map<String, String> notes, Instant createdAt) {
            this(kind, era, solution, notes, createdAt, 0, 0);
        }

        /** Xarita: {@code hard} — «qiyin» rejim. */
        StoredRound(GameKind kind, String era, Map<String, String> solution,
                    Map<String, String> notes, Instant createdAt, boolean hard) {
            this(kind, era, solution, notes, createdAt, new ConcurrentHashMap<>(), new AtomicInteger(),
                    new ConcurrentHashMap<>(), 0, 0, hard);
        }

        int attempts() {
            return hard ? HARD_ATTEMPTS : MAP_ATTEMPTS;
        }

        int tolerance() {
            return hard ? HARD_TOLERANCE : TOLERANCE;
        }

        StoredRound(GameKind kind, String era, Map<String, String> solution,
                    Map<String, String> notes, Instant createdAt, int yearMin, int yearMax) {
            this(kind, era, solution, notes, createdAt, new ConcurrentHashMap<>(), new AtomicInteger(),
                    new ConcurrentHashMap<>(), yearMin, yearMax, false);
        }
    }

    private final Map<String, StoredRound> rounds = new ConcurrentHashMap<>();

    private final EraRepository eraRepository;
    private final HeroRepository heroRepository;
    private final HistoricalEventRepository eventRepository;
    private final QuizQuestionRepository questionRepository;
    private final MapFeatureRepository mapFeatureRepository;
    private final QuizService quizService;
    private final Random random;
    private final Clock clock;

    @Autowired
    public GameService(EraRepository eraRepository, HeroRepository heroRepository,
                       HistoricalEventRepository eventRepository, QuizQuestionRepository questionRepository,
                       MapFeatureRepository mapFeatureRepository, QuizService quizService) {
        this(eraRepository, heroRepository, eventRepository, questionRepository, mapFeatureRepository,
                quizService, new Random(), Clock.systemUTC());
    }

    /** Sinovlar uchun: tasodif va soat berilgan. */
    GameService(EraRepository eraRepository, HeroRepository heroRepository,
                HistoricalEventRepository eventRepository, QuizQuestionRepository questionRepository,
                MapFeatureRepository mapFeatureRepository, QuizService quizService,
                Random random, Clock clock) {
        this.eraRepository = eraRepository;
        this.heroRepository = heroRepository;
        this.eventRepository = eventRepository;
        this.questionRepository = questionRepository;
        this.mapFeatureRepository = mapFeatureRepository;
        this.quizService = quizService;
        this.random = random;
        this.clock = clock;
    }

    /** Sinovlar uchun: xotiradagi raundlar. */
    Map<String, StoredRound> rounds() {
        return rounds;
    }

    // ============================ Raund tuzish ============================

    /**
     * Yangi raund. {@code era}: davr kodi; {@code all} faqat «qaysi-davr» (har doim) va
     * «tezkor» (butun bank) uchun. {@code mode}: juftlashda {@code hero} (standart) yoki {@code event}.
     */
    public RoundDto round(GameKind kind, String eraCode, String mode) {
        sweep();
        String requested = eraCode == null || eraCode.isBlank() ? ALL : eraCode.trim();
        if (kind == GameKind.QAYSI_DAVR) {
            requested = ALL;
        }
        Era era = null;
        if (!ALL.equals(requested)) {
            era = eraRepository.findByCode(requested)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Davr topilmadi"));
        } else if (kind != GameKind.QAYSI_DAVR && kind != GameKind.TEZKOR) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bu o'yin uchun davr tanlash kerak");
        }
        String eraKey = era == null ? ALL : era.getCode();
        String roundId = UUID.randomUUID().toString();
        Draft draft = switch (kind) {
            case JUFTLASH -> "event".equals(mode) ? pairsEvents(era) : pairsHeroes(era);
            case TARTIBLA -> order(era);
            case QAYSI_DAVR -> sortByEra();
            case TEZKOR -> rapid(era);
            case XARITADA -> map(era);
            case QACHON -> qachon(era);
        };
        evictOldestIfFull();
        boolean hard = kind == GameKind.XARITADA && MODE_HARD.equals(mode);
        StoredRound stored = kind == GameKind.QACHON
                ? new StoredRound(kind, eraKey, draft.solution, draft.notes, clock.instant(),
                        draft.yearMin, draft.yearMax)
                : kind == GameKind.XARITADA
                        ? new StoredRound(kind, eraKey, draft.solution, draft.notes, clock.instant(), hard)
                        : new StoredRound(kind, eraKey, draft.solution, draft.notes, clock.instant());
        rounds.put(roundId, stored);
        int tolerance = kind == GameKind.XARITADA ? stored.tolerance()
                : kind == GameKind.QACHON ? draft.tolerance : 0;
        return new RoundDto(roundId, kind.code(), eraKey, draft.items, draft.targets, draft.questions,
                tolerance, draft.yearMin, draft.yearMax, kind == GameKind.XARITADA ? stored.attempts() : 0);
    }

    /** Tuzilgan raund: mijozga boradigan qism va yashirin yechim. */
    private static final class Draft {
        final List<RoundItem> items;
        final List<RoundItem> targets;
        final List<QuizService.QuestionDto> questions;
        final Map<String, String> solution;
        final Map<String, String> notes = new HashMap<>();
        /** Faqat qachon: shkala chegaralari va «aniq» dopuski (yil). */
        int yearMin;
        int yearMax;
        int tolerance;

        Draft(List<RoundItem> items, List<RoundItem> targets, List<QuizService.QuestionDto> questions,
              Map<String, String> solution) {
            this.items = items;
            this.targets = targets;
            this.questions = questions;
            this.solution = solution;
        }
    }

    private static ResponseStatusException tooLittle() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Bu davr uchun ma'lumot kam");
    }

    /** Juftlash, ajdod ↔ unvon: ajdodlar har xil unvon bilan. */
    private Draft pairsHeroes(Era era) {
        List<Hero> pool = new ArrayList<>(heroRepository.findByCountryOrderByFame(COUNTRY).stream()
                .filter(h -> era.getId().equals(h.getEraId()) && !blank(h.getNameUz()) && !blank(h.getTitleUz()))
                .toList());
        Collections.shuffle(pool, random);
        List<Hero> picked = distinctBy(pool, h -> h.getTitleUz().trim().toLowerCase(Locale.ROOT), PAIRS);
        if (picked.size() < MIN_PAIRS) {
            throw tooLittle();
        }
        List<RoundItem> left = new ArrayList<>();
        List<RoundItem> right = new ArrayList<>();
        Map<String, String> solution = new LinkedHashMap<>();
        for (Hero h : picked) {
            left.add(new RoundItem("h" + h.getId(), h.getNameUz(), orElse(h.getNameRu(), h.getNameUz()), "hero"));
            right.add(new RoundItem("t" + h.getId(), h.getTitleUz(), orElse(h.getTitleRu(), h.getTitleUz()), "title"));
            solution.put("h" + h.getId(), "t" + h.getId());
        }
        Collections.shuffle(right, random);
        return new Draft(left, right, List.of(), solution);
    }

    /** Juftlash, voqea ↔ yil: har xil yillik voqealar; yil server tomondan raqam satri. */
    private Draft pairsEvents(Era era) {
        List<HistoricalEvent> picked = distinctYears(era, PAIRS);
        if (picked.size() < MIN_PAIRS) {
            throw tooLittle();
        }
        List<RoundItem> left = new ArrayList<>();
        List<RoundItem> right = new ArrayList<>();
        Map<String, String> solution = new LinkedHashMap<>();
        for (HistoricalEvent e : picked) {
            left.add(eventItem(e));
            String year = String.valueOf(e.getYearFrom());
            right.add(new RoundItem("y" + e.getId(), year, year, "year"));
            solution.put("e" + e.getId(), "y" + e.getId());
        }
        Collections.shuffle(right, random);
        return new Draft(left, right, List.of(), solution);
    }

    /** Tartibla: 5 ta voqea, yechim — yil bo'yicha o'sish tartibidagi o'rin (0..4). */
    private Draft order(Era era) {
        List<HistoricalEvent> picked = distinctYears(era, ORDER_SIZE);
        if (picked.size() < ORDER_SIZE) {
            throw tooLittle();
        }
        List<HistoricalEvent> sorted = new ArrayList<>(picked);
        sorted.sort(Comparator.comparingInt(HistoricalEvent::getYearFrom));
        Map<String, String> solution = new LinkedHashMap<>();
        Map<String, String> notes = new HashMap<>();
        for (int i = 0; i < sorted.size(); i++) {
            HistoricalEvent e = sorted.get(i);
            solution.put("e" + e.getId(), String.valueOf(i));
            notes.put("e" + e.getId(), String.valueOf(e.getYearFrom()));
        }
        List<RoundItem> items = new ArrayList<>(picked.stream().map(GameService::eventItem).toList());
        Collections.shuffle(items, random);
        Draft draft = new Draft(items, List.of(), List.of(), solution);
        draft.notes.putAll(notes);
        return draft;
    }

    /**
     * Qaysi davr?: 3–4 ta davrdan 8 ta ajdod/voqea (har davrdan kamida 2 ta). Davrda bittadan
     * ajdod va voqea bo'lsa shu ikkalasi olinadi, qolgan o'rinlar tasodifiy to'ldiriladi.
     */
    private Draft sortByEra() {
        List<Era> allEras = eraRepository.findByCountryOrderByOrdinalAsc(COUNTRY);
        Map<Long, List<RoundItem>> heroesOf = new HashMap<>();
        for (Hero h : heroRepository.findByCountryOrderByFame(COUNTRY)) {
            if (h.getEraId() != null && !blank(h.getNameUz())) {
                heroesOf.computeIfAbsent(h.getEraId(), k -> new ArrayList<>()).add(new RoundItem(
                        "h" + h.getId(), h.getNameUz(), orElse(h.getNameRu(), h.getNameUz()), "hero"));
            }
        }
        Map<Long, List<RoundItem>> eventsOf = new HashMap<>();
        for (HistoricalEvent e : eventRepository.findByCountryOrderByYearFrom(COUNTRY)) {
            if (e.getEraId() != null && !blank(e.getTitleUz())) {
                eventsOf.computeIfAbsent(e.getEraId(), k -> new ArrayList<>()).add(eventItem(e));
            }
        }
        List<Era> eligible = new ArrayList<>(allEras.stream()
                .filter(e -> heroesOf.getOrDefault(e.getId(), List.of()).size()
                        + eventsOf.getOrDefault(e.getId(), List.of()).size() >= 2)
                .toList());
        if (eligible.size() < SORT_MIN_ERAS) {
            throw tooLittle();
        }
        Collections.shuffle(eligible, random);
        List<Era> chosen = new ArrayList<>(eligible.subList(0, Math.min(SORT_MAX_ERAS, eligible.size())));
        chosen.sort(Comparator.comparing(Era::getOrdinal, Comparator.nullsLast(Comparator.naturalOrder())));

        record Candidate(RoundItem item, String eraCode) {
        }
        List<Candidate> base = new ArrayList<>();
        List<Candidate> spare = new ArrayList<>();
        for (Era era : chosen) {
            List<RoundItem> hs = new ArrayList<>(heroesOf.getOrDefault(era.getId(), List.of()));
            List<RoundItem> es = new ArrayList<>(eventsOf.getOrDefault(era.getId(), List.of()));
            Collections.shuffle(hs, random);
            Collections.shuffle(es, random);
            if (!hs.isEmpty() && !es.isEmpty()) {
                base.add(new Candidate(hs.remove(0), era.getCode()));
                base.add(new Candidate(es.remove(0), era.getCode()));
            } else {
                List<RoundItem> only = hs.isEmpty() ? es : hs;
                base.add(new Candidate(only.remove(0), era.getCode()));
                base.add(new Candidate(only.remove(0), era.getCode()));
            }
            hs.forEach(i -> spare.add(new Candidate(i, era.getCode())));
            es.forEach(i -> spare.add(new Candidate(i, era.getCode())));
        }
        Collections.shuffle(spare, random);
        List<Candidate> all = new ArrayList<>(base);
        for (Candidate c : spare) {
            if (all.size() >= SORT_ITEMS) {
                break;
            }
            all.add(c);
        }
        Collections.shuffle(all, random);
        List<RoundItem> items = new ArrayList<>();
        Map<String, String> solution = new LinkedHashMap<>();
        for (Candidate c : all) {
            items.add(c.item());
            solution.put(c.item().id(), c.eraCode());
        }
        List<RoundItem> targets = chosen.stream()
                .map(e -> new RoundItem(e.getCode(), e.getNameUz(), orElse(e.getNameRu(), e.getNameUz()), "era"))
                .toList();
        return new Draft(items, targets, List.of(), solution);
    }

    /** Tezkor takror: savollar puli (davr yoki butun bank), to'g'ri javobsiz. */
    private Draft rapid(Era era) {
        List<QuizQuestion> pool = new ArrayList<>(era == null
                ? questionRepository.findAllByOrderByIdAsc()
                : questionRepository.findByEraId(era.getId()));
        if (pool.size() < RAPID_MIN) {
            throw tooLittle();
        }
        Collections.shuffle(pool, random);
        List<QuizQuestion> picked = pool.subList(0, Math.min(RAPID_MAX, pool.size()));
        Map<String, String> solution = new LinkedHashMap<>();
        picked.forEach(q -> solution.put(String.valueOf(q.getId()), String.valueOf(q.getCorrectIndex())));
        return new Draft(List.of(), List.of(), picked.stream().map(QuizService.QuestionDto::from).toList(),
                solution);
    }

    /** Xaritada top: davrdagi shaharlar (tasdiqlanganlari oldin), yechim — «x,y». */
    private Draft map(Era era) {
        int from = era.getYearFrom() == null ? -100_000 : era.getYearFrom();
        int to = era.getYearTo() == null ? 100_000 : era.getYearTo();
        List<MapFeature> cities = mapFeatureRepository.findForEra(era.getId(), COUNTRY, from, to).stream()
                .filter(f -> MapFeature.Kind.CITY.name().equalsIgnoreCase(f.getKind()))
                .filter(f -> !blank(f.getNameUz()) && parsePoint(f.getGeometry()) != null)
                .toList();
        List<MapFeature> verified = new ArrayList<>(cities.stream().filter(MapFeature::isVerified).toList());
        List<MapFeature> draft = new ArrayList<>(cities.stream().filter(f -> !f.isVerified()).toList());
        Collections.shuffle(verified, random);
        Collections.shuffle(draft, random);
        List<MapFeature> ordered = new ArrayList<>(verified);
        ordered.addAll(draft);
        List<MapFeature> picked = distinctBy(ordered, f -> f.getNameUz().trim().toLowerCase(Locale.ROOT), CITIES);
        if (picked.size() < MIN_CITIES) {
            throw tooLittle();
        }
        List<RoundItem> items = new ArrayList<>();
        Map<String, String> solution = new LinkedHashMap<>();
        for (MapFeature f : picked) {
            items.add(new RoundItem("c" + f.getId(), f.getNameUz(), orElse(f.getNameRu(), f.getNameUz()), "city"));
            solution.put("c" + f.getId(), f.getGeometry().trim());
        }
        return new Draft(items, List.of(), List.of(), solution);
    }

    /**
     * Qachon? (B86): davrning 5 ta sanali fakti — voqealar ({@code year_from}) va ajdodlar
     * tug'ilishi ({@code birth_year}, ko'pi bilan {@value #QACHON_HEROES_MAX} ta, mashhurlari oldin),
     * hammasi har xil yilda. Shkala davr chegaralari va fakt yillarini o'z ichiga oladi,
     * o'nlikka tashqariga yaxlitlanadi. Yechim — yil satri; mijozga hech bir yil berilmaydi.
     */
    private Draft qachon(Era era) {
        Integer eraFrom = era.getYearFrom();
        Integer eraTo = era.getYearTo();
        List<HistoricalEvent> eventPool = new ArrayList<>(eventRepository.findByEraIdOrderByYearFrom(era.getId())
                .stream()
                .filter(e -> e.getYearFrom() != null && !blank(e.getTitleUz()))
                .filter(e -> eraFrom == null || e.getYearFrom() >= eraFrom)
                .filter(e -> eraTo == null || e.getYearFrom() <= eraTo)
                .toList());
        Collections.shuffle(eventPool, random);

        List<Hero> heroPool = heroRepository.findByCountryOrderByFame(COUNTRY).stream()
                .filter(h -> era.getId().equals(h.getEraId()) && h.getBirthYear() != null && !blank(h.getNameUz()))
                .filter(h -> eraFrom == null || h.getBirthYear() >= eraFrom - QACHON_HERO_SLACK)
                .filter(h -> eraTo == null || h.getBirthYear() <= eraTo)
                .toList();
        List<Hero> famous = new ArrayList<>(heroPool.stream().filter(GameService::isFamous).toList());
        List<Hero> others = new ArrayList<>(heroPool.stream().filter(h -> !isFamous(h)).toList());
        Collections.shuffle(famous, random);
        Collections.shuffle(others, random);
        List<Hero> heroesOrdered = new ArrayList<>(famous);
        heroesOrdered.addAll(others);

        record Fact(RoundItem item, int year) {
        }
        Set<Integer> years = new HashSet<>();
        List<Fact> facts = new ArrayList<>();
        Set<Long> usedHeroes = new HashSet<>();
        for (Hero h : heroesOrdered) {
            if (facts.size() >= QACHON_HEROES_MAX) {
                break;
            }
            if (years.add(h.getBirthYear())) {
                facts.add(new Fact(birthItem(h), h.getBirthYear()));
                usedHeroes.add(h.getId());
            }
        }
        for (HistoricalEvent e : eventPool) {
            if (facts.size() >= QACHON_SIZE) {
                break;
            }
            if (years.add(e.getYearFrom())) {
                facts.add(new Fact(eventItem(e), e.getYearFrom()));
            }
        }
        // Voqealar yetmasa — chegaradan tashqari tug'ilishlar bilan to'ldiriladi
        for (Hero h : heroesOrdered) {
            if (facts.size() >= QACHON_SIZE) {
                break;
            }
            if (!usedHeroes.contains(h.getId()) && years.add(h.getBirthYear())) {
                facts.add(new Fact(birthItem(h), h.getBirthYear()));
                usedHeroes.add(h.getId());
            }
        }
        if (facts.size() < QACHON_SIZE) {
            throw tooLittle();
        }
        Collections.shuffle(facts, random);

        int lo = eraFrom == null ? Integer.MAX_VALUE : eraFrom;
        int hi = eraTo == null ? Integer.MIN_VALUE : eraTo;
        List<RoundItem> items = new ArrayList<>();
        Map<String, String> solution = new LinkedHashMap<>();
        for (Fact f : facts) {
            items.add(f.item());
            solution.put(f.item().id(), String.valueOf(f.year()));
            lo = Math.min(lo, f.year());
            hi = Math.max(hi, f.year());
        }
        int[] scale = qachonScale(lo, hi);
        Draft draft = new Draft(items, List.of(), List.of(), solution);
        draft.yearMin = scale[0];
        draft.yearMax = scale[1];
        draft.tolerance = qachonTolerance(scale[0], scale[1]);
        return draft;
    }

    /**
     * Shkala: o'nlikka tashqariga yaxlitlanadi; kengligi {@value #QACHON_MIN_SPAN} dan kam bo'lsa
     * ikki tomonga (imkon qadar teng, chegaralar o'nlikda qoladi) kengaytiriladi. Natija — [yearMin, yearMax].
     */
    static int[] qachonScale(int lo, int hi) {
        int min = Math.floorDiv(lo, 10) * 10;
        int max = -Math.floorDiv(-hi, 10) * 10;
        int lack = QACHON_MIN_SPAN - (max - min);
        if (lack > 0) {
            int down = -Math.floorDiv(-(lack / 2), 10) * 10; // yarmi, o'nlikka yuqoriga
            min -= down;
            max += lack - down;
        }
        return new int[] {min, max};
    }

    /** Dopusk «aniq», yil: shkala kengligining ±5 %, kamida 1. */
    static int qachonTolerance(int yearMin, int yearMax) {
        int span = Math.max(QACHON_MIN_SPAN, yearMax - yearMin);
        return Math.max(1, (int) Math.round(span * QACHON_EXACT_SHARE));
    }

    /** Taxmin uchun ball: dopusk ichida — 100; undan keyin 90 dan 0 gacha chiziqli, kenglikning 35 % ida — 0. */
    static int qachonPoints(int guess, int truth, int yearMin, int yearMax) {
        int span = Math.max(QACHON_MIN_SPAN, yearMax - yearMin);
        int tol = qachonTolerance(yearMin, yearMax);
        int zero = Math.max(tol + 1, (int) Math.round(span * QACHON_ZERO_SHARE));
        int d = Math.abs(guess - truth);
        if (d <= tol) {
            return QACHON_MAX_POINTS;
        }
        if (d >= zero) {
            return 0;
        }
        return (int) Math.round(QACHON_NEAR_MAX * (zero - d) / (double) (zero - tol));
    }

    /** Yil satri → son; bo'sh yoki son emas — null. */
    static Integer parseYear(String value) {
        if (value == null) {
            return null;
        }
        try {
            return Integer.parseInt(value.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static boolean isFamous(Hero h) {
        String tier = h.getFameTier();
        return tier != null && ("S".equals(tier) || "A".equals(tier) || "B".equals(tier));
    }

    private static RoundItem birthItem(Hero h) {
        return new RoundItem("b" + h.getId(), h.getNameUz(), orElse(h.getNameRu(), h.getNameUz()), "birth");
    }

    // ============================ Tekshirish va natija ============================

    /**
     * Bitta javobni darhol tekshirish — faqat juftlash, xarita va qachon (boshqa turlarda yechim
     * ochilib qolmasin: 400). Qachon'da birinchi taxmin qotadi: qayta tekshiruv o'sha natijani qaytaradi. Raund o'chmaydi. Xato urinishlarni server sanaydi: juftlashda
     * ball kamayadi, xaritada {@value #MAP_ATTEMPTS} ta xatodan keyin to'g'ri nuqta ochiladi
     * (mijozning {@code reveal} bayrog'i hisobga olinmaydi) va shu shahar ballga sanalmaydi.
     */
    public Check check(GameKind kind, String roundId, String itemId, String value, boolean reveal) {
        StoredRound stored = live(kind, roundId);
        if (kind != GameKind.JUFTLASH && kind != GameKind.XARITADA && kind != GameKind.QACHON) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bu o'yinda javob oldindan tekshirilmaydi");
        }
        String expected = stored.solution().get(itemId);
        if (expected == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bunday element yo'q");
        }
        if (kind == GameKind.QACHON) {
            Integer guess = parseYear(value);
            if (guess == null || guess < stored.yearMin() || guess > stored.yearMax()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Yil shkaladan tashqarida");
            }
            stored.guesses().putIfAbsent(itemId, String.valueOf(guess)); // birinchi javob qotadi
            int first = Integer.parseInt(stored.guesses().get(itemId));
            int points = qachonPoints(first, Integer.parseInt(expected), stored.yearMin(), stored.yearMax());
            return new Check(points >= QACHON_CLOSE, expected, points);
        }
        boolean ok = matches(kind, expected, value, stored.tolerance());
        if (!ok) {
            stored.misses().merge(itemId, 1, Integer::sum);
            stored.mistakes().incrementAndGet();
        }
        boolean show = kind == GameKind.XARITADA && (ok || stored.misses().getOrDefault(itemId, 0) >= stored.attempts());
        return new Check(ok, show ? expected : null, null);
    }

    /**
     * Raundni yakunlaydi: ball server yechimi bo'yicha hisoblanadi, raund o'chiriladi (qayta
     * yuborish — 404) va natija {@link QuizService#recordGame} ga yoziladi.
     */
    public GameResult submit(GameKind kind, String clientId, String roundId, List<Answer> answers) {
        StoredRound stored = live(kind, roundId);
        List<Answer> given = answers == null ? List.of() : answers;
        if (given.size() > MAX_ANSWERS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Bir raundda " + MAX_ANSWERS + " tadan ko'p javob bo'lmaydi");
        }
        Map<String, String> byItem = new LinkedHashMap<>();
        for (Answer a : given) {
            if (a != null && a.itemId() != null) {
                byItem.putIfAbsent(a.itemId(), a.value());
            }
        }
        if (kind == GameKind.QACHON) {
            return submitQachon(stored, clientId, roundId, byItem);
        }
        List<Verdict> verdicts = new ArrayList<>();
        int score = 0;
        // Tezkor: faqat javob berilgan savollar hisoblanadi (vaqt/jon tugagan bo'lishi mumkin);
        // boshqalarda — raunddagi hamma element, javobsizi xato.
        Set<String> ids = kind == GameKind.TEZKOR ? new HashSet<>(byItem.keySet()) : stored.solution().keySet();
        for (Map.Entry<String, String> e : stored.solution().entrySet()) {
            if (!ids.contains(e.getKey())) {
                continue;
            }
            String got = byItem.get(e.getKey());
            boolean ok = got != null && matches(kind, e.getValue(), got, stored.tolerance());
            // Xaritada: nuqtasi ochib berilgan shahar (urinishlar tugagan) ball bermaydi
            if (kind == GameKind.XARITADA && stored.misses().getOrDefault(e.getKey(), 0) >= stored.attempts()) {
                ok = false;
            }
            if (ok) {
                score++;
            }
            verdicts.add(new Verdict(e.getKey(), e.getValue(), got, ok, stored.notes().get(e.getKey())));
        }
        int total = verdicts.size();
        // Juftlash: har bir xato juftlash urinishi bitta ballni oladi
        if (kind == GameKind.JUFTLASH) {
            score = Math.max(0, score - stored.mistakes().get());
        }
        // Raund bir martalik: ikki parallel yuborishdan faqat biri o'tadi
        if (!rounds.remove(roundId, stored)) {
            throw expired();
        }
        QuizService.GameResultXp xp = quizService.recordGame(clientId,
                "game:" + kind.code() + ":" + stored.era(), score, total);
        return new GameResult(score, total, xp.xpEarned(), xp.totalXp(), xp.streakDays(), xp.firstAttempt(),
                verdicts, xp.newlyUnlocked());
    }

    /**
     * Qachon? natijasi: fakt bo'yicha taxmin — check'dagi birinchi taxmin, u bo'lmasa (masalan,
     * tarmoq uzilgan) submit dagi shkala ichidagi qiymat. {@code quiz_results} ga ball emas,
     * «to'g'ri javob ekvivalenti» yoziladi: score = floor(Σball/100), total = faktlar soni —
     * aks holda yutuqlar («savollar soni») va o'qituvchi hisobotidagi o'rtacha foiz buziladi.
     */
    private GameResult submitQachon(StoredRound stored, String clientId, String roundId, Map<String, String> byItem) {
        List<Verdict> verdicts = new ArrayList<>();
        int sum = 0;
        for (Map.Entry<String, String> e : stored.solution().entrySet()) {
            String id = e.getKey();
            int truth = Integer.parseInt(e.getValue());
            Integer guess = parseYear(stored.guesses().get(id));
            if (guess == null) {
                Integer late = parseYear(byItem.get(id));
                if (late != null && late >= stored.yearMin() && late <= stored.yearMax()) {
                    guess = late;
                }
            }
            int points = guess == null ? 0 : qachonPoints(guess, truth, stored.yearMin(), stored.yearMax());
            sum += points;
            verdicts.add(new Verdict(id, e.getValue(), guess == null ? null : String.valueOf(guess),
                    points >= QACHON_CLOSE, String.valueOf(points)));
        }
        int score = sum / QACHON_MAX_POINTS;
        int total = verdicts.size();
        if (!rounds.remove(roundId, stored)) {
            throw expired();
        }
        QuizService.GameResultXp xp = quizService.recordGame(clientId,
                "game:" + GameKind.QACHON.code() + ":" + stored.era(), score, total);
        return new GameResult(score, total, xp.xpEarned(), xp.totalXp(), xp.streakDays(), xp.firstAttempt(),
                verdicts, xp.newlyUnlocked());
    }

    // ============================ Yordamchilar ============================

    private static ResponseStatusException expired() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Raund eskirdi, qaytadan boshla");
    }

    /** Raund bor, muddati o'tmagan va turi mos bo'lishi shart. */
    private StoredRound live(GameKind kind, String roundId) {
        StoredRound stored = roundId == null ? null : rounds.get(roundId);
        if (stored == null || stored.kind() != kind || isExpired(stored, clock.instant())) {
            throw expired();
        }
        return stored;
    }

    private static boolean isExpired(StoredRound round, Instant now) {
        return round.createdAt().plus(TTL).isBefore(now);
    }

    /** Xotira to'lsa eng eski raundni chiqaradi: ommaviy so'rov boshqa bolalarni bloklay olmaydi. */
    private void evictOldestIfFull() {
        while (rounds.size() >= MAX_ROUNDS) {
            rounds.entrySet().stream().min(Comparator.comparing(e -> e.getValue().createdAt()))
                    .ifPresentOrElse(e -> rounds.remove(e.getKey()), rounds::clear);
        }
    }

    /** Muddati o'tgan raundlarni olib tashlaydi (har yangi raundda). */
    void sweep() {
        Instant now = clock.instant();
        rounds.values().removeIf(r -> isExpired(r, now));
    }

    /** To'g'rimi: xaritada nuqta masofasi ≤ {@link #TOLERANCE}, boshqalarda aynan teng. */
    static boolean matches(GameKind kind, String expected, String value) {
        return matches(kind, expected, value, TOLERANCE);
    }

    static boolean matches(GameKind kind, String expected, String value, int tolerance) {
        if (value == null) {
            return false;
        }
        if (kind == GameKind.XARITADA) {
            double[] want = parsePoint(expected);
            double[] got = parsePoint(value);
            return want != null && got != null
                    && Math.hypot(want[0] - got[0], want[1] - got[1]) <= tolerance;
        }
        return expected.equals(value.trim());
    }

    /** «x,y» → [x, y]; shakl noto'g'ri yoki son cheksiz bo'lsa null. */
    static double[] parsePoint(String text) {
        if (text == null) {
            return null;
        }
        String[] parts = text.trim().split(",");
        if (parts.length != 2) {
            return null;
        }
        try {
            double x = Double.parseDouble(parts[0].trim());
            double y = Double.parseDouble(parts[1].trim());
            return Double.isFinite(x) && Double.isFinite(y) ? new double[] {x, y} : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    /** Davrning har xil yilli voqealari (aralashtirilgan), {@code limit} tagacha. */
    private List<HistoricalEvent> distinctYears(Era era, int limit) {
        List<HistoricalEvent> pool = new ArrayList<>(eventRepository.findByEraIdOrderByYearFrom(era.getId()).stream()
                .filter(e -> e.getYearFrom() != null && !blank(e.getTitleUz()))
                .toList());
        Collections.shuffle(pool, random);
        return distinctBy(pool, HistoricalEvent::getYearFrom, limit);
    }

    /** Birinchi uchragan, kaliti takrorlanmagan elementlar (tartib saqlanadi). */
    private static <T, K> List<T> distinctBy(List<T> items, Function<T, K> key, int limit) {
        Set<K> seen = new HashSet<>();
        List<T> result = new ArrayList<>();
        for (T item : items) {
            if (result.size() >= limit) {
                break;
            }
            if (seen.add(key.apply(item))) {
                result.add(item);
            }
        }
        return result;
    }

    private static RoundItem eventItem(HistoricalEvent e) {
        return new RoundItem("e" + e.getId(), e.getTitleUz(), orElse(e.getTitleRu(), e.getTitleUz()), "event");
    }

    private static boolean blank(String s) {
        return s == null || s.isBlank();
    }

    private static String orElse(String preferred, String fallback) {
        return blank(preferred) ? fallback : preferred;
    }
}
