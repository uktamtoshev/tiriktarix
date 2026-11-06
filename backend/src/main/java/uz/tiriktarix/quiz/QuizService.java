package uz.tiriktarix.quiz;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.config.AppProperties;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.film.Film;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmRules;
import uz.tiriktarix.film.FilmWatchService;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.ProfileService;
import uz.tiriktarix.review.ReviewService;

/** M4. Kvestlar va testlar — bilimlarni tekshirish markazi. */
@Service
public class QuizService {

    /** Bitta submit dagi javoblarning yuqori chegarasi (haqiqiy sinovlar 10 tagacha). */
    public static final int MAX_ANSWERS = 50;

    /**
     * GET ...?size= uchun yuqori chegara. «Sinf jangi» 4x4 doska uchun 16 ta
     * savol so'raydi; boshqa mijoz butun bankni bir so'rovda tortib ketmasin.
     */
    public static final int MAX_QUIZ_SIZE = 40;

    private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");

    public record QuestionDto(Long id, String questionUz, List<String> options,
                              String questionRu, List<String> optionsRu) {

        /** Ochiq: xatolar daftari ({@code ReviewService}) ham shu xaritalashdan foydalanadi. */
        public static QuestionDto from(QuizQuestion q) {
            return new QuestionDto(q.getId(), q.getQuestionUz(), q.getOptions(),
                    q.getQuestionRu(), q.getOptionsRu());
        }
    }

    /**
     * Bitta javob. {@code hintUsed} ixtiyoriy (B22 maslahat uchun): eski mijoz
     * uni yubormaydi — Jackson null beradi, yozuvda false bo'ladi.
     */
    public record AnswerItem(Long questionId, int chosenIndex, Boolean hintUsed) {
    }

    /**
     * Qiyinlik darajasi va XP jadvali (chegara test hajmiga proporsional):
     * 80% dan to'g'ri — OSON 15 / O'RTA 25 / QIYIN 35 XP;
     * 50% dan — OSON 5 / O'RTA 15 / QIYIN 20 XP; aks holda 0.
     * 10 savolda bu eski 8-10 va 5-7 chegaralari bilan aynan mos keladi,
     * 20 savolda esa 16-20 va 10-15 bo'ladi.
     */
    public enum Difficulty {
        EASY(15, 5), MEDIUM(25, 15), HARD(35, 20);

        private final int xpHighBand;
        private final int xpMidBand;

        Difficulty(int xpHighBand, int xpMidBand) {
            this.xpHighBand = xpHighBand;
            this.xpMidBand = xpMidBand;
        }

        int xpFor(int score, int total) {
            if (total <= 0 || score <= 0) {
                return 0;
            }
            if (score >= (int) Math.ceil(total * 0.8 - 1e-9)) {
                return xpHighBand;
            }
            if (score >= (int) Math.ceil(total * 0.5 - 1e-9)) {
                return xpMidBand;
            }
            return 0;
        }
    }

    public record AnswerReview(Long questionId, int chosenIndex, int correctIndex,
                               boolean correct, String explanationUz,
                               String explanationRu) {
    }

    /**
     * Test natijasi. V339: {@code recordBeaten} — avvalgi eng yaxshi natijadan
     * o'tildi (XP bandning yarmi); {@code bestBeforePct} — shu natija (yo'q bo'lsa
     * null); {@code bestStreak} — eng uzun ketma-ket to'g'ri javoblar;
     * {@code streakBonusXp} — seriya uchun qo'shilgan XP (xpEarned ichida).
     */
    public record SubmitResult(int score, int total, int xpEarned, int totalXp,
                               int streakDays, boolean firstAttempt,
                               List<AnswerReview> reviews,
                               List<AvatarService.UnlockedItem> newlyUnlocked,
                               boolean recordBeaten, Integer bestBeforePct,
                               int bestStreak, int streakBonusXp) {
    }

    /** Bitta mavzu (davr/qahramon/film) bo'yicha eng yaxshi natija — barcha qiyinliklar birga. */
    public record BestScore(String baseScope, int bestScore, int total, int bestPct, int attempts) {
    }

    /**
     * XP qoidasi natijasi: {@code baseXp} — seriya bonusisiz.
     * Birinchi urinish — to'liq band; rekord yangilansa — bandning yarmi (yuqoriga
     * yaxlitlab); aks holda 0 (mashq).
     *
     * <p>«Farm» dan himoya: mavzu bo'yicha avval olingan XP (quiz_results.xp_earned
     * yig'indisi) hisobga olinadi — rekord XP si {@code band - earnedBefore} dan oshmaydi,
     * ya'ni mavzudan umrida jami bitta (eng yaxshi urinishning) bandidan ko'p olib bo'lmaydi.
     */
    record XpOutcome(int baseXp, boolean firstAttempt, boolean recordBeaten) {
    }

    /**
     * Sinov turi: scope satri qaysi pulga tegishliligini aniqlaydi.
     * Paket ichida ochiq — {@link #sourceOf(Scope)} sinovdan o'tkaziladi.
     */
    sealed interface Scope {
        record Riddle() implements Scope {
        }

        record HeroScope(Long heroId) implements Scope {
        }

        record EraScope(Long eraId) implements Scope {
        }

        record FilmScope(Film film) implements Scope {
        }
    }

    private final QuizQuestionRepository questionRepository;
    private final QuizResultRepository resultRepository;
    private final QuizAnswerRepository answerRepository;
    private final HeroRepository heroRepository;
    private final EraRepository eraRepository;
    private final FilmRepository filmRepository;
    private final FilmWatchService filmWatchService;
    private final ProfileService profileService;
    private final AvatarService avatarService;
    private final AppProperties properties;
    private final ReviewService reviewService;

    public QuizService(QuizQuestionRepository questionRepository,
                       QuizResultRepository resultRepository,
                       QuizAnswerRepository answerRepository,
                       HeroRepository heroRepository,
                       EraRepository eraRepository,
                       FilmRepository filmRepository,
                       FilmWatchService filmWatchService,
                       ProfileService profileService,
                       AvatarService avatarService,
                       AppProperties properties,
                       ReviewService reviewService) {
        this.questionRepository = questionRepository;
        this.resultRepository = resultRepository;
        this.answerRepository = answerRepository;
        this.heroRepository = heroRepository;
        this.eraRepository = eraRepository;
        this.filmRepository = filmRepository;
        this.filmWatchService = filmWatchService;
        this.profileService = profileService;
        this.avatarService = avatarService;
        this.properties = properties;
        this.reviewService = reviewService;
    }

    /**
     * So'ralgan savollar sonini chegaralaydi: bo'sh (null) — odatiy son,
     * aks holda 1..{@link #MAX_QUIZ_SIZE} oralig'iga keltiriladi.
     */
    static int clampSize(Integer size, int fallback) {
        if (size == null) {
            return fallback;
        }
        return Math.max(1, Math.min(size, MAX_QUIZ_SIZE));
    }

    /** M1 mikro-viktorina: qahramon puldan tasodifiy tanlab olingan savollar. */
    public List<QuestionDto> heroQuiz(String heroSlug) {
        return heroQuiz(heroSlug, properties.quiz().microQuizSize());
    }

    /** Qahramon bo'yicha savollar, {@code limit} tagacha (Sinf jangi — doska uchun). */
    public List<QuestionDto> heroQuiz(String heroSlug, int limit) {
        var hero = heroRepository.findBySlug(heroSlug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Qahramon topilmadi"));
        List<QuizQuestion> questions = new ArrayList<>(questionRepository.findByHeroId(hero.getId()));
        Collections.shuffle(questions);
        return questions.stream()
                .limit(limit)
                .map(QuestionDto::from)
                .toList();
    }

    /** M4. Davr testi: bankdan tasodifiy tanlab olingan savollar. */
    public List<QuestionDto> eraQuiz(String eraCode) {
        return eraQuiz(eraCode, properties.quiz().eraTestSize());
    }

    /** Davr bo'yicha savollar, {@code limit} tagacha (bank kichik bo'lsa — borichasi). */
    public List<QuestionDto> eraQuiz(String eraCode, int limit) {
        var era = eraRepository.findByCode(eraCode)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Davr topilmadi"));
        List<QuizQuestion> questions = new ArrayList<>(questionRepository.findByEraId(era.getId()));
        Collections.shuffle(questions);
        return questions.stream()
                .limit(limit)
                .map(QuestionDto::from)
                .toList();
    }

    /**
     * Film testi: qahramon va/yoki davr pulidan tasodifiy savollar.
     * Film uchun alohida savol yozilmaydi — ishonchlilik konturi bitta (M1).
     */
    public List<QuestionDto> filmQuiz(Long filmId) {
        return filmQuiz(filmId, properties.quiz().filmQuizSize());
    }

    /** Film bo'yicha savollar, {@code limit} tagacha. */
    public List<QuestionDto> filmQuiz(Long filmId, int limit) {
        Film film = filmRepository.findById(filmId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Film topilmadi"));
        List<QuizQuestion> pool = filmPool(film);
        if (pool.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bu film uchun savollar hali yo'q");
        }
        Collections.shuffle(pool);
        return pool.stream()
                .limit(limit)
                .map(QuestionDto::from)
                .toList();
    }

    private List<QuizQuestion> filmPool(Film film) {
        List<QuizQuestion> pool = new ArrayList<>();
        if (film.getHeroId() != null) {
            pool.addAll(questionRepository.findByHeroId(film.getHeroId()));
        }
        if (film.getEraId() != null) {
            pool.addAll(questionRepository.findByEraId(film.getEraId()));
        }
        return pool;
    }

    /**
     * Bellashuv uchun savollar pulini beradi — mavzu bo'yicha BARCHA savollar,
     * aralashtirilgan holda.
     *
     * NEGA CHEGARA YO'Q. Mikro-viktorinada savollar soni oldindan ma'lum
     * (`micro-quiz-size`), bellashuvda esa yo'q: bir daqiqada bola nechta
     * savolga ulgursa, shuncha kerak bo'ladi. Chaqqon o'yinchi pulni tugatib
     * qo'ymasligi uchun `DuelService` ro'yxat oxiriga yetganda uni qaytadan
     * boshidan aylantiradi.
     */
    public List<QuestionDto> duelPool(String scope) {
        List<QuizQuestion> pool = new ArrayList<>(poolOf(resolveScope(scope)));
        if (pool.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bu mavzu bo'yicha savollar hali yo'q");
        }
        Collections.shuffle(pool);
        return pool.stream().map(QuestionDto::from).toList();
    }

    /** Scope → savollar puli. `belongs()` bilan bir xil mantiq, faqat teskari tomondan. */
    private List<QuizQuestion> poolOf(Scope target) {
        if (target instanceof Scope.HeroScope hero) {
            return questionRepository.findByHeroId(hero.heroId());
        }
        if (target instanceof Scope.EraScope era) {
            return questionRepository.findByEraId(era.eraId());
        }
        if (target instanceof Scope.FilmScope film) {
            return filmPool(film.film());
        }
        // Scope.Riddle — butun bank
        return questionRepository.findAllByOrderByIdAsc();
    }

    /** Kunlik topishmoq — sana bo'yicha deterministik tanlanadi. */
    public QuestionDto riddleOfDay() {
        List<QuizQuestion> all = questionRepository.findAllByOrderByIdAsc();
        if (all.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Savollar yo'q");
        }
        long id = riddleIdForDay(LocalDate.now(TASHKENT).toEpochDay(),
                all.stream().map(QuizQuestion::getId).toList());
        QuizQuestion chosen = all.stream().filter(q -> q.getId().equals(id)).findFirst().orElseThrow();
        return QuestionDto.from(chosen);
    }

    /**
     * Kun → savol. Ilgari savol id tartibida olinardi (kun raqami mod bank
     * hajmi): bankda savollar qahramon bo'yicha guruhlab yozilgani uchun bola
     * uch hafta ketma-ket bitta qahramon haqidagi topishmoqlarni olardi.
     *
     * Endi bank id ning HASHI bo'yicha tartiblanadi — bu barqaror aralashtirish:
     * qo'shni kunlar bir-biriga aloqasi yo'q savollarni beradi, lekin har bir
     * savol sikl davomida (bank hajmi kun) aynan bir marta chiqadi, bir kunda
     * hamma bolaga bir xil savol tushadi va server qayta ishga tushsa ham
     * «bugungi» savol o'zgarmaydi. Bank kengayganda tartib siljiydi — bu ilgari
     * ham shunday edi (mod o'zgarardi) va kun ichida sodir bo'lmaydi.
     */
    static long riddleIdForDay(long epochDay, List<Long> ids) {
        List<Long> order = new ArrayList<>(ids);
        order.sort(Comparator.comparingLong(QuizService::mix).thenComparingLong(Long::longValue));
        return order.get((int) Math.floorMod(epochDay, (long) order.size()));
    }

    /**
     * SplitMix64 yakunlovchisi — id ni bir tekis tarqalgan songa aylantiradi (JVM ga bog'liq emas).
     * Ochiq: «Bugun» bloki ({@code DailyQuestService}) ham kunlik to'plamni shu bilan tanlaydi.
     */
    public static long mix(long x) {
        x = (x ^ (x >>> 30)) * 0xBF58476D1CE4E5B9L;
        x = (x ^ (x >>> 27)) * 0x94D049BB133111EBL;
        return x ^ (x >>> 31);
    }

    /**
     * Bitta savolni darhol tekshirish — «savolma-savol» rejimi (film testi).
     * XP bermaydi va natija yozmaydi: yakuniy hisob baribir submit orqali o'tadi.
     */
    public AnswerReview check(Long questionId, int chosenIndex) {
        QuizQuestion question = questionRepository.findById(questionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Savol topilmadi: " + questionId));
        boolean correct = question.getCorrectIndex() == chosenIndex;
        return new AnswerReview(question.getId(), chosenIndex, question.getCorrectIndex(),
                correct, question.getExplanationUz(), question.getExplanationRu());
    }

    @Transactional
    public SubmitResult submit(String clientId, String scope, Difficulty difficulty,
                               List<AnswerItem> answers) {
        if (answers == null || answers.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Javoblar bo'sh");
        }
        // Bitta so'rovda har bir javob bitta DB qatori: yuqori chegara va takrorlarsiz
        // (aks holda 100 000 ta bir xil javob ball/XP ni shishiradi va jadvalni to'ldiradi).
        if (answers.size() > MAX_ANSWERS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Bir sinovda " + MAX_ANSWERS + " tadan ko'p javob bo'lmaydi");
        }
        Set<Long> seenQuestions = new HashSet<>();
        for (AnswerItem answer : answers) {
            if (answer == null || answer.questionId() == null || !seenQuestions.add(answer.questionId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Savol takrorlangan yoki bo'sh");
            }
        }
        Scope target = resolveScope(scope);
        // Kunlik topishmoq — bitta savol; undan ko'p javob bank bo'ylab XP yig'ish yo'li bo'lardi
        if (target instanceof Scope.Riddle && answers.size() > 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Topishmoqda bitta savol bor");
        }
        List<AnswerReview> reviews = new ArrayList<>();
        // reviews bilan parallel: shu javobda maslahat ishlatilganmi (B22 uchun)
        List<Boolean> hints = new ArrayList<>();
        int score = 0;
        for (AnswerItem answer : answers) {
            QuizQuestion question = questionRepository.findById(answer.questionId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Savol topilmadi: " + answer.questionId()));
            // Savol e'lon qilingan sinovga tegishli bo'lishi shart — aks holda
            // «begona» savollar bilan XP yig'ib bo'lardi.
            if (!belongs(question, target)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Savol bu sinovga tegishli emas: " + question.getId());
            }
            boolean correct = question.getCorrectIndex() == answer.chosenIndex();
            if (correct) {
                score++;
            }
            reviews.add(new AnswerReview(question.getId(), answer.chosenIndex(),
                    question.getCorrectIndex(), correct, question.getExplanationUz(),
                    question.getExplanationRu()));
            hints.add(Boolean.TRUE.equals(answer.hintUsed()));
        }

        LearnerProfile before = profileService.getOrCreate(clientId);
        // XP: birinchi urinish — to'liq band; avvalgi eng yaxshidan o'tilsa — bandning
        // yarmi; aks holda mashq (natija yoziladi, XP yo'q). Topishmoq — kuniga bir marta.
        List<QuizResult> previous = previousResults(before.getId(), scope, target);
        Integer bestBefore = bestPreviousPct(previous, target, before.getId());
        int earnedBefore = previous.stream().mapToInt(QuizResult::getXpEarned).sum();
        int pct = percent(score, answers.size());
        int bestStreak = bestStreak(reviews);
        int band;
        boolean bonusAllowed = !(target instanceof Scope.Riddle);
        if (target instanceof Scope.FilmScope f) {
            // Film testi XP olish uchun film avval to'liq (halol) ko'rilgan bo'lishi kerak
            boolean watched = filmWatchService.hasCompletedWatch(before.getId(), f.film().getId());
            band = FilmRules.quizXpFor(true, watched, score, answers.size());
            bonusAllowed = watched;
        } else {
            band = xpFor(target, difficulty, score, answers.size());
        }
        XpOutcome outcome = xpOutcome(bestBefore, pct, band, earnedBefore);
        boolean firstAttempt = outcome.firstAttempt();
        boolean recordBeaten = outcome.recordBeaten();
        // Seriya bonusi faqat XP beriladigan urinishda (birinchi yoki rekord): aks holda
        // bir xil to'g'ri javoblarni qayta yuborib cheksiz XP yig'ish mumkin bo'lardi.
        int streakBonus = bonusAllowed && outcome.baseXp() > 0 ? streakBonus(bestStreak) : 0;
        int xpEarned = outcome.baseXp() + streakBonus;

        // Jihoz ochilishini aniqlash uchun sinovdan oldingi to'liq holatni eslab qolamiz:
        // XP va seriyadan tashqari kvest ko'rsatkichlari ham (xatosiz testlar, ballar).
        var statsBefore = avatarService.statsOf(before);
        LearnerProfile profile = profileService.recordActivity(clientId, xpEarned);
        // Yangi natija kvest ko'rsatkichlariga darhol qo'shilishi uchun flush qilamiz
        String stored = storedScope(scope, target, difficulty);
        QuizResult result = resultRepository.saveAndFlush(
                new QuizResult(profile.getId(), stored, score, answers.size(), xpEarned,
                        bestStreak, recordBeaten));
        // Savollar bo'yicha javoblar (V335) — xatolar daftari uchun TO'LIQ tarix,
        // shuning uchun qayta urinishlar ham yoziladi.
        String source = sourceOf(target);
        List<QuizAnswer> perQuestion = new ArrayList<>(reviews.size());
        for (int i = 0; i < reviews.size(); i++) {
            AnswerReview review = reviews.get(i);
            perQuestion.add(new QuizAnswer(result.getId(), profile.getId(), review.questionId(),
                    stored, source, review.chosenIndex(), review.correct(), hints.get(i)));
        }
        answerRepository.saveAll(perQuestion);
        // Noto'g'ri javoblar xatolar daftariga tushadi (V338); to'g'rilari daftarga tegmaydi
        reviewService.recordFromQuiz(profile.getId(), reviews);
        if (xpEarned > 0 && target instanceof Scope.FilmScope f) {
            filmWatchService.markQuizXpAwarded(profile.getId(), f.film().getId());
        }
        var unlocked = avatarService.newlyUnlocked(statsBefore, avatarService.statsOf(profile));
        return new SubmitResult(score, answers.size(), xpEarned, profile.getXp(),
                profile.getStreakDays(), firstAttempt, reviews, unlocked,
                recordBeaten, bestBefore, bestStreak, streakBonus);
    }

    // ============================ «Ikkinchi imkoniyat» (V339) ============================

    /** Ball foizi (butun songa tushirib): 14/20 → 70. */
    static int percent(int score, int total) {
        return total <= 0 ? 0 : score * 100 / total;
    }

    /**
     * XP qoidasi: {@code bestBefore} null — birinchi urinish (to'liq band);
     * foiz avvalgi eng yaxshidan yuqori — rekord (yarim band, yuqoriga yaxlitlab);
     * aks holda 0.
     */
    static XpOutcome xpOutcome(Integer bestBefore, int pct, int band) {
        return xpOutcome(bestBefore, pct, band, 0);
    }

    /** Rekord XP si mavzu bo'yicha avval olingan {@code earnedBefore} ni hisobga oladi (band - earnedBefore dan oshmaydi). */
    static XpOutcome xpOutcome(Integer bestBefore, int pct, int band, int earnedBefore) {
        if (bestBefore == null) {
            return new XpOutcome(band, true, false);
        }
        if (pct > bestBefore) {
            int half = (int) Math.ceil(band / 2.0);
            return new XpOutcome(Math.min(half, Math.max(0, band - earnedBefore)), false, true);
        }
        return new XpOutcome(0, false, false);
    }

    /** Eng uzun ketma-ket to'g'ri javoblar qatori (javoblar tartibida). */
    static int bestStreak(List<AnswerReview> reviews) {
        int best = 0;
        int run = 0;
        for (AnswerReview review : reviews) {
            run = review.correct() ? run + 1 : 0;
            best = Math.max(best, run);
        }
        return best;
    }

    /** Har 5 ta ketma-ket to'g'ri javob uchun +1 XP, bir testda ko'pi bilan +5. */
    static int streakBonus(int bestStreak) {
        return Math.max(0, Math.min(5, bestStreak / 5));
    }

    /**
     * Mavzu bo'yicha eng yaxshi avvalgi natija foizi; urinish bo'lmasa — null.
     * Topishmoq: bugun yechilmagan bo'lsa null (birinchi), yechilgan bo'lsa 100
     * («allaqachon bo'lgan» — rekord bo'la olmaydi).
     */
    private Integer bestPreviousPct(List<QuizResult> previous, Scope target, Long profileId) {
        if (target instanceof Scope.Riddle) {
            boolean solvedToday = resultRepository.existsByProfileIdAndScopeAndCreatedAtAfter(profileId,
                    "riddle", LocalDate.now(TASHKENT).atStartOfDay(TASHKENT).toOffsetDateTime());
            return solvedToday ? 100 : null;
        }
        return previous.stream()
                .filter(r -> r.getTotal() > 0)
                .mapToInt(r -> percent(r.getScore(), r.getTotal()))
                .max()
                .stream().boxed().findFirst().orElse(null);
    }

    /** Shu mavzu bo'yicha avvalgi natijalar; topishmoq uchun bo'sh (u alohida tekshiriladi). */
    private List<QuizResult> previousResults(Long profileId, String scope, Scope target) {
        if (target instanceof Scope.Riddle) {
            return List.of();
        }
        // Film natijasi aynan «film:{id}», era:/hero: — qiyinlik qo'shimchasi bilan (barchasi birga)
        return target instanceof Scope.FilmScope
                ? resultRepository.findByProfileIdAndScope(profileId, scope)
                : resultRepository.findByProfileIdAndScopeStartingWith(profileId, scope + ":");
    }

    /** «era:x:hard» → «era:x», «hero:y:easy» → «hero:y»; film:{id} va boshqalar o'zgarmaydi. */
    static String baseScope(String stored) {
        if (stored == null) {
            return "";
        }
        if (stored.startsWith("era:") || stored.startsWith("hero:")) {
            String[] parts = stored.split(":");
            return parts.length >= 2 ? parts[0] + ":" + parts[1] : stored;
        }
        return stored;
    }

    /**
     * Bolaning har bir mavzu bo'yicha eng yaxshi natijasi (barcha qiyinliklar va
     * urinishlar bo'yicha). Topishmoq kirmaydi. Profil bo'lmasa bo'sh ro'yxat.
     * Hisobga bog'langan profilni faqat egasi ko'radi (reytingda clientId ochiq).
     */
    @Transactional(readOnly = true)
    public List<BestScore> bestScores(String clientId, String principalClientId) {
        var found = profileService.find(clientId);
        if (found.isEmpty()) {
            return List.of();
        }
        if (found.get().getUserId() != null && !clientId.equals(principalClientId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bu profil sizniki emas");
        }
        return bestScoresOf(resultRepository.findByProfileIdOrderByCreatedAtDesc(found.get().getId()));
    }

    /** Sof guruhlash: natijalar → mavzu bo'yicha eng yaxshi (foiz, teng bo'lsa — ko'proq ball). */
    static List<BestScore> bestScoresOf(List<QuizResult> results) {
        java.util.Map<String, BestScore> byScope = new java.util.LinkedHashMap<>();
        for (QuizResult r : results) {
            if (r.getTotal() <= 0 || "riddle".equals(r.getScope())) {
                continue;
            }
            String base = baseScope(r.getScope());
            int pct = percent(r.getScore(), r.getTotal());
            BestScore old = byScope.get(base);
            if (old == null) {
                byScope.put(base, new BestScore(base, r.getScore(), r.getTotal(), pct, 1));
            } else {
                boolean better = pct > old.bestPct()
                        || (pct == old.bestPct() && r.getScore() > old.bestScore());
                byScope.put(base, better
                        ? new BestScore(base, r.getScore(), r.getTotal(), pct, old.attempts() + 1)
                        : new BestScore(base, old.bestScore(), old.total(), old.bestPct(), old.attempts() + 1));
            }
        }
        return List.copyOf(byScope.values());
    }

    private Scope resolveScope(String scope) {
        if ("riddle".equals(scope)) {
            return new Scope.Riddle();
        }
        if (scope.startsWith("hero:")) {
            var hero = heroRepository.findBySlug(scope.substring("hero:".length()))
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Qahramon topilmadi"));
            return new Scope.HeroScope(hero.getId());
        }
        if (scope.startsWith("era:")) {
            var era = eraRepository.findByCode(scope.substring("era:".length()))
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Davr topilmadi"));
            return new Scope.EraScope(era.getId());
        }
        if (scope.startsWith("film:")) {
            Long filmId;
            try {
                filmId = Long.valueOf(scope.substring("film:".length()));
            } catch (NumberFormatException e) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Noto'g'ri film raqami");
            }
            Film film = filmRepository.findById(filmId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Film topilmadi"));
            return new Scope.FilmScope(film);
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Noma'lum sinov turi: " + scope);
    }

    private boolean belongs(QuizQuestion question, Scope target) {
        // Kunlik topishmoq butun bankdan tanlanadi
        if (target instanceof Scope.Riddle) {
            return true;
        }
        if (target instanceof Scope.HeroScope h) {
            return Objects.equals(question.getHeroId(), h.heroId());
        }
        if (target instanceof Scope.EraScope e) {
            return Objects.equals(question.getEraId(), e.eraId());
        }
        Film film = ((Scope.FilmScope) target).film();
        return (film.getHeroId() != null && Objects.equals(question.getHeroId(), film.getHeroId()))
                || (film.getEraId() != null && Objects.equals(question.getEraId(), film.getEraId()));
    }

    private int xpFor(Scope target, Difficulty difficulty, int score, int total) {
        // Kunlik topishmoq (bitta savol) — eski qoida: har to'g'ri javob uchun XP
        if (target instanceof Scope.Riddle) {
            return score * properties.quiz().xpPerCorrect();
        }
        // Film testi: 70% dan — 30, 50% dan — 20 (pul kichik bo'lsa proporsional)
        if (target instanceof Scope.FilmScope) {
            return FilmRules.quizXp(score, total);
        }
        // Davr va qahramon testlari — qiyinlik darajasi bo'yicha bandli jadval
        return difficulty.xpFor(score, total);
    }

    /** Javob manbasi (quiz_answers.source): topishmoq → RIDDLE, film → FILM, qolgani → QUIZ. */
    static String sourceOf(Scope target) {
        if (target instanceof Scope.Riddle) {
            return QuizAnswer.SOURCE_RIDDLE;
        }
        if (target instanceof Scope.FilmScope) {
            return QuizAnswer.SOURCE_FILM;
        }
        return QuizAnswer.SOURCE_QUIZ;
    }

    private String storedScope(String scope, Scope target, Difficulty difficulty) {
        if (target instanceof Scope.Riddle) {
            return "riddle";
        }
        // Film testida qiyinlik yo'q — scope aynan «film:{id}» bo'lib saqlanadi
        if (target instanceof Scope.FilmScope) {
            return scope;
        }
        return scope + ":" + difficulty.name().toLowerCase();
    }
}
