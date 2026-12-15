package uz.tiriktarix.quiz;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.config.AppProperties;
import uz.tiriktarix.era.Curriculum;
import uz.tiriktarix.common.TextNormalizer;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.factcard.FactCard;
import uz.tiriktarix.factcard.FactCardRepository;
import uz.tiriktarix.film.Film;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmRules;
import uz.tiriktarix.film.FilmWatchService;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.lesson.LessonService;
import uz.tiriktarix.notification.NotificationService;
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
                              String questionRu, List<String> optionsRu,
                              String questionEn, List<String> optionsEn) {

        /** Inglizcha matnsiz qisqa shakl (eski chaqiruvlar va testlar uchun). */
        public QuestionDto(Long id, String questionUz, List<String> options,
                           String questionRu, List<String> optionsRu) {
            this(id, questionUz, options, questionRu, optionsRu, null, null);
        }

        /** Ochiq: xatolar daftari ({@code ReviewService}) ham shu xaritalashdan foydalanadi. */
        public static QuestionDto from(QuizQuestion q) {
            return new QuestionDto(q.getId(), q.getQuestionUz(), q.getOptions(),
                    q.getQuestionRu(), q.getOptionsRu(), q.getQuestionEn(), q.getOptionsEn());
        }
    }

    /**
     * Boshlang'ich sinov savoli (B34): savol + ajdod ma'lumoti (rasm uchun). To'g'ri javob yo'q.
     * {@code eraCode} — fon uchun davr; {@code portraitEmoji} — rasm bo'lmasa zaxira.
     */
    public record StarterQuestionDto(Long id, String questionUz, List<String> options,
                                     String questionRu, List<String> optionsRu,
                                     String heroSlug, String heroNameUz, String heroNameRu,
                                     String portraitUrl, String portraitEmoji, String eraCode,
                                     String questionEn, List<String> optionsEn, String heroNameEn) {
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

    /**
     * O'yin shablonlari (B73) XP jadvali: 80% dan to'g'ri — 20 XP, 50% dan — 10 XP.
     * Raund kichik bo'lsa ({@link #MIN_TOTAL} dan kam) XP yo'q — 2 ta savolli
     * «o'yin» bilan XP yig'ib bo'lmasin.
     */
    public enum GameXp {
        HIGH(20), MID(10);

        /** XP beriladigan eng kam elementlar soni. */
        public static final int MIN_TOTAL = 5;

        private final int xp;

        GameXp(int xp) {
            this.xp = xp;
        }

        int xp() {
            return xp;
        }
    }

    /** O'yin natijasi yozuvi (B73): XP va profil holati; mijozga {@code GameService} uzatadi. */
    public record GameResultXp(int xpEarned, int totalXp, int streakDays, boolean firstAttempt,
                               List<AvatarService.UnlockedItem> newlyUnlocked) {
    }

    /**
     * Bitta javobning tahlili. B22: izoh bo'sh bo'lsa mijoz {@code factUz/factRu}
     * (fakt kartochkasi matni) ni ko'rsatadi; {@code factCardId} va {@code heroSlug}
     * «Kartani o'qish» / «Ajdoddan so'rash» havolalari uchun (yo'q bo'lsa null);
     * {@code hintUsed} — shu savolda maslahat ishlatilgan.
     */
    public record AnswerReview(Long questionId, int chosenIndex, int correctIndex,
                               boolean correct, String explanationUz,
                               String explanationRu, Long factCardId,
                               String factUz, String factRu, String heroSlug,
                               String heroNameUz, String heroNameRu, boolean hintUsed,
                               String explanationEn, String factEn, String heroNameEn) {

        /** Inglizcha matnsiz shakl (eski chaqiruvlar va testlar uchun). */
        public AnswerReview(Long questionId, int chosenIndex, int correctIndex,
                            boolean correct, String explanationUz, String explanationRu,
                            Long factCardId, String factUz, String factRu, String heroSlug,
                            String heroNameUz, String heroNameRu, boolean hintUsed) {
            this(questionId, chosenIndex, correctIndex, correct, explanationUz, explanationRu,
                    factCardId, factUz, factRu, heroSlug, heroNameUz, heroNameRu, hintUsed,
                    null, null, null);
        }

        /** Kartochka, qahramon va maslahatsiz qisqa shakl (eski chaqiruvlar va testlar uchun). */
        public AnswerReview(Long questionId, int chosenIndex, int correctIndex,
                            boolean correct, String explanationUz, String explanationRu) {
            this(questionId, chosenIndex, correctIndex, correct, explanationUz, explanationRu,
                    null, null, null, null, null, null, false, null, null, null);
        }
    }

    /**
     * Savolga maslahat (B22): fakt kartochkasining birinchi mos jumlasi.
     * {@code hintRu} — ruscha matn yo'q bo'lsa null (mijoz o'zbekchasini ko'rsatadi).
     */
    public record HintDto(Long questionId, String hintUz, String hintRu, Long factCardId, String hintEn) {

        public HintDto(Long questionId, String hintUz, String hintRu, Long factCardId) {
            this(questionId, hintUz, hintRu, factCardId, null);
        }
    }

    /**
     * Test natijasi. V339: {@code recordBeaten} — avvalgi eng yaxshi natijadan
     * o'tildi (XP bandning yarmi); {@code bestBeforePct} — shu natija (yo'q bo'lsa
     * null); {@code bestStreak} — eng uzun ketma-ket to'g'ri javoblar;
     * {@code streakBonusXp} — seriya uchun qo'shilgan XP (xpEarned ichida).
     * V344: {@code shieldUsed} — qalqon o'tkazib yuborilgan kunni yopdi;
     * {@code streakShields} — sinovdan keyingi qalqonlar soni; {@code milestone} —
     * bugun erishilgan yangi seriya bosqichi (0 — yo'q); {@code shieldGranted} — shu
     * sinov uchun xatosiz test qalqoni berildi.
     */
    public record SubmitResult(int score, int total, int xpEarned, int totalXp,
                               int streakDays, boolean firstAttempt,
                               List<AnswerReview> reviews,
                               List<AvatarService.UnlockedItem> newlyUnlocked,
                               boolean recordBeaten, Integer bestBeforePct,
                               int bestStreak, int streakBonusXp,
                               boolean shieldUsed, int streakShields, int milestone,
                               boolean shieldGranted) {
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

        /**
         * Mikro-dars (B71): {@code lesson:{kind}:{key}:{index}}. {@code inner} — dars
         * mavzusi (davr yoki qahramon), {@code topic} — «era:temuriylar» ko'rinishida.
         */
        record LessonScope(Scope inner, String topic, int index) implements Scope {
        }

        /**
         * O'qituvchi topshirig'i «Xatolar ustida ish» (QUESTIONS): faqat o'qituvchi tanlagan
         * aniq savollar. XP yo'q — bonus topshiriq bajarilganda alohida beriladi.
         * Halol nazorat (B91): {@code sealed} — javoblar muddat tugagach ochiladi, shu sabab
         * qalqon berilmaydi va xatolar daftari to'ldirilmaydi (RevealScheduler keyin to'ldiradi).
         */
        record AssignmentScope(Long assignmentId, Set<Long> questionIds, boolean sealed) implements Scope {
            AssignmentScope(Long assignmentId, Set<Long> questionIds) {
                this(assignmentId, questionIds, false);
            }
        }

        /**
         * «Birinchi sandiq» (B34): ro'yxatdan o'tmagan bola uchun 3 savollik kirish sinovi.
         * Umrida bir marta XP beradi (har to'g'ri javobga {@code xpPerCorrect}, jami ≤ 30).
         */
        record Starter() implements Scope {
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
    private final FactCardRepository factCardRepository;
    /** Qo'ng'iroqcha (B29): yangi yutuq haqida xabar. null bo'lsa (eski sinovlar) xabar yozilmaydi. */
    private final NotificationService notifications;

    /** Kartochkasiz shakl: faqat testlar uchun (B22 gacha yozilgan sinovlar shuni chaqiradi). */
    QuizService(QuizQuestionRepository questionRepository,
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
        this(questionRepository, resultRepository, answerRepository, heroRepository, eraRepository,
                filmRepository, filmWatchService, profileService, avatarService, properties,
                reviewService, null);
    }

    /** Qo'ng'iroqchasiz to'liq shakl (B22 sinovlari shuni chaqiradi). */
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
                       ReviewService reviewService,
                       FactCardRepository factCardRepository) {
        this(questionRepository, resultRepository, answerRepository, heroRepository, eraRepository,
                filmRepository, filmWatchService, profileService, avatarService, properties,
                reviewService, factCardRepository, null);
    }

    @Autowired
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
                       ReviewService reviewService,
                       FactCardRepository factCardRepository,
                       NotificationService notifications) {
        this.notifications = notifications;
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
        this.factCardRepository = factCardRepository;
    }

    /** «Birinchi sandiq» sinovidagi savollar soni (B34). */
    public static final int STARTER_QUESTIONS = 3;

    /**
     * Boshlang'ich sinov (B34): sinfning birinchi davri ({@link Curriculum#firstEraForGrade}) ajdodlari
     * savollaridan {@value #STARTER_QUESTIONS} tasi; rasmi bor ajdodlar afzal. Sinf noma'lum yoki 7–9 dan
     * tashqarida bo'lsa — «qadimgi». Davrda savol yetmasa, butun bankdan to'ldiriladi.
     */
    @Transactional(readOnly = true)
    public List<StarterQuestionDto> starterQuiz(Integer grade) {
        String eraCode = grade == null ? Curriculum.FALLBACK_ERA : Curriculum.firstEraForGrade(grade);
        var era = eraRepository.findByCode(eraCode)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Davr topilmadi"));
        // Faqat shu davr ajdodlari yuklanadi (butun ajdodlar jadvali emas): rasmi borlari afzal ko'riladi
        List<Hero> eraHeroes = heroRepository.findByEraId(era.getId());
        Set<Long> eraHeroIds = new HashSet<>();
        Set<Long> withPortrait = new HashSet<>();
        for (Hero h : eraHeroes) {
            eraHeroIds.add(h.getId());
            if (h.getPortraitUrl() != null && !h.getPortraitUrl().isBlank()) {
                withPortrait.add(h.getId());
            }
        }
        // Davr savollari: davrning o'ziga tegishli + shu davr ajdodlari savollari (takrorsiz)
        java.util.Map<Long, QuizQuestion> pool = new java.util.LinkedHashMap<>();
        for (QuizQuestion q : questionRepository.findByEraId(era.getId())) {
            pool.put(q.getId(), q);
        }
        if (!eraHeroIds.isEmpty()) {
            for (QuizQuestion q : questionRepository.findByHeroIdIn(eraHeroIds)) {
                pool.put(q.getId(), q);
            }
        }
        List<QuizQuestion> picked = pickStarter(new ArrayList<>(pool.values()), withPortrait, STARTER_QUESTIONS);
        if (picked.size() < STARTER_QUESTIONS) {
            List<QuizQuestion> rest = new ArrayList<>(questionRepository.findAllByOrderByIdAsc());
            Set<Long> taken = new HashSet<>();
            picked.forEach(q -> taken.add(q.getId()));
            rest.removeIf(q -> taken.contains(q.getId()));
            picked = new ArrayList<>(picked);
            picked.addAll(pickStarter(rest, withPortrait, STARTER_QUESTIONS - picked.size()));
        }
        if (picked.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Savollar hali yo'q");
        }
        // Tanlangan savollarning ajdodlari (ko'pi bilan 3 ta) — nomi va rasmi uchun
        Set<Long> pickedHeroIds = new HashSet<>();
        picked.forEach(q -> {
            if (q.getHeroId() != null) {
                pickedHeroIds.add(q.getHeroId());
            }
        });
        java.util.Map<Long, Hero> heroes = new java.util.HashMap<>();
        if (!pickedHeroIds.isEmpty()) {
            for (Hero h : heroRepository.findAllById(pickedHeroIds)) {
                heroes.put(h.getId(), h);
            }
        }
        return picked.stream().map(q -> starterDto(q, heroes.get(q.getHeroId()), eraCode)).toList();
    }

    private static StarterQuestionDto starterDto(QuizQuestion q, Hero hero, String eraCode) {
        boolean hasHero = hero != null;
        return new StarterQuestionDto(q.getId(), q.getQuestionUz(), q.getOptions(), q.getQuestionRu(),
                q.getOptionsRu(), hasHero ? hero.getSlug() : null, hasHero ? hero.getNameUz() : null,
                hasHero ? hero.getNameRu() : null, hasHero ? hero.getPortraitUrl() : null,
                hasHero ? hero.getPortraitEmoji() : null, eraCode,
                q.getQuestionEn(), q.getOptionsEn(), hasHero ? hero.getNameEn() : null);
    }

    /**
     * Boshlang'ich sinov savollarini tanlaydi: tasodifiy aralashtiriladi, so'ng rasmli ajdodlar
     * savollari birinchi, har xil ajdodlar afzal (bola uch savolda bitta ajdodni ko'rmasin),
     * keyin qolganlari bilan to'ldiriladi. Aralashtirish {@code Collections.shuffle} bilan —
     * tartib har safar boshqacha, lekin ustuvorlik doim shu.
     */
    static List<QuizQuestion> pickStarter(List<QuizQuestion> candidates, Set<Long> heroIdsWithPortrait, int limit) {
        List<QuizQuestion> shuffled = new ArrayList<>(candidates);
        Collections.shuffle(shuffled);
        List<QuizQuestion> ordered = new ArrayList<>(shuffled.size());
        shuffled.stream().filter(q -> heroIdsWithPortrait.contains(q.getHeroId())).forEach(ordered::add);
        shuffled.stream().filter(q -> !heroIdsWithPortrait.contains(q.getHeroId())).forEach(ordered::add);
        List<QuizQuestion> picked = new ArrayList<>();
        Set<Long> usedHeroes = new HashSet<>();
        for (QuizQuestion q : ordered) {
            if (picked.size() >= limit) {
                break;
            }
            if (q.getHeroId() == null || usedHeroes.add(q.getHeroId())) {
                picked.add(q);
            }
        }
        for (QuizQuestion q : ordered) {
            if (picked.size() >= limit) {
                break;
            }
            if (!picked.contains(q)) {
                picked.add(q);
            }
        }
        return picked;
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

    /**
     * Suhbatdan keyingi mikro-sinov (B19): avval ajdod bilan MUHOKAMA QILINGAN
     * kartochkalarga tayangan savollar (kartochkalar tartibida, har kartochkadan
     * navbat bilan), keyin qahramon pulidan tasodifiy savollar bilan to'ldiriladi.
     */
    public List<QuestionDto> heroQuizDiscussed(String heroSlug, List<Long> factCardIds) {
        return heroQuizDiscussed(heroSlug, factCardIds, properties.quiz().microQuizSize());
    }

    public List<QuestionDto> heroQuizDiscussed(String heroSlug, List<Long> factCardIds, int limit) {
        var hero = heroRepository.findBySlug(heroSlug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Qahramon topilmadi"));
        List<QuizQuestion> picked = new ArrayList<>();
        if (factCardIds != null && !factCardIds.isEmpty()) {
            List<QuizQuestion> byCard = new ArrayList<>(
                    questionRepository.findByHeroIdAndFactCardIdIn(hero.getId(), factCardIds));
            Collections.shuffle(byCard);
            // Bir kartochka butun testni egallamasin: har kartochkadan navbat bilan bittadan
            for (int round = 0; picked.size() < limit; round++) {
                boolean any = false;
                for (Long cardId : factCardIds) {
                    List<QuizQuestion> ofCard = byCard.stream()
                            .filter(q -> Objects.equals(q.getFactCardId(), cardId)).toList();
                    if (round < ofCard.size() && picked.size() < limit) {
                        picked.add(ofCard.get(round));
                        any = true;
                    }
                }
                if (!any) {
                    break;
                }
            }
        }
        if (picked.size() < limit) {
            Set<Long> taken = new HashSet<>();
            picked.forEach(q -> taken.add(q.getId()));
            List<QuizQuestion> rest = new ArrayList<>(questionRepository.findByHeroId(hero.getId()));
            rest.removeIf(q -> taken.contains(q.getId()));
            Collections.shuffle(rest);
            for (QuizQuestion q : rest) {
                if (picked.size() >= limit) {
                    break;
                }
                picked.add(q);
            }
        }
        return picked.stream().map(QuestionDto::from).toList();
    }

    /**
     * Kirishsiz havola uchun (B77): topshiriq mavzusi ({@code era:}, {@code hero:}, {@code film:})
     * bo'yicha odatiy hajmdagi savollar. Boshqa mavzu (suhbat, kartalar, o'yin, topishmoq) —
     * 400: ular havola orqali yechilmaydi.
     */
    public List<QuestionDto> questionsFor(String scope) {
        if (scope != null && scope.startsWith("era:")) {
            return eraQuiz(scope.substring("era:".length()));
        }
        if (scope != null && scope.startsWith("hero:")) {
            return heroQuiz(scope.substring("hero:".length()));
        }
        if (scope != null && scope.startsWith("film:")) {
            try {
                return filmQuiz(Long.valueOf(scope.substring("film:".length())));
            } catch (NumberFormatException e) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Noto'g'ri film raqami");
            }
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bu topshiriq havola orqali yechilmaydi");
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
        if (target instanceof Scope.LessonScope lesson) {
            return poolOf(lesson.inner());
        }
        if (target instanceof Scope.AssignmentScope a) {
            return questionRepository.findAllById(a.questionIds());
        }
        if (target instanceof Scope.Starter) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bu mavzu bellashuvga mos emas");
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
     * Bitta savolni darhol tekshirish — «savolma-savol» rejimi (film testi va
     * davr/qahramon testlari). XP bermaydi va natija yozmaydi: yakuniy hisob
     * baribir submit orqali o'tadi.
     */
    public AnswerReview check(Long questionId, int chosenIndex) {
        return check(questionId, chosenIndex, false);
    }

    /** {@code hintUsed} — mijoz shu savolda maslahat ochgan (faqat qaytarib beriladi). */
    public AnswerReview check(Long questionId, int chosenIndex, boolean hintUsed) {
        QuizQuestion question = questionRepository.findById(questionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Savol topilmadi: " + questionId));
        return review(question, chosenIndex, hintUsed);
    }

    /**
     * Javob tahlili: to'g'ri/noto'g'ri, izoh, tasdiqlangan kartochka matni (izoh
     * bo'sh bo'lsa zaxira) va qahramon havolasi. Kartochka faqat {@code verified}
     * bo'lsa beriladi — kutubxonada ham faqat tasdiqlangani ko'rinadi.
     */
    private AnswerReview review(QuizQuestion question, int chosenIndex, boolean hintUsed) {
        FactCard card = verifiedCard(question);
        var hero = question.getHeroId() == null || heroRepository == null
                ? null : heroRepository.findById(question.getHeroId()).orElse(null);
        return review(question, chosenIndex, hintUsed, card, hero);
    }

    /**
     * Ko'p javob tahlili bir yo'la (halol nazorat tahlili, B91): savollar allaqachon yuklangan,
     * kartochkalar va qahramonlar bittadan {@code findAllById} bilan — N+1 so'rovsiz.
     * Ro'yxatda yo'q savol (o'chirilgan) — eski yo'l bilan ({@link #check}).
     */
    @Transactional(readOnly = true)
    public List<AnswerReview> reviewAll(List<QuizQuestion> questions, List<QuizAnswer> answers) {
        java.util.Map<Long, QuizQuestion> byId = new java.util.HashMap<>();
        for (QuizQuestion q : questions) {
            byId.put(q.getId(), q);
        }
        java.util.Map<Long, FactCard> cards = new java.util.HashMap<>();
        if (factCardRepository != null) {
            Set<Long> ids = new HashSet<>();
            for (QuizQuestion q : questions) {
                if (q.getFactCardId() != null) ids.add(q.getFactCardId());
            }
            if (!ids.isEmpty()) {
                for (FactCard c : factCardRepository.findAllById(ids)) {
                    if (c.isVerified()) cards.put(c.getId(), c);
                }
            }
        }
        java.util.Map<Long, Hero> heroes = new java.util.HashMap<>();
        if (heroRepository != null) {
            Set<Long> ids = new HashSet<>();
            for (QuizQuestion q : questions) {
                if (q.getHeroId() != null) ids.add(q.getHeroId());
            }
            if (!ids.isEmpty()) {
                for (Hero h : heroRepository.findAllById(ids)) {
                    heroes.put(h.getId(), h);
                }
            }
        }
        List<AnswerReview> out = new ArrayList<>(answers.size());
        for (QuizAnswer a : answers) {
            QuizQuestion q = byId.get(a.getQuestionId());
            if (q == null) {
                out.add(check(a.getQuestionId(), a.getChosenIndex(), a.isHintUsed()));
                continue;
            }
            out.add(review(q, a.getChosenIndex(), a.isHintUsed(),
                    q.getFactCardId() == null ? null : cards.get(q.getFactCardId()),
                    q.getHeroId() == null ? null : heroes.get(q.getHeroId())));
        }
        return out;
    }

    private static AnswerReview review(QuizQuestion question, int chosenIndex, boolean hintUsed,
                                       FactCard card, Hero hero) {
        return new AnswerReview(question.getId(), chosenIndex, question.getCorrectIndex(),
                question.getCorrectIndex() == chosenIndex,
                question.getExplanationUz(), question.getExplanationRu(),
                card == null ? null : card.getId(),
                card == null ? null : card.getFactUz(),
                card == null ? null : card.getFactRu(),
                hero == null ? null : hero.getSlug(),
                hero == null ? null : hero.getNameUz(),
                hero == null ? null : hero.getNameRu(),
                hintUsed,
                question.getExplanationEn(),
                card == null ? null : card.getFactEn(),
                hero == null ? null : hero.getNameEn());
    }

    /** Savolning tasdiqlangan fakt kartochkasi; bog'lanmagan yoki tasdiqlanmagan bo'lsa null. */
    private FactCard verifiedCard(QuizQuestion question) {
        if (factCardRepository == null || question.getFactCardId() == null) {
            return null;
        }
        return factCardRepository.findById(question.getFactCardId())
                .filter(FactCard::isVerified)
                .orElse(null);
    }

    // ============================ Maslahat (B22) ============================

    /**
     * Savolga maslahat: kartochkaning birinchi jumlasi, unda to'g'ri javob
     * bo'lmasa. Kartochkasiz savolga maslahat yo'q — 404.
     */
    @Transactional(readOnly = true)
    public HintDto hint(Long questionId) {
        QuizQuestion question = questionRepository.findById(questionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Savol topilmadi"));
        FactCard card = verifiedCard(question);
        String hintUz = card == null ? null
                : safeHint(card.getFactUz(), optionAt(question.getOptions(), question.getCorrectIndex()),
                        card.getTopicUz());
        if (hintUz == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bu savolga maslahat yo'q");
        }
        String hintRu = card.getFactRu() == null || card.getFactRu().isBlank() ? null
                : safeHint(card.getFactRu(), optionAt(question.getOptionsRu(), question.getCorrectIndex()),
                        card.getTopicRu() != null ? card.getTopicRu() : card.getTopicUz());
        String hintEn = card.getFactEn() == null || card.getFactEn().isBlank() ? null
                : safeHint(card.getFactEn(), optionAt(question.getOptionsEn(), question.getCorrectIndex()),
                        card.getTopicEn() != null ? card.getTopicEn() : card.getTopicUz());
        return new HintDto(question.getId(), hintUz, hintRu, card.getId(), hintEn);
    }

    private static String optionAt(List<String> options, int index) {
        return options != null && index >= 0 && index < options.size() ? options.get(index) : null;
    }

    /**
     * Maslahat matni: faktning birinchi jumlasi; unda to'g'ri variant matni bo'lsa —
     * ikkinchisi; ikkalasida ham bo'lsa (yoki matn bo'sh bo'lsa) — kartochka mavzusi.
     * Taqqoslash {@link TextNormalizer} bilan, harf registriga bog'liq emas; bo'sh
     * to'g'ri variant hech narsani yashirmaydi.
     */
    static String safeHint(String fact, String correctOption, String topic) {
        String answer = TextNormalizer.normalize(correctOption);
        if (fact != null && !fact.isBlank()) {
            String[] sentences = fact.trim().split("(?<=[.!?])\\s+");
            for (int i = 0; i < Math.min(2, sentences.length); i++) {
                String sentence = sentences[i].trim();
                if (sentence.isEmpty()) {
                    continue;
                }
                if (answer.isEmpty() || !TextNormalizer.normalize(sentence).contains(answer)) {
                    return sentence;
                }
            }
        }
        return topic == null || topic.isBlank() ? null : topic;
    }

    // ============================ O'yin shablonlari (B73) ============================

    /**
     * O'yin XP si: {@code total} 5 dan kam — 0; 80% dan — 20; 50% dan — 10; aks holda 0.
     * Chegara {@link Difficulty} bilan bir xil (yuqoriga yaxlitlab).
     */
    static int gameXp(int score, int total) {
        if (total < GameXp.MIN_TOTAL || score <= 0) {
            return 0;
        }
        if (score >= (int) Math.ceil(total * 0.8 - 1e-9)) {
            return GameXp.HIGH.xp();
        }
        if (score >= (int) Math.ceil(total * 0.5 - 1e-9)) {
            return GameXp.MID.xp();
        }
        return 0;
    }

    /**
     * O'yin natijasini yozadi: XP faqat shu {@code scope} bo'yicha KUNIGA BIRINCHI urinishda
     * (Toshkent kuni) beriladi — tez o'yinlar bilan XP yig'ib bo'lmaydi. Natija
     * {@code quiz_results} ga har safar yoziladi (o'qituvchi hisoboti uchun).
     * Raundni tekshirish {@code GameService} da: bu yerga tayyor ball keladi.
     */
    @Transactional
    public GameResultXp recordGame(String clientId, String scope, int score, int total) {
        return recordDaily(clientId, scope, score, total, gameXp(score, total));
    }

    /**
     * Kunlik natija yozuvi (o'yinlar va «Kim bu?» B47 uchun umumiy): {@code xpIfFirst} faqat
     * shu {@code scope} bo'yicha Toshkent kunidagi BIRINCHI yozuvga beriladi, takrorda — 0.
     * Natija {@code quiz_results} ga har safar yoziladi; XP, seriya, avatar va yutuqlar
     * {@link #recordGame} dagidek yangilanadi.
     */
    @Transactional
    public GameResultXp recordDaily(String clientId, String scope, int score, int total, int xpIfFirst) {
        return recordDaily(clientId, scope, score, total, xpIfFirst, false);
    }

    /**
     * {@link #recordDaily} ning «kuniga bitta yozuv» shakli («Kim bu?» B47): bugun shu {@code scope}
     * bo'yicha yozuv allaqachon bo'lsa hech narsa yozilmaydi va {@code null} qaytadi. Tekshiruv profil
     * qulfi ostida — parallel ikki yakuniy so'rov ikki qator va ikki marta XP bermaydi.
     */
    @Transactional
    public GameResultXp recordDailyOnce(String clientId, String scope, int score, int total, int xpIfFirst) {
        return recordDaily(clientId, scope, score, total, xpIfFirst, true);
    }

    private GameResultXp recordDaily(String clientId, String scope, int score, int total, int xpIfFirst,
                                     boolean onlyOnce) {
        LearnerProfile before = profileService.getOrCreate(clientId);
        // «Bugun birinchimi» tekshiruvi va yozuv bitta qulf ostida (parallel so'rovlarda XP ikki marta emas)
        profileService.lockForUpdate(before.getId());
        boolean doneToday = resultRepository.existsByProfileIdAndScopeAndCreatedAtAfter(before.getId(), scope,
                LocalDate.now(TASHKENT).atStartOfDay(TASHKENT).toOffsetDateTime());
        if (onlyOnce && doneToday) {
            return null;
        }
        boolean firstAttempt = !doneToday;
        int xpEarned = firstAttempt ? Math.max(0, xpIfFirst) : 0;
        var statsBefore = avatarService.statsOf(before);
        var achievementsBefore = notifications == null ? null : notifications.earnedAchievements(before);
        var activity = profileService.recordActivityDetailed(clientId, xpEarned);
        LearnerProfile profile = activity.profile();
        resultRepository.saveAndFlush(new QuizResult(profile.getId(), scope, score, total, xpEarned));
        var unlocked = avatarService.newlyUnlocked(statsBefore, avatarService.statsOf(profile));
        if (notifications != null) {
            notifications.notifyNewAchievements(profile, achievementsBefore);
        }
        return new GameResultXp(xpEarned, profile.getXp(), profile.getStreakDays(), firstAttempt, unlocked);
    }

    @Transactional
    public SubmitResult submit(String clientId, String scope, Difficulty difficulty,
                               List<AnswerItem> answers) {
        checkAnswers(difficulty, answers);
        Scope target = resolveScope(scope);
        // Kunlik topishmoq — bitta savol; undan ko'p javob bank bo'ylab XP yig'ish yo'li bo'lardi
        if (target instanceof Scope.Riddle && answers.size() > 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Topishmoqda bitta savol bor");
        }
        // Mikro-dars: savollar soni dars hajmidan oshmasin (aks holda butun davr pulidan XP yig'ilardi)
        if (target instanceof Scope.LessonScope && answers.size() > lessonQuestionLimit()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Darsda " + lessonQuestionLimit() + " tadan ko'p savol bo'lmaydi");
        }
        // Birinchi sandiq (B34): faqat 3 savol — aks holda belongs()=true bilan bank bo'ylab XP yig'ilardi
        if (target instanceof Scope.Starter && answers.size() > STARTER_QUESTIONS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Birinchi sandiqda " + STARTER_QUESTIONS + " tadan ko'p savol bo'lmaydi");
        }
        return submitResolved(clientId, scope, target, difficulty, answers);
    }

    /**
     * Topshiriq savollariga javoblar (B57): savollar ro'yxatini chaqiruvchi (AssignmentService)
     * tekshirib beradi. Javoblar quiz_answers ga yoziladi — topshiriq shundan hisoblanadi.
     * XP yo'q: bonus topshiriq bajarilganda alohida beriladi.
     */
    @Transactional
    public SubmitResult submitAssignment(String clientId, Long assignmentId, Collection<Long> questionIds,
                                         List<AnswerItem> answers) {
        return submitAssignment(clientId, assignmentId, questionIds, answers, false);
    }

    /**
     * Halol nazorat (B91): {@code sealed} — javoblar muddat tugagach ochiladi. Natija va javoblar
     * odatdagidek yoziladi (o'qituvchi hisoboti shulardan), lekin qalqon berilmaydi va xatolar
     * daftariga hozir yozilmaydi — aks holda bola qaysi savolda xato qilganini darrov bilardi.
     */
    @Transactional
    public SubmitResult submitAssignment(String clientId, Long assignmentId, Collection<Long> questionIds,
                                         List<AnswerItem> answers, boolean sealed) {
        checkAnswers(Difficulty.EASY, answers);
        if (sealed) {
            // Bitta urinish (B91): ticket() tekshiruvi alohida tranzaksiyada — ikki marta bosish yoki
            // ikki varaq bir vaqtda o'tib ketmasin. Profil qulfi ostida qayta tekshiramiz.
            LearnerProfile pupil = profileService.getOrCreate(clientId);
            profileService.lockForUpdate(pupil.getId());
            if (resultRepository.existsByProfileIdAndScopeAndCreatedAtAfter(pupil.getId(),
                    "assignment:" + assignmentId, OffsetDateTime.parse("2000-01-01T00:00:00Z"))) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Javoblar allaqachon yuborilgan");
            }
        }
        Scope target = new Scope.AssignmentScope(assignmentId, Set.copyOf(questionIds), sealed);
        return submitResolved(clientId, "assignment:" + assignmentId, target, Difficulty.EASY, answers);
    }

    /** Bir darsdagi savollar soni (sozlama; 0 bo'lsa standart). */
    private int lessonQuestionLimit() {
        int configured = properties.quiz().lessonQuestions();
        return configured <= 0 ? AppProperties.Quiz.DEFAULT_LESSON_QUESTIONS : configured;
    }

    /** Javoblar ro'yxati umumiy tekshiruvi: bo'sh emas, chegarada, takrorsiz, qiyin rejimda maslahatsiz. */
    private void checkAnswers(Difficulty difficulty, List<AnswerItem> answers) {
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
        // Qiyin rejimda maslahat yo'q: mijoz yashirgan bo'lsa ham serverda tekshiramiz (B22)
        if (difficulty == Difficulty.HARD
                && answers.stream().anyMatch(a -> Boolean.TRUE.equals(a.hintUsed()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Qiyin rejimda maslahat yo'q");
        }
    }

    /** Sinov natijasini hisoblab yozadi: {@code target} allaqachon aniqlangan va tekshirilgan. */
    private SubmitResult submitResolved(String clientId, String scope, Scope target, Difficulty difficulty,
                                        List<AnswerItem> answers) {
        List<AnswerReview> reviews = new ArrayList<>();
        int score = 0;
        // Maslahat bilan to'g'ri topilgan savollar soni: XP da yarim og'irlik (B22)
        int hintedCorrect = 0;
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
            boolean hinted = Boolean.TRUE.equals(answer.hintUsed());
            AnswerReview review = review(question, answer.chosenIndex(), hinted);
            if (review.correct()) {
                score++;
                if (hinted) {
                    hintedCorrect++;
                }
            }
            reviews.add(review);
        }

        LearnerProfile before = profileService.getOrCreate(clientId);
        // Mikro-dars manzili haqiqiy bo'lishi shart: aks holda har yangi indeks «birinchi urinish» bo'lib XP yig'ilardi
        if (target instanceof Scope.LessonScope lesson) {
            verifyLessonIndex(lesson, before.getId());
        }
        // XP: birinchi urinish — to'liq band; avvalgi eng yaxshidan o'tilsa — bandning
        // yarmi; aks holda mashq (natija yoziladi, XP yo'q). Topishmoq — kuniga bir marta.
        List<QuizResult> previous = previousResults(before.getId(), scope, target);
        Integer bestBefore = bestPreviousPct(previous, target, before.getId());
        int earnedBefore = previous.stream().mapToInt(QuizResult::getXpEarned).sum();
        int pct = percent(score, answers.size());
        int bestStreak = bestStreak(reviews);
        int band;
        // Seriya bonusi topishmoq va mikro-darsda yo'q (dars 3 savol — seriya baribir 0)
        boolean bonusAllowed = !(target instanceof Scope.Riddle) && !(target instanceof Scope.LessonScope)
                && !(target instanceof Scope.AssignmentScope) && !(target instanceof Scope.Starter);
        if (target instanceof Scope.FilmScope f) {
            // Film testi XP olish uchun film avval to'liq (halol) ko'rilgan bo'lishi kerak
            boolean watched = filmWatchService.hasCompletedWatch(before.getId(), f.film().getId());
            band = FilmRules.quizXpFor(true, watched, score, answers.size());
            bonusAllowed = watched;
        } else {
            band = xpFor(target, difficulty, score, answers.size());
            if (target instanceof Scope.EraScope || target instanceof Scope.HeroScope) {
                band = hintAdjusted(band, score, hintedCorrect);
            }
        }
        // Mikro-dars va «Birinchi sandiq» (B34): XP faqat birinchi urinishda, rekord bilan to'ldirib bo'lmaydi
        XpOutcome outcome = target instanceof Scope.LessonScope || target instanceof Scope.Starter
                ? lessonOutcome(!previous.isEmpty(), band)
                : xpOutcome(bestBefore, pct, band, earnedBefore);
        if (target instanceof Scope.AssignmentScope) {
            outcome = new XpOutcome(0, false, false);
        }
        boolean firstAttempt = outcome.firstAttempt();
        boolean recordBeaten = outcome.recordBeaten();
        // Seriya bonusi faqat XP beriladigan urinishda (birinchi yoki rekord): aks holda
        // bir xil to'g'ri javoblarni qayta yuborib cheksiz XP yig'ish mumkin bo'lardi.
        int streakBonus = bonusAllowed && outcome.baseXp() > 0 ? streakBonus(bestStreak) : 0;
        int xpEarned = outcome.baseXp() + streakBonus;

        // Jihoz ochilishini aniqlash uchun sinovdan oldingi to'liq holatni eslab qolamiz:
        // XP va seriyadan tashqari kvest ko'rsatkichlari ham (xatosiz testlar, ballar).
        var statsBefore = avatarService.statsOf(before);
        // Yutuqlar (B29): sinovdan oldingi holat — keyin yangi olinganlari qo'ng'iroqchaga tushadi
        var achievementsBefore = notifications == null ? null : notifications.earnedAchievements(before);
        var activity = profileService.recordActivityDetailed(clientId, xpEarned);
        LearnerProfile profile = activity.profile();
        // Xatosiz test (kamida 3 savol, topishmoqsiz) — seriya qalqoni (V344); jihoz hisobidan oldin
        // Hiyla bo'lmasin: savollar takrorsiz (kamida 3 ta har xil) va shu mavzuda hali 100% bo'lmagan
        // Halol nazorat (B91): yopiq natijada qalqon yo'q — «+1 qalqon» 100 % ni oshkor qilardi
        boolean sealed = target instanceof Scope.AssignmentScope s && s.sealed();
        boolean shieldGranted = false;
        if (!sealed && score == answers.size() && !(target instanceof Scope.Riddle) && !(target instanceof Scope.Starter)
                && distinctQuestions(answers) >= MIN_SHIELD_QUESTIONS
                && (bestBefore == null || bestBefore < 100)) {
            shieldGranted = profile.grantShield();
        }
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
                    stored, source, review.chosenIndex(), review.correct(), review.hintUsed()));
        }
        answerRepository.saveAll(perQuestion);
        // Noto'g'ri javoblar xatolar daftariga tushadi (V338); to'g'rilari daftarga tegmaydi
        // Halol nazorat (B91): yopiq natija daftarga muddatdan keyin tushadi (RevealScheduler)
        if (!sealed) {
            reviewService.recordFromQuiz(profile.getId(), reviews);
        }
        if (xpEarned > 0 && target instanceof Scope.FilmScope f) {
            filmWatchService.markQuizXpAwarded(profile.getId(), f.film().getId());
        }
        var unlocked = avatarService.newlyUnlocked(statsBefore, avatarService.statsOf(profile));
        // Halol nazorat (B91): yopiq natijada yutuq qo'ng'iroqchasi yo'q — «Xatosiz test» yutug'i
        // muddatdan oldin 100 % ni oshkor qilardi (yutuqlar keyingi faollikda chiqadi)
        if (notifications != null && !sealed) {
            notifications.notifyNewAchievements(profile, achievementsBefore);
        }
        return new SubmitResult(score, answers.size(), xpEarned, profile.getXp(),
                profile.getStreakDays(), firstAttempt, reviews, unlocked,
                recordBeaten, bestBefore, bestStreak, streakBonus,
                activity.touch().shieldUsed(), profile.getStreakShields(), activity.touch().milestone(),
                shieldGranted);
    }

    /** Xatosiz test uchun qalqon berishga kerak bo'lgan eng kam har xil savol. */
    static final int MIN_SHIELD_QUESTIONS = 3;

    /** Javoblardagi takrorlanmagan savollar soni (id si yo'qlar hisobga olinmaydi). */
    static long distinctQuestions(List<AnswerItem> answers) {
        return answers.stream().map(AnswerItem::questionId).filter(java.util.Objects::nonNull).distinct().count();
    }

    // ============================ «Ikkinchi imkoniyat» (V339) ============================

    /**
     * Dars indeksi haqiqiymi: {@code 0 ≤ indeks < darslar soni}, va hali o'tilmagan dars
     * faqat navbatdagisi bo'lishi mumkin (GET /next qaytargan). O'tilgan darsni takrorlash
     * ruxsat (XP 0). Kartochka ombori yo'q bo'lsa (eski sinovlar) tekshiruv o'tkazilmaydi.
     */
    private void verifyLessonIndex(Scope.LessonScope lesson, Long profileId) {
        if (factCardRepository == null) {
            return;
        }
        List<FactCard> cards = lesson.inner() instanceof Scope.HeroScope h
                ? factCardRepository.findByHeroIdAndVerifiedTrue(h.heroId())
                : factCardRepository.findByEraIdAndVerifiedTrue(((Scope.EraScope) lesson.inner()).eraId());
        int total = LessonService.portions(cards, properties.quiz().lessonCards()).size();
        if (lesson.index() >= total) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Noto'g'ri dars manzili");
        }
        String stored = "lesson:" + lesson.topic() + ":" + lesson.index();
        if (!resultRepository.findByProfileIdAndScope(profileId, stored).isEmpty()) {
            return;
        }
        String prefix = "lesson:" + lesson.topic() + ":";
        int expected = LessonService.position(
                resultRepository.countDistinctScopeStartingWith(profileId, prefix),
                resultRepository.countByProfileIdAndScopeStartingWith(profileId, prefix), total).index();
        if (lesson.index() != expected) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bu dars hali ochilmagan");
        }
    }

    /**
     * Mikro-dars XP qoidasi: XP faqat shu darsning birinchi urinishida (to'liq band);
     * takrorda rekord ham yo'q — dars 3 savoldan iborat, «rekord» bilan XP yig'ib bo'lmaydi.
     */
    static XpOutcome lessonOutcome(boolean alreadyDone, int band) {
        return alreadyDone ? new XpOutcome(0, false, false) : new XpOutcome(band, true, false);
    }

    /**
     * Maslahat bilan to'g'ri topilgan savol XP da yarim og'irlik oladi (B22):
     * {@code round(band × (score − 0.5 × hintedCorrect) / score)}.
     * Masalan, 10 tadan 10 to'g'ri, hammasi maslahat bilan, OSON: round(15 × 0.5) = 8.
     */
    static int hintAdjusted(int band, int score, int hintedCorrect) {
        if (band <= 0 || hintedCorrect <= 0) {
            return band;
        }
        return (int) Math.round(band * (score - 0.5 * hintedCorrect) / Math.max(1, score));
    }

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
        if (target instanceof Scope.Riddle || target instanceof Scope.AssignmentScope) {
            return List.of();
        }
        // Mikro-dars natijasi aynan «lesson:...:{index}» (qiyinlik qo'shimchasiz)
        if (target instanceof Scope.LessonScope || target instanceof Scope.Starter) {
            return resultRepository.findByProfileIdAndScope(profileId, scope);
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
            // Topishmoq, mikro-darslar («lesson:...») va «Kim bu?» (B47, «kimbu:...») mavzuning
            // eng yaxshi natijasiga kirmaydi
            if (r.getTotal() <= 0 || "riddle".equals(r.getScope()) || "starter".equals(r.getScope())
                    || (r.getScope() != null && r.getScope().startsWith("lesson:"))
                    || (r.getScope() != null && r.getScope().startsWith("kimbu:"))
                    // Topshiriq (B57/B91): halol nazorat natijasi muddatgacha oshkor bo'lmasin
                    || (r.getScope() != null && r.getScope().startsWith("assignment:"))) {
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
        // O'yin natijasi faqat /api/games orqali (B73): bu yo'ldan XP yig'ib bo'lmasin
        if (scope != null && scope.startsWith("game:")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "O'yin natijasi /api/games orqali yuboriladi");
        }
        if ("riddle".equals(scope)) {
            return new Scope.Riddle();
        }
        if ("starter".equals(scope)) {
            return new Scope.Starter();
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
        if (scope.startsWith("lesson:")) {
            return resolveLessonScope(scope);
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

    /** «lesson:era:temuriylar:3» → LessonScope; shakl yoki raqam noto'g'ri bo'lsa 400. */
    private Scope resolveLessonScope(String scope) {
        String[] parts = scope.split(":", -1);
        boolean kindOk = parts.length == 4 && ("era".equals(parts[1]) || "hero".equals(parts[1]));
        if (!kindOk || parts[2].isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Noto'g'ri dars manzili");
        }
        int index;
        try {
            index = Integer.parseInt(parts[3]);
        } catch (NumberFormatException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Noto'g'ri dars manzili");
        }
        if (index < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Noto'g'ri dars manzili");
        }
        String topic = parts[1] + ":" + parts[2];
        return new Scope.LessonScope(resolveScope(topic), topic, index);
    }

    private boolean belongs(QuizQuestion question, Scope target) {
        // Mikro-dars savollari mavzu (davr/qahramon) puliga tegishli
        if (target instanceof Scope.LessonScope lesson) {
            return belongs(question, lesson.inner());
        }
        // Topshiriq: faqat o'qituvchi tanlagan savollar
        if (target instanceof Scope.AssignmentScope a) {
            return a.questionIds().contains(question.getId());
        }
        // Kunlik topishmoq butun bankdan tanlanadi; «Birinchi sandiq» (B34) ham — sinf bo'yicha
        // davr serverda tanlanadi, submit esa sinfni bilmaydi (soni va bir martaligi cheklangan)
        if (target instanceof Scope.Riddle || target instanceof Scope.Starter) {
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
        // Topshiriq savollari: XP yo'q, bonus topshiriq bajarilganda beriladi
        if (target instanceof Scope.AssignmentScope) {
            return 0;
        }
        // Kunlik topishmoq (bitta savol) — eski qoida; «Birinchi sandiq» (B34, 3 savol → ≤ 30) ham shunday
        if (target instanceof Scope.Riddle || target instanceof Scope.Starter) {
            return score * properties.quiz().xpPerCorrect();
        }
        // Mikro-dars: har to'g'ri javob uchun qat'iy XP (3 savol → eng ko'pi 15)
        if (target instanceof Scope.LessonScope) {
            return score * properties.quiz().lessonXpPerCorrect();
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
        if (target instanceof Scope.FilmScope || target instanceof Scope.LessonScope
                || target instanceof Scope.AssignmentScope || target instanceof Scope.Starter) {
            return scope;
        }
        return scope + ":" + difficulty.name().toLowerCase();
    }
}
