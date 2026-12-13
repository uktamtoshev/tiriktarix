package uz.tiriktarix.classroom;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.common.TextNormalizer;
import uz.tiriktarix.era.Curriculum;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.event.HistoricalEvent;
import uz.tiriktarix.event.HistoricalEventRepository;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.factcard.FactCardRepository;
import uz.tiriktarix.film.Film;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.map.MapFeature;
import uz.tiriktarix.map.MapFeatureRepository;
import uz.tiriktarix.quiz.QuizQuestion;
import uz.tiriktarix.quiz.QuizQuestionRepository;
import uz.tiriktarix.quiz.QuizService;

/**
 * «Bugungi dars» (B64): davr bo'yicha dars to'plami — 10 savol, 3 ajdod, film + 3 savol,
 * suhbat uchun 3 savol, 5 voqea va shu davr uchun ochiq o'yinlar.
 *
 * <p>Faqat bankdagi tekshirilgan savollar; AI generatsiyasi yo'q. {@code correctIndex} o'qituvchi
 * uchun ochiq (ommaviy /api/quiz/** da yo'q), shuning uchun faqat /api/teacher/** orqali beriladi.
 * Faqat o'qish — bazaga hech narsa yozilmaydi.
 */
@Service
public class LessonKitService {

    private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");
    private static final String DEFAULT_COUNTRY = "UZ";

    public static final int QUESTIONS = 10;
    public static final int HERO_FIRST = 5;
    public static final int HEROES = 3;
    public static final int FILM_QUESTIONS = 3;
    public static final int EVENTS = 5;
    public static final int SEARCH_MAX = 10;
    static final int SEARCH_MIN_CHARS = 2;
    static final int GAME_MIN_TITLES = 4;
    static final int GAME_MIN_EVENTS = 5;
    static final int GAME_MIN_CITIES = 5;
    /** B86 «Qachon?»: davrda kamida shuncha har xil sanali yil (voqealar + tug'ilishlar). */
    static final int GAME_MIN_QACHON = 5;

    public record KitQuestion(Long id, String questionUz, String questionRu, List<String> options,
                              List<String> optionsRu, int correctIndex, String explanationUz,
                              String explanationRu, String heroSlug, String heroNameUz, String heroNameRu) {
    }

    public record KitHero(String slug, String nameUz, String nameRu, String titleUz, String titleRu,
                          String portraitUrl, int questionCount) {
    }

    public record KitFilm(Long id, String titleUz, String titleRu, Integer durationMinutes, String posterEmoji) {
    }

    public record ChatPrompt(String heroSlug, String heroNameUz, String heroNameRu, String questionUz,
                             String questionRu) {
    }

    public record KitEvent(Long id, String titleUz, String titleRu, Integer yearFrom) {
    }

    public record LessonKit(String eraCode, String eraNameUz, String eraNameRu, List<Integer> grades,
                            List<KitQuestion> questions, List<KitHero> heroes, KitFilm film,
                            List<KitQuestion> filmQuestions, List<ChatPrompt> chatPrompts,
                            List<KitEvent> events, List<String> games) {
    }

    /** Qidiruv natijasi: ajdod + u mansub davr kodi. */
    public record KitHeroHit(String slug, String nameUz, String nameRu, String titleUz, String titleRu,
                             String portraitUrl, String eraCode, int questionCount) {
    }

    private final EraRepository eras;
    private final HeroRepository heroes;
    private final QuizQuestionRepository questions;
    private final FactCardRepository cards;
    private final FilmRepository films;
    private final HistoricalEventRepository events;
    private final MapFeatureRepository mapFeatures;

    public LessonKitService(EraRepository eras, HeroRepository heroes, QuizQuestionRepository questions,
                            FactCardRepository cards, FilmRepository films, HistoricalEventRepository events,
                            MapFeatureRepository mapFeatures) {
        this.eras = eras;
        this.heroes = heroes;
        this.questions = questions;
        this.cards = cards;
        this.films = films;
        this.events = events;
        this.mapFeatures = mapFeatures;
    }

    /**
     * To'plam. {@code shuffle=false} — seed bugungi kun (Toshkent): kun davomida barqaror;
     * {@code shuffle=true} — tasodifiy seed («Boshqa to'plam»).
     */
    public LessonKit kit(String eraCode, String heroSlug, boolean shuffle) {
        long seed = shuffle ? ThreadLocalRandom.current().nextLong() : LocalDate.now(TASHKENT).toEpochDay();
        return kit(eraCode, heroSlug, seed);
    }

    LessonKit kit(String eraCode, String heroSlug, long seed) {
        Era era = eras.findByCode(eraCode == null ? "" : eraCode.strip())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Davr topilmadi"));
        String country = era.getCountry() == null ? DEFAULT_COUNTRY : era.getCountry();
        List<Hero> eraHeroes = heroes.findByCountryOrderByFame(country).stream()
                .filter(h -> era.getId().equals(h.getEraId()))
                .toList();
        Hero chosen = findChosen(eraHeroes, heroSlug);
        List<Hero> top = topHeroes(eraHeroes, chosen);
        Map<Long, Hero> byId = new LinkedHashMap<>();
        eraHeroes.forEach(h -> byId.put(h.getId(), h));

        // Savollar puli: davrning o'z savollari + davr ajdodlarining savollari (takrorsiz)
        Map<Long, QuizQuestion> pool = new LinkedHashMap<>();
        for (QuizQuestion q : questions.findByEraId(era.getId())) pool.put(q.getId(), q);
        for (Hero h : eraHeroes) {
            for (QuizQuestion q : questions.findByHeroId(h.getId())) pool.putIfAbsent(q.getId(), q);
        }
        List<QuizQuestion> all = new ArrayList<>(pool.values());
        List<QuizQuestion> picked = pick(all, chosen == null ? null : chosen.getId(), QUESTIONS, seed);
        List<KitQuestion> kitQuestions = picked.stream().map(q -> toQuestion(q, byId)).toList();

        List<KitHero> kitHeroes = top.stream()
                .map(h -> new KitHero(h.getSlug(), h.getNameUz(), h.getNameRu(), h.getTitleUz(), h.getTitleRu(),
                        h.getPortraitUrl(), (int) questions.countByHeroId(h.getId())))
                .toList();

        Film film = films.findByEraIdAndStatusOrderByIdAsc(era.getId(), "PUBLISHED").stream().findFirst().orElse(null);
        KitFilm kitFilm = film == null ? null
                : new KitFilm(film.getId(), film.getTitleUz(), film.getTitleRu(), film.getDurationMinutes(),
                        film.getPosterEmoji());
        List<KitQuestion> filmQuestions = film == null ? List.of() : filmQuestions(film, pool, byId, seed);

        List<ChatPrompt> chatPrompts = chatPrompts(top, seed);
        List<HistoricalEvent> eraEvents = events.findByEraIdOrderByYearFrom(era.getId());
        List<KitEvent> kitEvents = pickEvents(eraEvents);

        return new LessonKit(era.getCode(), era.getNameUz(), era.getNameRu(), Curriculum.gradesForEra(era.getCode()),
                kitQuestions, kitHeroes, kitFilm, filmQuestions, chatPrompts, kitEvents,
                games(eraHeroes, eraEvents, era, country));
    }

    /**
     * Davr uchun mavjud o'yinlar (B90: topshiriq mastyori) — to'plamsiz, faqat ro'yxat.
     * Hisob «Bugungi dars» dagi {@code games} bilan bir xil. Noma'lum davr — 404.
     */
    public List<String> gamesFor(String eraCode) {
        Era era = eras.findByCode(eraCode == null ? "" : eraCode.strip())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Davr topilmadi"));
        String country = era.getCountry() == null ? DEFAULT_COUNTRY : era.getCountry();
        List<Hero> eraHeroes = heroes.findByCountryOrderByFame(country).stream()
                .filter(h -> era.getId().equals(h.getEraId()))
                .toList();
        List<HistoricalEvent> eraEvents = events.findByEraIdOrderByYearFrom(era.getId());
        return games(eraHeroes, eraEvents, era, country);
    }

    /** Ajdod nomi bo'yicha qidiruv (≤10). Lotin/kirill, harf registrisiz, apostrof farqisiz. */
    public List<KitHeroHit> search(String q) {
        String needle = TextNormalizer.normalize(q);
        if (needle.length() < SEARCH_MIN_CHARS) return List.of();
        Map<Long, String> eraCodes = new LinkedHashMap<>();
        for (Era e : eras.findAll()) eraCodes.put(e.getId(), e.getCode());
        List<KitHeroHit> hits = new ArrayList<>();
        for (Hero h : heroes.findByCountryOrderByFame(DEFAULT_COUNTRY)) {
            if (hits.size() >= SEARCH_MAX) break;
            String code = h.getEraId() == null ? null : eraCodes.get(h.getEraId());
            if (code == null) continue;
            boolean match = TextNormalizer.normalize(h.getNameUz()).contains(needle)
                    || TextNormalizer.normalize(h.getNameRu()).contains(needle);
            if (!match) continue;
            hits.add(new KitHeroHit(h.getSlug(), h.getNameUz(), h.getNameRu(), h.getTitleUz(), h.getTitleRu(),
                    h.getPortraitUrl(), code, (int) questions.countByHeroId(h.getId())));
        }
        return hits;
    }

    // ============================== Tanlash ==============================

    /**
     * Ajdod tanlangan bo'lsa — avval uning ≤5 savoli, qolgani qolgan ajdodlar bo'yicha muvozanatlanadi.
     */
    List<QuizQuestion> pick(List<QuizQuestion> all, Long heroId, int n, long seed) {
        List<QuizQuestion> result = new ArrayList<>();
        if (heroId != null) {
            List<QuizQuestion> own = all.stream().filter(q -> heroId.equals(q.getHeroId())).toList();
            result.addAll(balanced(own, Math.min(HERO_FIRST, n), seed));
        }
        Set<Long> used = new LinkedHashSet<>();
        result.forEach(q -> used.add(q.getId()));
        List<QuizQuestion> rest = all.stream().filter(q -> !used.contains(q.getId())).toList();
        result.addAll(balanced(rest, n - result.size(), seed));
        return result;
    }

    /**
     * Ajdodlar (heroId==null — «davr» guruhi) bo'yicha muvozanatli tanlash: guruhlar ichida va
     * guruhlar orasida tartib {@link #order} bo'yicha (bir xil seed — bir xil natija), so'ng
     * guruhlardan navbatma-navbat {@code n} tagacha.
     */
    static List<QuizQuestion> balanced(List<QuizQuestion> pool, int n, long seed) {
        if (n <= 0 || pool.isEmpty()) return List.of();
        Map<Long, List<QuizQuestion>> groups = new LinkedHashMap<>();
        for (QuizQuestion q : pool) {
            groups.computeIfAbsent(q.getHeroId() == null ? -1L : q.getHeroId(), k -> new ArrayList<>()).add(q);
        }
        List<Map.Entry<Long, List<QuizQuestion>>> ordered = new ArrayList<>(groups.entrySet());
        ordered.sort(Comparator.comparingLong((Map.Entry<Long, List<QuizQuestion>> e) -> order(e.getKey(), seed))
                .thenComparingLong(Map.Entry::getKey));
        List<List<QuizQuestion>> lists = new ArrayList<>();
        for (Map.Entry<Long, List<QuizQuestion>> e : ordered) {
            List<QuizQuestion> list = new ArrayList<>(e.getValue());
            list.sort(Comparator.comparingLong((QuizQuestion q) -> order(q.getId(), seed))
                    .thenComparingLong(QuizQuestion::getId));
            lists.add(list);
        }
        List<QuizQuestion> out = new ArrayList<>();
        for (int round = 0; out.size() < n; round++) {
            boolean any = false;
            for (List<QuizQuestion> list : lists) {
                if (round < list.size() && out.size() < n) {
                    out.add(list.get(round));
                    any = true;
                }
            }
            if (!any) break;
        }
        return out;
    }

    /**
     * Barqaror aralashtirish kaliti. Spetsifikatsiyada {@code mix(id) ^ seed}, lekin kichik
     * seed (epochDay) faqat quyi bitlarni o'zgartiradi — tartib kundan-kunga deyarli o'zgarmasdi.
     * Shu sababli seed ham {@link QuizService#mix} dan o'tkaziladi.
     */
    static long order(long id, long seed) {
        return QuizService.mix(id ^ QuizService.mix(seed));
    }

    private static Hero findChosen(List<Hero> eraHeroes, String slug) {
        if (slug == null || slug.isBlank()) return null;
        return eraHeroes.stream().filter(h -> slug.strip().equals(h.getSlug())).findFirst().orElse(null);
    }

    /** Davrning eng mashhur 3 ajdodi; tanlangani birinchi. */
    private static List<Hero> topHeroes(List<Hero> eraHeroes, Hero chosen) {
        List<Hero> out = new ArrayList<>();
        if (chosen != null) out.add(chosen);
        for (Hero h : eraHeroes) {
            if (out.size() >= HEROES) break;
            if (chosen == null || !h.getId().equals(chosen.getId())) out.add(h);
        }
        return out;
    }

    private List<KitQuestion> filmQuestions(Film film, Map<Long, QuizQuestion> eraPool, Map<Long, Hero> byId,
                                            long seed) {
        // Film uchun alohida savol yozilmaydi — QuizService.filmPool kabi: ajdod + davr puli
        Map<Long, QuizQuestion> pool = new LinkedHashMap<>();
        if (film.getHeroId() != null) {
            for (QuizQuestion q : questions.findByHeroId(film.getHeroId())) pool.put(q.getId(), q);
        }
        eraPool.values().forEach(q -> pool.putIfAbsent(q.getId(), q));
        return balanced(new ArrayList<>(pool.values()), FILM_QUESTIONS, seed).stream()
                .map(q -> toQuestion(q, byId)).toList();
    }

    private List<ChatPrompt> chatPrompts(List<Hero> top, long seed) {
        List<ChatPrompt> out = new ArrayList<>();
        for (Hero h : top) {
            cards.findByHeroIdAndVerifiedTrue(h.getId()).stream()
                    .filter(c -> c.getQuestionUz() != null && !c.getQuestionUz().isBlank())
                    .min(Comparator.comparingLong((FactCard c) -> order(c.getId(), seed))
                            .thenComparingLong(FactCard::getId))
                    .ifPresent(c -> out.add(new ChatPrompt(h.getSlug(), h.getNameUz(), h.getNameRu(),
                            c.getQuestionUz().strip(), blankToNull(c.getQuestionRu()))));
        }
        return out;
    }

    /** ≤5 voqea, yillari har xil; ko'p bo'lsa — davr bo'ylab tekis tanlanadi. */
    static List<KitEvent> pickEvents(List<HistoricalEvent> all) {
        List<HistoricalEvent> distinct = new ArrayList<>();
        Set<Integer> years = new LinkedHashSet<>();
        for (HistoricalEvent e : all) {
            if (e.getYearFrom() != null && e.getTitleUz() != null && years.add(e.getYearFrom())) distinct.add(e);
        }
        distinct.sort(Comparator.comparingInt(HistoricalEvent::getYearFrom));
        List<HistoricalEvent> chosen = new ArrayList<>();
        if (distinct.size() <= EVENTS) {
            chosen.addAll(distinct);
        } else {
            for (int i = 0; i < EVENTS; i++) {
                chosen.add(distinct.get(Math.round(i * (distinct.size() - 1) / (float) (EVENTS - 1))));
            }
        }
        return chosen.stream()
                .map(e -> new KitEvent(e.getId(), e.getTitleUz(), e.getTitleRu(), e.getYearFrom()))
                .toList();
    }

    /**
     * Davr uchun mavjud o'yinlar: tezkor va qaysi-davr har doim. «Qachon?» — voqea yillari va
     * ajdodlar tug'ilgan yillaridan kamida {@value #GAME_MIN_QACHON} tasi har xil bo'lsa (taxminiy
     * baho, davr chegarasi bo'yicha filtrsiz: server baribir 404 bersa, o'yin sahifasi buni ko'rsatadi).
     */
    private List<String> games(List<Hero> eraHeroes, List<HistoricalEvent> eraEvents, Era era, String country) {
        List<String> out = new ArrayList<>();
        long titles = eraHeroes.stream().map(Hero::getTitleUz).filter(t -> t != null && !t.isBlank())
                .map(String::strip).distinct().count();
        if (titles >= GAME_MIN_TITLES) out.add("juftlash");
        long eventCount = eraEvents.stream().filter(e -> e.getYearFrom() != null).count();
        if (eventCount >= GAME_MIN_EVENTS) out.add("tartibla");
        long datedYears = java.util.stream.Stream.concat(
                        eraEvents.stream().map(HistoricalEvent::getYearFrom),
                        eraHeroes.stream().map(Hero::getBirthYear))
                .filter(java.util.Objects::nonNull).distinct().count();
        if (datedYears >= GAME_MIN_QACHON) out.add("qachon");
        out.add("qaysi-davr");
        out.add("tezkor");
        if (cityCount(era, country) >= GAME_MIN_CITIES) out.add("xaritada");
        return out;
    }

    private long cityCount(Era era, String country) {
        int from = era.getYearFrom() == null ? -100_000 : era.getYearFrom();
        int to = era.getYearTo() == null ? 100_000 : era.getYearTo();
        return mapFeatures.findForEra(era.getId(), country, from, to).stream()
                .filter(f -> MapFeature.Kind.CITY.name().equalsIgnoreCase(f.getKind()))
                .filter(f -> f.getNameUz() != null && !f.getNameUz().isBlank())
                .count();
    }

    private static KitQuestion toQuestion(QuizQuestion q, Map<Long, Hero> byId) {
        Hero h = q.getHeroId() == null ? null : byId.get(q.getHeroId());
        return new KitQuestion(q.getId(), q.getQuestionUz(), q.getQuestionRu(), q.getOptions(), q.getOptionsRu(),
                q.getCorrectIndex(), q.getExplanationUz(), q.getExplanationRu(),
                h == null ? null : h.getSlug(), h == null ? null : h.getNameUz(), h == null ? null : h.getNameRu());
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }
}
