package uz.tiriktarix.profile;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import uz.tiriktarix.assignment.AssignmentService;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.auth.User;
import uz.tiriktarix.chat.Conversation;
import uz.tiriktarix.chat.ConversationRepository;
import uz.tiriktarix.classroom.ClassroomService;
import uz.tiriktarix.era.Era;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.film.Film;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmRules;
import uz.tiriktarix.film.FilmWatch;
import uz.tiriktarix.film.FilmWatchRepository;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;

/**
 * «Keyingi qadam» (B07): o'quvchiga katalog emas, 3–5 ta aniq tavsiya.
 *
 * <p>Qoidalar oddiy (ML yo'q) va har safar quiz_results, conversations va
 * film_watches dan qayta hisoblanadi — hech narsa saqlanmaydi:
 * <ol>
 *   <li>ASSIGNMENT (1) — o'qituvchining eng yaqin bajarilmagan topshirig'i;</li>
 *   <li>WEAK_TOPIC (2) — oxirgi 10 natija ichida eng past o'rtacha mavzu;</li>
 *   <li>MASTER (3) — eng yaxshi natijasi 70–89 % bo'lgan mavzu («ustagacha yetkaz»);</li>
 *   <li>NEXT_ERA (4) — tartib bo'yicha hali sinovi yo'q birinchi davr;</li>
 *   <li>HERO_TALK (5) — joriy davr ajdodi, suhbat hali bo'lmagan;</li>
 *   <li>FILM (6) — joriy davrning ko'rilmagan filmi.</li>
 * </ol>
 * Topishmoq («riddle») hech bir qoidada qatnashmaydi.
 */
@Service
public class NextStepsService {

    /** Bitta tavsiya kartochkasi. {@code priority} kichik bo'lsa — muhimroq. */
    public record NextStep(String kind, String titleUz, String titleRu, String hintUz, String hintRu,
                           String href, int xpHint, int priority, String titleEn, String hintEn) {
        /** Inglizcha matnsiz (eski) shakl: frontend o'zbekcha asliga tushadi. */
        public NextStep(String kind, String titleUz, String titleRu, String hintUz, String hintRu,
                        String href, int xpHint, int priority) {
            this(kind, titleUz, titleRu, hintUz, hintRu, href, xpHint, priority, null, null);
        }
    }

    static final String ASSIGNMENT = "ASSIGNMENT";
    static final String WEAK_TOPIC = "WEAK_TOPIC";
    static final String MASTER = "MASTER";
    static final String NEXT_ERA = "NEXT_ERA";
    static final String HERO_TALK = "HERO_TALK";
    static final String FILM = "FILM";

    static final int MAX_STEPS = 5;
    static final int MIN_STEPS = 3;
    /** «Zaif mavzu» uchun oxirgi natijalar soni. */
    static final int RECENT_RESULTS = 10;
    /** Zaif mavzu: ≥2 urinishda o'rtacha shu foizdan past; bitta urinishda — {@value #WEAK_SINGLE_PCT} dan past. */
    static final int WEAK_AVG_PCT = 70;
    static final int WEAK_SINGLE_PCT = 50;
    /** «Ustagacha» oralig'i (eng yaxshi natija, foiz, ikki chegara ham kiradi). */
    static final int MASTER_FROM_PCT = 70;
    static final int MASTER_TO_PCT = 89;
    /** XP ishorasi: yangi davr sinovi (O'RTA daraja, 80 %+) va qayta urinishlar uchun taxminiy yuqori chegara. */
    static final int ERA_XP_HINT = 25;
    static final int HERO_XP_HINT = 15;
    static final String COUNTRY = "UZ";

    private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");
    private static final DateTimeFormatter DUE = DateTimeFormatter.ofPattern("dd.MM");

    /** Mavzu yorlig'i: nom ikki tilda, havola va XP ishorasi. */
    private record Label(String uz, String ru, String en, String href, int xp) {
    }

    /** Mavzu bo'yicha jamlama (oxirgi natijalar ichida). */
    private record Agg(int score, int total, int attempts) {
        int pct() {
            return percent(score, total);
        }
    }

    private final QuizResultRepository quizResults;
    private final ConversationRepository conversations;
    private final HeroRepository heroes;
    private final EraRepository eras;
    private final FilmRepository films;
    private final FilmWatchRepository filmWatches;
    private final AssignmentService assignments;

    public NextStepsService(QuizResultRepository quizResults, ConversationRepository conversations,
                            HeroRepository heroes, EraRepository eras, FilmRepository films,
                            FilmWatchRepository filmWatches, AssignmentService assignments) {
        this.quizResults = quizResults;
        this.conversations = conversations;
        this.heroes = heroes;
        this.eras = eras;
        this.films = films;
        this.filmWatches = filmWatches;
        this.assignments = assignments;
    }

    /** Profil uchun 3–5 tavsiya, muhimlik bo'yicha tartiblangan, havolalari takrorlanmaydi. */
    public List<NextStep> forProfile(LearnerProfile p) {
        List<QuizResult> results = quizResults.findByProfileIdOrderByCreatedAtDesc(p.getId());
        List<Era> eraList = eras.findByCountryOrderByOrdinalAsc(COUNTRY);
        List<Hero> heroList = heroes.findByCountryOrderByFame(COUNTRY);
        Map<String, Era> eraByCode = eraList.stream()
                .collect(Collectors.toMap(Era::getCode, Function.identity(), (a, b) -> a, LinkedHashMap::new));
        Map<String, Hero> heroBySlug = heroList.stream()
                .collect(Collectors.toMap(Hero::getSlug, Function.identity(), (a, b) -> a, LinkedHashMap::new));

        Set<Long> talkedHeroIds = new HashSet<>();
        for (Conversation c : conversations.findByClientId(p.getClientId())) {
            if (c.getHeroId() != null) {
                talkedHeroIds.add(c.getHeroId());
            }
        }
        Set<Long> watchedFilmIds = new HashSet<>();
        for (FilmWatch w : filmWatches.findByProfileId(p.getId())) {
            if (w.getCompletedAt() != null) {
                watchedFilmIds.add(w.getFilmId());
            }
        }

        List<NextStep> steps = new ArrayList<>();
        Set<String> hrefs = new HashSet<>();

        // 1. O'qituvchi topshirig'i
        teacherAssignment(p).ifPresent(s -> add(steps, hrefs, s));

        // 2. Zaif mavzu (oxirgi 10 natija) va 3. «ustagacha»
        Map<String, Agg> recent = aggregate(results.subList(0, Math.min(RECENT_RESULTS, results.size())));
        Map<String, Label> labels = new LinkedHashMap<>();
        Function<String, Label> labelOf = scope ->
                labels.computeIfAbsent(scope, s -> labelFor(s, eraByCode, heroBySlug).orElse(null));
        String weakScope = weakTopic(recent, labelOf);
        if (weakScope != null) {
            Label l = labelOf.apply(weakScope);
            int pct = recent.get(weakScope).pct();
            add(steps, hrefs, new NextStep(WEAK_TOPIC, l.uz(), l.ru(),
                    "O'rtacha " + pct + " % — takrorlab, 80 % ga chiqar",
                    "В среднем " + pct + " % — повтори и дойди до 80 %", l.href(), l.xp(), 2,
                    l.en(), "Average " + pct + " % — review and reach 80 %"));
        }
        masterTopic(results, weakScope, labelOf).ifPresent(m ->
                add(steps, hrefs, new NextStep(MASTER, m.label().uz(), m.label().ru(),
                        "Eng yaxshi natija " + m.pct() + " % — 90 % ga yetkaz",
                        "Лучший результат " + m.pct() + " % — дойди до 90 %",
                        m.label().href(), m.label().xp(), 3,
                        m.label().en(), "Best result " + m.pct() + " % — reach 90 %")));

        // 4. Keyingi davr
        Set<String> attemptedEras = new HashSet<>();
        String lastEraCode = null;
        for (QuizResult r : results) {
            String code = ProgressSummaryService.refOf(r.getScope(), "era:");
            if (code != null) {
                attemptedEras.add(code);
                if (lastEraCode == null) {
                    lastEraCode = code; // ro'yxat yangidan eskiga: birinchisi — oxirgi sinov
                }
            }
        }
        Era nextEra = eraList.stream().filter(e -> !attemptedEras.contains(e.getCode())).findFirst().orElse(null);
        if (nextEra != null) {
            add(steps, hrefs, new NextStep(NEXT_ERA, nextEra.getNameUz(),
                    firstNonBlank(nextEra.getNameRu(), nextEra.getNameUz()),
                    "Bu davr bo'yicha sinov hali yechilmagan",
                    "Испытание по этой эпохе ещё не пройдено",
                    "/davrlar/" + nextEra.getCode(), ERA_XP_HINT, 4,
                    firstNonBlank(nextEra.getNameEn(), nextEra.getNameUz()),
                    "You haven't taken this era's quiz yet"));
        }

        // 5–6. Joriy davr: oxirgi sinov davri, aks holda keyingi davr, aks holda birinchi
        Era current = lastEraCode != null && eraByCode.containsKey(lastEraCode) ? eraByCode.get(lastEraCode)
                : nextEra != null ? nextEra
                : eraList.isEmpty() ? null : eraList.get(0);
        if (current != null) {
            addEraActivities(steps, hrefs, current, heroList, talkedHeroIds, watchedFilmIds);
            // 3 tadan kam bo'lsa — keyingi davrlar bo'yicha 5→6 qoidalari bilan to'ldiramiz
            int from = eraList.indexOf(current) + 1;
            for (int i = from; i < eraList.size() && steps.size() < MIN_STEPS; i++) {
                addEraActivities(steps, hrefs, eraList.get(i), heroList, talkedHeroIds, watchedFilmIds);
            }
        }

        return steps.stream()
                .sorted(Comparator.comparingInt(NextStep::priority))
                .limit(MAX_STEPS)
                .toList();
    }

    /**
     * O'qituvchining eng yaqin bajarilmagan topshirig'i. Ro'yxatni {@link AssignmentService#mine}
     * beradi — bosh sahifadagi topshiriqlar kartasi ham shuni ishlatadi, shuning uchun bajarilish
     * hisobi ikki joyda farq qilmaydi. Sinfi yo'q bola uchun — bo'sh. Xato tavsiyalarni buzmasin.
     */
    Optional<NextStep> teacherAssignment(LearnerProfile p) {
        if (p.getClassroomId() == null) {
            return Optional.empty();
        }
        List<AssignmentService.MyAssignment> mine;
        try {
            mine = assignments.mine(new AuthPrincipal(null, p.getClientId(), User.ROLE_USER));
        } catch (RuntimeException e) {
            return Optional.empty();
        }
        OffsetDateTime now = OffsetDateTime.now();
        return mine.stream()
                .filter(a -> a.status() != AssignmentService.Status.DONE_THRESHOLD)
                .min(Comparator.comparing(AssignmentService.MyAssignment::dueAt,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .map(a -> {
                    boolean late = a.dueAt() != null && a.dueAt().isBefore(now);
                    String due = a.dueAt() == null ? "" : a.dueAt().atZoneSameInstant(TASHKENT).format(DUE);
                    String titleRu = firstNonBlank(a.titleRu(), a.titleUz());
                    return new NextStep(ASSIGNMENT, a.titleUz(), titleRu,
                            late ? "Muddati o'tgan (" + due + ") — hali ham topshirsa bo'ladi"
                                    : due.isEmpty() ? "O'qituvchi topshirig'i" : "Muddati: " + due,
                            late ? "Срок прошёл (" + due + ") — сдать ещё можно"
                                    : due.isEmpty() ? "Задание учителя" : "Срок: " + due,
                            a.href(), a.bonusXp(), 1,
                            a.titleUz(),
                            late ? "Overdue (" + due + ") — you can still hand it in"
                                    : due.isEmpty() ? "Teacher's assignment" : "Due: " + due);
                });
    }

    // ============================== Qoidalar ==============================

    /**
     * Zaif mavzu scope i: ≥2 urinishda o'rtacha {@value #WEAK_AVG_PCT} % dan past yoki bitta
     * urinishda {@value #WEAK_SINGLE_PCT} % dan past; bir nechta bo'lsa — eng pasti
     * (teng bo'lsa — yangiroq). Yorlig'i yo'q mavzu (noma'lum davr/ajdod) o'tkazib yuboriladi.
     */
    private static String weakTopic(Map<String, Agg> recent, Function<String, Label> labelOf) {
        String best = null;
        int bestPct = Integer.MAX_VALUE;
        for (Map.Entry<String, Agg> e : recent.entrySet()) {
            Agg a = e.getValue();
            if (a.total() <= 0) continue;
            int pct = a.pct();
            boolean weak = a.attempts() >= 2 ? pct < WEAK_AVG_PCT : pct < WEAK_SINGLE_PCT;
            if (weak && pct < bestPct && labelOf.apply(e.getKey()) != null) {
                best = e.getKey();
                bestPct = pct;
            }
        }
        return best;
    }

    private record Master(Label label, int pct) {
    }

    /** Eng yaxshi natijasi 70–89 % bo'lgan mavzu (zaif mavzu chiqarib tashlanadi); eng yuqori foizlisi. */
    private static Optional<Master> masterTopic(List<QuizResult> results, String weakScope,
                                                Function<String, Label> labelOf) {
        Map<String, Integer> bestPct = new LinkedHashMap<>();
        for (QuizResult r : results) {
            String scope = topicScope(r);
            if (scope == null || r.getTotal() <= 0) continue;
            bestPct.merge(scope, percent(r.getScore(), r.getTotal()), Math::max);
        }
        Master out = null;
        for (Map.Entry<String, Integer> e : bestPct.entrySet()) {
            int pct = e.getValue();
            if (pct < MASTER_FROM_PCT || pct > MASTER_TO_PCT || e.getKey().equals(weakScope)) continue;
            Label l = labelOf.apply(e.getKey());
            if (l != null && (out == null || pct > out.pct())) {
                out = new Master(l, pct);
            }
        }
        return Optional.ofNullable(out);
    }

    /** Davrdagi birinchi suhbatsiz ajdod (HERO_TALK) va birinchi ko'rilmagan film (FILM). */
    private void addEraActivities(List<NextStep> steps, Set<String> hrefs, Era era, List<Hero> heroList,
                                  Set<Long> talkedHeroIds, Set<Long> watchedFilmIds) {
        heroList.stream()
                .filter(h -> era.getId() != null && era.getId().equals(h.getEraId())
                        && !talkedHeroIds.contains(h.getId()))
                .findFirst()
                .ifPresent(h -> add(steps, hrefs, new NextStep(HERO_TALK,
                        h.getNameUz() + " bilan gaplash",
                        "Поговори с " + firstNonBlank(h.getNameRu(), h.getNameUz()),
                        "Shu davr ajdodi bilan suhbat", "Беседа с предком этой эпохи",
                        "/qahramonlar/" + h.getSlug(), 0, 5,
                        "Talk to " + firstNonBlank(h.getNameEn(), h.getNameUz()),
                        "Talk to an ancestor of this era")));
        if (era.getId() == null) return;
        films.findByEraIdOrderByOrdinalAscIdAsc(era.getId()).stream()
                .filter(f -> "PUBLISHED".equals(f.getStatus()) && !watchedFilmIds.contains(f.getId()))
                .findFirst()
                .ifPresent(f -> add(steps, hrefs, new NextStep(FILM,
                        f.getTitleUz(),
                        firstNonBlank(f.getTitleRu(), f.getTitleUz()),
                        "Shu davr filmi", "Фильм этой эпохи",
                        "/filmlar?film=" + f.getId(), FilmRules.WATCH_XP, 6,
                        firstNonBlank(f.getTitleEn(), f.getTitleUz()),
                        "A film of this era")));
    }

    // ============================== Yordamchilar ==============================

    private static void add(List<NextStep> steps, Set<String> hrefs, NextStep step) {
        if (step.href() != null && hrefs.add(step.href())) {
            steps.add(step);
        }
    }

    /** era:/hero:/film: mavzusining asosiy scope i; topishmoq va noma'lum scope — null. */
    private static String topicScope(QuizResult r) {
        String base = ClassroomService.baseScope(r.getScope());
        return base.startsWith("era:") || base.startsWith("hero:") || base.startsWith("film:") ? base : null;
    }

    /** Mavzu bo'yicha jamlama; tartib — yangidan eskiga (kirish tartibi saqlanadi). */
    private static Map<String, Agg> aggregate(List<QuizResult> results) {
        Map<String, Agg> out = new LinkedHashMap<>();
        for (QuizResult r : results) {
            String scope = topicScope(r);
            if (scope == null) continue;
            out.merge(scope, new Agg(r.getScore(), r.getTotal(), 1),
                    (a, b) -> new Agg(a.score() + b.score(), a.total() + b.total(), a.attempts() + 1));
        }
        return out;
    }

    private Optional<Label> labelFor(String scope, Map<String, Era> eraByCode, Map<String, Hero> heroBySlug) {
        if (scope.startsWith("era:")) {
            Era e = eraByCode.get(scope.substring(4));
            return Optional.ofNullable(e).map(x -> new Label(x.getNameUz(),
                    firstNonBlank(x.getNameRu(), x.getNameUz()), firstNonBlank(x.getNameEn(), x.getNameUz()),
                    "/testlar?davr=" + x.getCode(), ERA_XP_HINT));
        }
        if (scope.startsWith("hero:")) {
            Hero h = heroBySlug.get(scope.substring(5));
            return Optional.ofNullable(h).map(x -> new Label(x.getNameUz(),
                    firstNonBlank(x.getNameRu(), x.getNameUz()), firstNonBlank(x.getNameEn(), x.getNameUz()),
                    "/qahramonlar/" + x.getSlug(), HERO_XP_HINT));
        }
        if (scope.startsWith("film:")) {
            Long id = parseId(scope.substring(5));
            if (id == null) return Optional.empty();
            Optional<Film> film = films.findById(id);
            return film.map(f -> new Label(f.getTitleUz(), firstNonBlank(f.getTitleRu(), f.getTitleUz()),
                    firstNonBlank(f.getTitleEn(), f.getTitleUz()),
                    "/filmlar?film=" + f.getId(), FilmRules.QUIZ_XP_HIGH));
        }
        return Optional.empty();
    }

    private static Long parseId(String raw) {
        try {
            return Long.valueOf(raw);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static String firstNonBlank(String a, String b) {
        return a != null && !a.isBlank() ? a : b;
    }

    /** Butun foizga yaxlitlangan ulush; total=0 bo'lsa — 0. */
    static int percent(int score, int total) {
        return total <= 0 ? 0 : (int) Math.round(100.0 * score / total);
    }
}
