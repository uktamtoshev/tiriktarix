package uz.tiriktarix.kimbu;

import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Random;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.kimbu.KimBu.DayState;
import uz.tiriktarix.kimbu.KimBu.Hints;
import uz.tiriktarix.kimbu.KimBu.Option;
import uz.tiriktarix.kimbu.KimBu.Puzzle;
import uz.tiriktarix.kimbu.KimBu.Stats;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;
import uz.tiriktarix.quiz.QuizService;

/**
 * «Kim bu?» — kun jumbog'i (B47). Bir kunda butun mamlakat uchun bitta ajdod: olti medalyon,
 * to'rt urinish, har xatodan keyin yangi maslahat (davr → tug'ilgan asr → unvon → portret).
 *
 * <p>Jumboq sana bo'yicha deterministik tanlanadi ({@link QuizService#mix}) — server qayta
 * ishga tushsa ham bugungi ajdod va medalyonlar tartibi o'zgarmaydi. Kun ichidagi
 * noto'g'ri tanlovlar xotirada ({@code GameService} raundlari kabi), yakun esa bitta
 * {@code quiz_results} qatori: scope «kimbu:{slug}», total = 4, score = 5 − urinish
 * (topilmasa 0). Shu sabab «3/4 urinish» qayta ishga tushgandan keyin ham tiklanadi.
 */
@Service
public class KimBuService {

    static final String COUNTRY = "UZ";
    static final int MAX_ATTEMPTS = 4;
    static final int OPTIONS = 6;
    /** Javob davridan ko'pi bilan 3 ta chalg'ituvchi — aks holda 1-maslahat hech narsa bermaydi. */
    static final int SAME_ERA_MAX = 3;
    /** «Bugun N% topdi» shu sondan kam tugatgan bo'lsa ko'rsatilmaydi. */
    static final int MIN_STATS = 5;
    static final long STATS_TTL_MS = 60_000L;
    static final String SCOPE_PREFIX = "kimbu:";
    /** XP urinish raqami bo'yicha: 1-dan topsa 15, ... 4-dan topsa 6. */
    static final int[] XP = {15, 12, 9, 6};

    private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");
    private static final Set<String> ANSWER_TIERS = Set.of("S", "A", "B");

    /** Bugungi noto'g'ri tanlovlar (kalit — clientId). */
    record Progress(LocalDate day, List<String> wrong) {
    }

    private record StatsCache(LocalDate day, String scope, long at, Stats stats) {
    }

    private final HeroRepository heroRepository;
    private final EraRepository eraRepository;
    private final QuizResultRepository resultRepository;
    private final ProfileService profileService;
    private final QuizService quizService;
    private final Clock clock;

    private final Map<String, Progress> progress = new ConcurrentHashMap<>();
    /** Portret fayl nomi javob ismini ochib qo'yadi — mijozga faqat tasodifiy ishora beriladi. */
    private final Map<String, String> portraitByRef = new ConcurrentHashMap<>();
    private final Map<String, String> refByPortrait = new ConcurrentHashMap<>();
    private final java.security.SecureRandom secureRandom = new java.security.SecureRandom();
    private volatile Puzzle cached;
    private volatile StatsCache statsCache;

    @Autowired
    public KimBuService(HeroRepository heroRepository, EraRepository eraRepository,
                        QuizResultRepository resultRepository, ProfileService profileService,
                        QuizService quizService) {
        this(heroRepository, eraRepository, resultRepository, profileService, quizService,
                Clock.system(TASHKENT));
    }

    /** Sinovlar uchun: soat berilgan. */
    KimBuService(HeroRepository heroRepository, EraRepository eraRepository,
                 QuizResultRepository resultRepository, ProfileService profileService,
                 QuizService quizService, Clock clock) {
        this.heroRepository = heroRepository;
        this.eraRepository = eraRepository;
        this.resultRepository = resultRepository;
        this.profileService = profileService;
        this.quizService = quizService;
        this.clock = clock;
    }

    /** Sinovlar uchun: xotiradagi kun holatlari. */
    Map<String, Progress> progress() {
        return progress;
    }

    // ============================ Sof qoidalar ============================

    /** Yil → asr: 1336 → 14, 1300 → 13, −329 → −4 (manfiy — miloddan avvalgi). */
    static int centuryOf(int year) {
        return year > 0 ? (year - 1) / 100 + 1 : -((-year - 1) / 100 + 1);
    }

    static int xpFor(boolean solved, int attempts) {
        if (!solved || attempts < 1 || attempts > MAX_ATTEMPTS) {
            return 0;
        }
        return XP[attempts - 1];
    }

    /** Natija kodi: 1-urinishda topsa 4/4, ... 4-urinishda 1/4, topilmasa 0/4. */
    static int scoreOf(boolean solved, int attempts) {
        return solved ? MAX_ATTEMPTS + 1 - attempts : 0;
    }

    /** {@link #scoreOf} ning teskarisi (topilmagan o'yin — barcha urinishlar sarflangan). */
    static int attemptsOf(int score) {
        return score > 0 ? MAX_ATTEMPTS + 1 - score : MAX_ATTEMPTS;
    }

    /** Javoblar havzasi: S/A/B daraja, davri, tug'ilgan yili, unvoni va portreti bor ajdod. */
    static boolean eligible(Hero h) {
        return h != null && h.getFameTier() != null && ANSWER_TIERS.contains(h.getFameTier())
                && h.getEraId() != null && h.getBirthYear() != null
                && h.getTitleUz() != null && !h.getTitleUz().isBlank()
                && h.getPortraitUrl() != null && !h.getPortraitUrl().isBlank()
                && h.getSlug() != null && h.getNameUz() != null && !h.getNameUz().isBlank();
    }

    // ============================ Kun jumbog'i ============================

    /** Kun jumbog'i (keshlanadi, kun almashganda qayta hisoblanadi). */
    Puzzle puzzleFor(LocalDate day) {
        Puzzle p = cached;
        if (p != null && p.day().equals(day)) {
            return p;
        }
        p = buildPuzzle(day);
        cached = p;
        return p;
    }

    private Puzzle buildPuzzle(LocalDate day) {
        List<Hero> all = heroRepository.findByCountryOrderByFame(COUNTRY);
        List<Hero> pool = new ArrayList<>(all.stream().filter(KimBuService::eligible).toList());
        if (pool.size() < OPTIONS) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bugun jumboq yo'q");
        }
        // Kunlik topishmoq bilan bir xil: id hashi bo'yicha barqaror aralashtirish, har ajdod sikl davomida bir marta
        pool.sort(Comparator.comparingLong((Hero h) -> QuizService.mix(h.getId()))
                .thenComparingLong(Hero::getId));
        Hero answer = pool.get((int) Math.floorMod(day.toEpochDay(), (long) pool.size()));
        Random rnd = new Random(QuizService.mix(day.toEpochDay() ^ answer.getId()));

        List<Hero> distractors = distractors(all, answer, rnd);
        if (distractors.size() < OPTIONS - 1) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bugun jumboq yo'q");
        }
        List<Hero> options = new ArrayList<>(distractors);
        options.add(answer);
        Collections.shuffle(options, rnd);
        Era era = eraRepository.findById(answer.getEraId()).orElse(null);
        return new Puzzle(day, answer, era, List.copyOf(options));
    }

    /**
     * 5 ta chalg'ituvchi: avval S/A/B, yetmasa C. Ism javobdan va bir-biridan farq qiladi.
     * Javob davridan ko'pi bilan {@link #SAME_ERA_MAX} ta (bor bo'lsa shuncha), qolgani boshqa davrlardan.
     * Nomzodlar id bo'yicha tartiblanib, keyin {@code rnd} bilan aralashtiriladi — bazadagi tartibga bog'liq emas.
     */
    static List<Hero> distractors(List<Hero> all, Hero answer, Random rnd) {
        Set<String> names = new HashSet<>();
        names.add(nameKey(answer));
        List<Hero> strong = new ArrayList<>();
        List<Hero> weak = new ArrayList<>();
        List<Hero> sorted = new ArrayList<>(all.stream()
                .filter(h -> h.getId() != null && !h.getId().equals(answer.getId()))
                .filter(h -> h.getSlug() != null && h.getNameUz() != null && !h.getNameUz().isBlank())
                .toList());
        sorted.sort(Comparator.comparingLong(Hero::getId));
        for (Hero h : sorted) {
            if (!names.add(nameKey(h))) {
                continue;
            }
            if (h.getFameTier() != null && ANSWER_TIERS.contains(h.getFameTier())) {
                strong.add(h);
            } else {
                weak.add(h);
            }
        }
        Collections.shuffle(strong, rnd);
        Collections.shuffle(weak, rnd);

        int need = OPTIONS - 1;
        List<Hero> picked = new ArrayList<>(need);
        int sameEra = 0;
        // 1) javob davridan (ko'pi bilan SAME_ERA_MAX), 2) boshqa davrlardan — avval kuchlilar, keyin C
        for (List<Hero> group : List.of(strong, weak)) {
            for (Hero h : group) {
                if (sameEra >= SAME_ERA_MAX || picked.size() >= need) {
                    break;
                }
                if (sameEra(h, answer)) {
                    picked.add(h);
                    sameEra++;
                }
            }
        }
        for (List<Hero> group : List.of(strong, weak)) {
            for (Hero h : group) {
                if (picked.size() >= need) {
                    break;
                }
                if (!sameEra(h, answer)) {
                    picked.add(h);
                }
            }
        }
        return picked;
    }

    private static boolean sameEra(Hero h, Hero answer) {
        return h.getEraId() != null && h.getEraId().equals(answer.getEraId());
    }

    private static String nameKey(Hero h) {
        return h.getNameUz().trim().toLowerCase(Locale.ROOT);
    }

    // ============================ API ============================

    /** Bugungi holat. Profil yaratilmaydi; hisobga bog'langan begona profil — 403. */
    @Transactional(readOnly = true)
    public DayState today(String clientId, String principalClientId) {
        Optional<LearnerProfile> profile = requireOwnerIfLinked(clientId, principalClientId);
        LocalDate day = LocalDate.now(clock);
        Puzzle puzzle = puzzleFor(day);
        return stateOf(puzzle, profile, clientId);
    }

    /** Medalyon tanlash. Tugatuvchi tanlov natijani yozadi (kuniga bir marta). */
    @Transactional
    public DayState guess(String clientId, String principalClientId, String date, String slug) {
        Optional<LearnerProfile> profile = requireOwnerIfLinked(clientId, principalClientId);
        LocalDate day = LocalDate.now(clock);
        if (date == null || !date.equals(day.toString())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Jumboq yangilandi");
        }
        Puzzle puzzle = puzzleFor(day);
        if (puzzle.options().stream().noneMatch(h -> h.getSlug().equals(slug))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bunday variant yo'q");
        }
        // Bugun allaqachon tugatilgan — o'zgarishsiz (ikkinchi qator ham, XP ham yo'q)
        if (finishedResult(puzzle, profile).isPresent()) {
            return stateOf(puzzle, profile, clientId);
        }

        progress.values().removeIf(p -> !day.equals(p.day()));
        String answerSlug = puzzle.answer().getSlug();
        boolean[] solved = {false};
        Progress now = progress.compute(clientId, (key, old) -> {
            List<String> wrong = old == null || !day.equals(old.day()) ? List.of() : old.wrong();
            if (wrong.contains(slug)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bu variant tanlangan");
            }
            if (wrong.size() >= MAX_ATTEMPTS) {
                // Yozuv hali yo'q (masalan, avvalgi yozishda xato) — urinishlar tugagan
                return new Progress(day, wrong);
            }
            if (slug.equals(answerSlug)) {
                solved[0] = true;
                return new Progress(day, wrong);
            }
            List<String> next = new ArrayList<>(wrong);
            next.add(slug);
            return new Progress(day, List.copyOf(next));
        });

        List<String> wrong = now.wrong();
        boolean finished = solved[0] || wrong.size() >= MAX_ATTEMPTS;
        if (!finished) {
            return playing(puzzle, wrong);
        }
        int attempts = solved[0] ? wrong.size() + 1 : MAX_ATTEMPTS;
        int score = scoreOf(solved[0], attempts);
        String scope = SCOPE_PREFIX + answerSlug;
        // Ikki parallel yakuniy tanlov: finishedResult tekshiruvi qulfsiz — yozuvni faqat birinchisi
        // qiladi (qulf ostida), ikkinchisi yozilgan holatni qaytaradi (ikkinchi qator ham, XP ham yo'q)
        QuizService.GameResultXp xp = quizService.recordDailyOnce(clientId, scope, score, MAX_ATTEMPTS,
                xpFor(solved[0], attempts));
        if (xp == null) {
            return stateOf(puzzle, profileService.find(clientId), clientId);
        }
        statsCache = null;
        Stats stats = statsFor(day, scope);
        return new DayState(day.toString(), MAX_ATTEMPTS, optionsOf(puzzle), hintsOf(puzzle, MAX_ATTEMPTS),
                wrong, solved[0] ? KimBu.SOLVED : KimBu.FAILED, attempts, answerSlug, stats,
                xp.xpEarned(), xp.totalXp(), xp.newlyUnlocked() == null ? List.of() : xp.newlyUnlocked());
    }

    /** «Bugun N% topdi» — {@link #STATS_TTL_MS} davomida keshlanadi. */
    Stats statsFor(LocalDate day, String scope) {
        StatsCache c = statsCache;
        long now = clock.millis();
        if (c != null && c.day().equals(day) && c.scope().equals(scope) && now - c.at() < STATS_TTL_MS) {
            return c.stats();
        }
        OffsetDateTime since = startOf(day);
        long finished = resultRepository.countByScopeAndCreatedAtAfter(scope, since);
        long solved = resultRepository.countByScopeAndScoreGreaterThanAndCreatedAtAfter(scope, 0, since);
        Stats stats = new Stats(finished, solved, solvedPct(finished, solved));
        statsCache = new StatsCache(day, scope, now, stats);
        return stats;
    }

    static Integer solvedPct(long finished, long solved) {
        return finished < MIN_STATS ? null : (int) Math.round(100.0 * solved / finished);
    }

    // ============================ Yordamchilar ============================

    private DayState stateOf(Puzzle puzzle, Optional<LearnerProfile> profile, String clientId) {
        List<String> wrong = wrongOf(clientId, puzzle.day());
        Optional<QuizResult> done = finishedResult(puzzle, profile);
        if (done.isEmpty()) {
            return playing(puzzle, wrong);
        }
        int score = done.get().getScore();
        String scope = SCOPE_PREFIX + puzzle.answer().getSlug();
        return new DayState(puzzle.day().toString(), MAX_ATTEMPTS, optionsOf(puzzle), hintsOf(puzzle, MAX_ATTEMPTS),
                wrong, score > 0 ? KimBu.SOLVED : KimBu.FAILED, attemptsOf(score), puzzle.answer().getSlug(),
                statsFor(puzzle.day(), scope), null, null, List.of());
    }

    private DayState playing(Puzzle puzzle, List<String> wrong) {
        int open = Math.min(wrong.size() + 1, MAX_ATTEMPTS);
        return new DayState(puzzle.day().toString(), MAX_ATTEMPTS, optionsOf(puzzle), hintsOf(puzzle, open),
                wrong, KimBu.PLAYING, wrong.size(), null, null, null, null, List.of());
    }

    /** Bugungi yozuv (bir nechta bo'lsa — eng yaxshisi). */
    private Optional<QuizResult> finishedResult(Puzzle puzzle, Optional<LearnerProfile> profile) {
        if (profile.isEmpty() || profile.get().getId() == null) {
            return Optional.empty();
        }
        return resultRepository.findByProfileIdAndScopeAndCreatedAtAfter(profile.get().getId(),
                        SCOPE_PREFIX + puzzle.answer().getSlug(), startOf(puzzle.day()))
                .stream()
                .max(Comparator.comparingInt(QuizResult::getScore));
    }

    private List<String> wrongOf(String clientId, LocalDate day) {
        Progress p = progress.get(clientId);
        return p == null || !day.equals(p.day()) ? List.of() : p.wrong();
    }

    private static List<Option> optionsOf(Puzzle puzzle) {
        return puzzle.options().stream()
                .map(h -> new Option(h.getSlug(), h.getNameUz(), h.getNameRu(), h.getPortraitEmoji(), h.getAccent()))
                .toList();
    }

    /** Portret uchun tasodifiy ishora: «/kim-bu/portret/{ref}» — fayl nomi mijozga chiqmaydi. */
    String portraitRef(String portraitUrl) {
        if (portraitUrl == null) {
            return null;
        }
        String ref = refByPortrait.computeIfAbsent(portraitUrl, u -> {
            byte[] b = new byte[12];
            secureRandom.nextBytes(b);
            String r = java.util.HexFormat.of().formatHex(b);
            portraitByRef.put(r, u);
            return r;
        });
        return "/kim-bu/portret/" + ref;
    }

    /** Frontend marshruti uchun: ishora → haqiqiy portret yo'li. */
    public Optional<String> resolvePortrait(String ref) {
        return Optional.ofNullable(portraitByRef.get(ref));
    }

    private Hints hintsOf(Puzzle puzzle, int open) {
        Hero a = puzzle.answer();
        Era era = puzzle.era();
        return new Hints(open,
                era == null ? null : era.getCode(),
                era == null ? null : era.getNameUz(),
                era == null ? null : era.getNameRu(),
                open >= 2 && a.getBirthYear() != null ? centuryOf(a.getBirthYear()) : null,
                open >= 3 ? a.getTitleUz() : null,
                open >= 3 ? a.getTitleRu() : null,
                open >= 4 ? portraitRef(a.getPortraitUrl()) : null);
    }

    private Optional<LearnerProfile> requireOwnerIfLinked(String clientId, String principalClientId) {
        Optional<LearnerProfile> found = profileService.find(clientId);
        if (found.isPresent() && found.get().getUserId() != null && !clientId.equals(principalClientId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bu profil sizniki emas");
        }
        return found;
    }

    private static OffsetDateTime startOf(LocalDate day) {
        return day.atStartOfDay(TASHKENT).toOffsetDateTime();
    }
}
