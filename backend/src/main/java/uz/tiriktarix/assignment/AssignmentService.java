package uz.tiriktarix.assignment;

import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Predicate;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.assignment.ClassroomAssignment.Kind;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.chat.Conversation;
import uz.tiriktarix.chat.ConversationRepository;
import uz.tiriktarix.classroom.ClassroomService;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmWatch;
import uz.tiriktarix.film.FilmWatchRepository;
import uz.tiriktarix.game.GameRound;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.notification.Notification;
import uz.tiriktarix.notification.NotificationMessages;
import uz.tiriktarix.notification.NotificationService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.quiz.QuizAnswer;
import uz.tiriktarix.quiz.QuizAnswerRepository;
import uz.tiriktarix.quiz.QuizQuestion;
import uz.tiriktarix.quiz.QuizQuestionRepository;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;
import uz.tiriktarix.quiz.QuizService;

/**
 * O'qituvchi topshiriqlari (B27): muddat, nishon va avtomatik hisob.
 *
 * <p>QOIDA. «Topshirish» tugmasi yo'q: bajarilgani mavjud faktlardan —
 * topshiriq berilgandan ({@code createdAt}) keyingi sinov natijalari, to'liq
 * ko'rilgan film, ajdod bilan suhbat, flesh-kartalar to'plami — har safar
 * qayta hisoblanadi ({@link #evaluate}). Topshiriqdan oldingi natijalar
 * hisobga olinmaydi: «o'tgan oydagi 100 %» bugungi topshiriqni yopmaydi.
 *
 * <p>BONUS. Talab to'liq bajarilganda ({@code DONE_THRESHOLD}) bola uchun bitta
 * {@code assignment_completions} satri yoziladi va bonus XP beriladi: muddatda
 * — to'liq, muddatdan keyin — yarmi. «Kech» talabni bajargan natija vaqtidan
 * aniqlanadi, bola sahifani qachon ochganidan emas. Bonus o'quvchi o'zining
 * ro'yxatini ({@link #mine}) birinchi marta ochganda beriladi — ya'ni ro'yxat
 * so'rovi yon ta'sirga ega (sustroq yechim; yuk oshsa sinovni yuborish
 * ilgagiga ko'chiriladi). DIQQAT: bonus {@code quiz_results} ga yozilmaydi,
 * shu sabab haftalik reyting ({@code xpEarnedSince}) uni ko'rmaydi — bu ataylab:
 * reyting faqat sinovlardan olingan XP ni o'lchaydi.
 *
 * <p>O'YIN (B90). O'yin-topshirig'ida chegara foiz emas, BALLAR YIG'INDISI: topshiriq
 * berilgandan keyin {@code game:{tur}:{davr}} scope'idagi har bir raund ({@code quiz_results}
 * satri) o'z {@code score} ini «kopilka»ga qo'shadi. Xato topshiriqni «yiqitmaydi», faqat
 * sekinlashtiradi: sust o'quvchi ko'proq o'ynab baribir bajaradi. Bajarilgan payt — yig'indi
 * maqsadga ({@link #goalOf}) yetgan raund vaqti; {@code bestScorePct} — maqsadga nisbatan
 * foiz (100 bilan cheklangan).
 *
 * <p>HALOL NAZORAT (B91). Sinov topshirig'ida ({@code QUIZ_ERA}/{@code QUIZ_HERO}) o'qituvchi
 * ikki bayroqni yoqishi mumkin: «javoblar muddatdan keyin» ({@code revealAfterDue}) va «har kimga
 * o'z varianti» ({@code perPupilVariant}). Bunday topshiriq umumiy /testlar da emas, o'z sahifasida
 * ({@code /vazifalar/savollar/{id}}) yechiladi: savollarni server beradi ({@link #variantOf} —
 * deterministik, seed = topshiriq va profil), natija scope'i {@code assignment:{id}}. «Muddatdan
 * keyin» rejimida bitta urinish, muddatgacha natija yashirin ({@link #masked}, {@link #mine}),
 * bonus va xatolar daftari — muddatdan keyin (RevealScheduler).
 */
@Service
public class AssignmentService {

    /** Topshiriq bonusi (XP); kechikkanda yarmi. */
    static final int DEFAULT_BONUS_XP = 20;
    /** Sarlavha uzunligi chegarasi. */
    static final int MAX_TITLE = 120;
    /** O'quvchi ro'yxatiga muddati shuncha kundan oldin tugagan topshiriqlar kirmaydi. */
    static final int MINE_WINDOW_DAYS = 30;
    /** Bir to'plamdagi kartalar soni chegarasi. */
    static final int MAX_CARDS = 500;
    /** «To'plam tugatildi» deb hisoblash uchun eng kam kartalar soni (bitta karta bilan bonus olinmasin). */
    static final int MIN_CARDS = 3;
    /** Bir bola bir to'plamni shuncha daqiqada bir martadan ko'p yoza olmaydi (jadval to'lib ketmasin). */
    static final int CARD_SESSION_COOLDOWN_MINUTES = 2;
    /** Sinfdagi yopilmagan topshiriqlar chegarasi (bonus XP «ko'paytirish» ga qarshi). */
    static final int MAX_OPEN_PER_CLASS = 30;
    /** Bir topshiriqda tanlab beriladigan o'quvchilar chegarasi. */
    static final int MAX_TARGET_PUPILS = 200;
    /** «Shu savollardan topshiriq»: bir topshiriqdagi savollar chegarasi (B57). */
    static final int MAX_QUESTIONS = 20;
    /** QUESTIONS topshirig'ining standart sarlavhasi (o'qituvchi o'zgartirmasa — ikki tilda). */
    static final String QUESTIONS_TITLE_UZ = "Xatolar ustida ish";
    static final String QUESTIONS_TITLE_RU = "Работа над ошибками";
    /** QUESTIONS topshirig'ining scope qiymati — mavzu emas, savollar ro'yxati. */
    static final String QUESTIONS_SCOPE = "questions";
    /** Savollar jadvalidagi ustunlar chegarasi (sinov/film topshirig'ida javoblardan yig'iladi). */
    static final int MAX_GRID_QUESTIONS = 40;
    /** O'yin-topshiriq maqsadi chegarasi (V351 dagi CHECK bilan bir xil). */
    static final int MAX_GOAL_POINTS = 200;
    /** Maqsad ko'rsatilmasa — shuncha «odatiy raund». */
    static final int GAME_DEFAULT_ROUNDS = 3;
    private static final Pattern GAME_SCOPE = Pattern.compile("^game:([a-z-]{2,20}):([A-Za-z0-9_-]{1,80})$");
    /** Halol nazorat (B91): bir variantdagi savollar soni. */
    static final int VARIANT_SIZE = 10;
    /** Puldagi savollar bundan kam bo'lsa variantlar deyarli bir xil — «o'z varianti» rad etiladi. */
    static final int MIN_VARIANT_POOL = 15;
    /** Topshiriq sahifasidagi natija scope'i: assignment:{id}. */
    static final String HONEST_PREFIX = "assignment:";
    /** Topshiriq sahifasi holatlari (B91). */
    static final String SHEET_OPEN = "OPEN";
    static final String SHEET_SUBMITTED = "SUBMITTED";
    static final String SHEET_LOCKED = "LOCKED";
    static final String SHEET_REVEALED = "REVEALED";

    /**
     * Butun sinf uchun BIR martada yuklangan faktlar (jadval/ro'yxat): har bir bola uchun
     * alohida so'rov (N+1) o'rniga. Kalit — profil id (suhbat uchun clientId).
     */
    private record Facts(Map<Long, List<QuizResult>> quizzes, Map<Long, FilmWatch> watches,
                         Map<String, Conversation> talks, Map<Long, CardSession> cards,
                         /** QUESTIONS: bolalarning topshiriq savollariga javoblari va savollar ro'yxati (B57). */
                         Map<Long, List<QuizAnswer>> answers, List<Long> questionIds) {
        Facts(Map<Long, List<QuizResult>> quizzes, Map<Long, FilmWatch> watches,
              Map<String, Conversation> talks, Map<Long, CardSession> cards) {
            this(quizzes, watches, talks, cards, Map.of(), List.of());
        }

        static final Facts EMPTY = new Facts(Map.of(), Map.of(), Map.of(), Map.of());
    }

    private static final Pattern CARD_SCOPE = Pattern.compile("^(era|hero):[A-Za-z0-9_-]{1,80}$");

    /** Bola holati: talab bajarilgan / qisman (past natija) / boshlanmagan. */
    public enum Status {
        DONE_THRESHOLD, DONE, NOT_STARTED
    }

    /**
     * {@code questionIds} (B57) berilsa va {@code kind} bo'sh bo'lsa — topshiriq QUESTIONS turida:
     * mavzu emas, aniq savollar ro'yxati (≤{@value #MAX_QUESTIONS}).
     */
    public record CreateRequest(Kind kind, String scope, String titleUz, OffsetDateTime dueAt,
                                Integer minScore, Integer attempts, List<Long> profileIds,
                                List<Long> questionIds,
                                /** O'yin-topshiriq maqsadi (B90): jami ball, 1..{@value #MAX_GOAL_POINTS}; faqat GAME. */
                                Integer goalPoints,
                                /** Halol nazorat (B91): javoblar muddatdan keyin / har kimga o'z varianti; faqat sinovlar. */
                                Boolean revealAfterDue, Boolean perPupilVariant) {
        /** Halol nazoratsiz shakl (B90). */
        public CreateRequest(Kind kind, String scope, String titleUz, OffsetDateTime dueAt,
                             Integer minScore, Integer attempts, List<Long> profileIds,
                             List<Long> questionIds, Integer goalPoints) {
            this(kind, scope, titleUz, dueAt, minScore, attempts, profileIds, questionIds, goalPoints, null, null);
        }

        /** Savollar ro'yxatisiz shakl (mavzu bo'yicha topshiriq). */
        public CreateRequest(Kind kind, String scope, String titleUz, OffsetDateTime dueAt,
                             Integer minScore, Integer attempts, List<Long> profileIds) {
            this(kind, scope, titleUz, dueAt, minScore, attempts, profileIds, null, null, null, null);
        }

        /** Maqsadsiz shakl (B57 gacha bo'lgan chaqiruvlar). */
        public CreateRequest(Kind kind, String scope, String titleUz, OffsetDateTime dueAt,
                             Integer minScore, Integer attempts, List<Long> profileIds,
                             List<Long> questionIds) {
            this(kind, scope, titleUz, dueAt, minScore, attempts, profileIds, questionIds, null, null, null);
        }
    }

    /** Savollar jadvalidagi ustun: savol matni ikki tilda. */
    public record GridQuestion(Long id, String questionUz, String questionRu) {
    }

    public record GridPupil(Long profileId, String name) {
    }

    /**
     * Ustun × o'quvchi × savol jadvali (B57). {@code cells}: profil → savol → «OK» | «WRONG»;
     * javob bermagan juftlik uchun yozuv yo'q (bo'sh katak).
     */
    public record QuestionGrid(Long assignmentId, List<GridQuestion> questions, List<GridPupil> pupils,
                               Map<Long, Map<Long, String>> cells) {
    }

    /**
     * Sinf ro'yxatidagi topshiriq. {@code targets} — null bo'lsa butun sinf;
     * {@code done} — biror narsa qilganlar, {@code doneWithThreshold} — talabni
     * bajarganlar, {@code notStarted} — hali boshlamaganlar.
     */
    public record AssignmentView(Long id, Kind kind, String scope, String titleUz, String titleRu,
                                 OffsetDateTime dueAt, Integer minScore, Integer attempts, int bonusXp,
                                 OffsetDateTime createdAt, OffsetDateTime closedAt, Integer targets,
                                 int done, int doneWithThreshold, int notStarted, int total,
                                 /** Kirishsiz qisqa havola kodi (V349), masalan K7P3. */
                                 String guestCode,
                                 /** O'yin-topshiriq maqsadi (B90); boshqa turlarda null. */
                                 Integer goalPoints,
                                 /** Halol nazorat (B91); {@code variantPool} — pul hajmi, faqat «o'z varianti» da. */
                                 boolean revealAfterDue, boolean perPupilVariant, Integer variantPool) {
    }

    public record GridRow(Long profileId, String displayName, String firstName, String lastName,
                          Status status, Integer bestScorePct, int attempts,
                          OffsetDateTime completedAt, boolean late,
                          /** O'yin-topshiriq (B90): yig'ilgan ballar; boshqa turlarda null. */
                          Integer points) {
    }

    public record AssignmentGrid(AssignmentView assignment, List<GridRow> rows) {
    }

    /** O'quvchining o'z topshirig'i; {@code href} — to'g'ridan-to'g'ri «Boshlash» manzili. */
    public record MyAssignment(Long id, Kind kind, String scope, String titleUz, String titleRu,
                               OffsetDateTime dueAt, Integer minScore, int bonusXp, Status status,
                               Integer bestScorePct, OffsetDateTime completedAt, boolean late, String href,
                               /** O'yin-topshiriq (B90): yig'ilgan ball va maqsad; boshqa turlarda null. */
                               Integer points, Integer goalPoints,
                               /**
                                * Halol nazorat (B91): {@code answersHidden} — yuborilgan, muddat kelmagan (natija
                                * yashirin); {@code reviewReady} — muddat o'tdi, yuborgan: tahlil ochiq.
                                */
                               boolean revealAfterDue, boolean answersHidden, boolean reviewReady) {
        /** O'yinsiz shakl (B90 gacha). */
        public MyAssignment(Long id, Kind kind, String scope, String titleUz, String titleRu,
                            OffsetDateTime dueAt, Integer minScore, int bonusXp, Status status,
                            Integer bestScorePct, OffsetDateTime completedAt, boolean late, String href) {
            this(id, kind, scope, titleUz, titleRu, dueAt, minScore, bonusXp, status, bestScorePct,
                    completedAt, late, href, null, null);
        }

        /** Halol nazoratsiz shakl (B90). */
        public MyAssignment(Long id, Kind kind, String scope, String titleUz, String titleRu,
                            OffsetDateTime dueAt, Integer minScore, int bonusXp, Status status,
                            Integer bestScorePct, OffsetDateTime completedAt, boolean late, String href,
                            Integer points, Integer goalPoints) {
            this(id, kind, scope, titleUz, titleRu, dueAt, minScore, bonusXp, status, bestScorePct,
                    completedAt, late, href, points, goalPoints, false, false, false);
        }
    }

    /** Ustoz ustasi uchun pul hajmi (B91): {@code size} — variantdagi savollar, {@code min} — «o'z varianti» chegarasi. */
    public record PoolInfo(int pool, int size, int min) {
    }

    /**
     * Topshiriq sahifasi holati (B91): OPEN — yechish mumkin; SUBMITTED — yuborilgan, javoblar yopiq;
     * LOCKED — muddat o'tdi, yubormagan; REVEALED — muddat o'tdi, tahlil tayyor. Savollar faqat OPEN da.
     */
    public record Sheet(Long id, Kind kind, String titleUz, String titleRu, OffsetDateTime dueAt,
                        boolean revealAfterDue, boolean perPupilVariant, String state,
                        List<QuizService.QuestionDto> questions) {
    }

    /** Yuborish shartlari (B91): savollar ro'yxati va «yopiq» belgisi. */
    public record SubmitTicket(List<Long> questionIds, boolean sealed) {
    }

    /** Muddatdan keyingi tahlil (B91): bolaning oxirgi urinishi, javoblar va savollar bir xil tartibda. */
    public record Reveal(ClassroomAssignment assignment, QuizResult result, List<QuizAnswer> answers,
                         List<QuizQuestion> questions) {
    }

    /** Javoblari ochilgan topshiriq (RevealScheduler uchun): yuborganlarning javoblari profil bo'yicha. */
    public record Revealed(Long assignmentId, String titleUz, String titleRu,
                           Map<Long, List<QuizAnswer>> answersByProfile) {
    }

    /**
     * Hisob natijasi: holat, eng yaxshi foiz, urinishlar soni va talab bajarilgan payt.
     * {@code points} — faqat o'yin-topshiriqda (B90) yig'ilgan ballar, boshqalarida null.
     */
    record Progress(Status status, Integer bestPct, int attempts, OffsetDateTime at, Integer points) {
        Progress(Status status, Integer bestPct, int attempts, OffsetDateTime at) {
            this(status, bestPct, attempts, at, null);
        }

        static final Progress NONE = new Progress(Status.NOT_STARTED, null, 0, null);
    }

    private final ClassroomAssignmentRepository assignments;
    private final AssignmentTargetRepository targets;
    private final AssignmentCompletionRepository completions;
    private final CardSessionRepository cardSessions;
    private final ClassroomService classroomService;
    private final LearnerProfileRepository profiles;
    private final QuizResultRepository quizResults;
    private final FilmWatchRepository filmWatches;
    private final ConversationRepository conversations;
    private final HeroRepository heroes;
    private final EraRepository eras;
    private final FilmRepository films;
    /** Qo'ng'iroqcha (B29); eski sinovlar uchun null bo'lishi mumkin — u holda bildirishnoma yozilmaydi. */
    private final NotificationService notifications;
    /** Savollar hisoboti (B57); null bo'lsa (eski sinovlar) QUESTIONS topshirig'i yaratilmaydi. */
    private final AssignmentQuestionRepository assignmentQuestions;
    private final QuizAnswerRepository quizAnswers;
    private final QuizQuestionRepository questionBank;
    private final SecureRandom random = new SecureRandom();

    /** Bildirishnomasiz shakl: faqat sinovlar uchun. */
    public AssignmentService(ClassroomAssignmentRepository assignments, AssignmentTargetRepository targets,
                             AssignmentCompletionRepository completions, CardSessionRepository cardSessions,
                             ClassroomService classroomService, LearnerProfileRepository profiles,
                             QuizResultRepository quizResults, FilmWatchRepository filmWatches,
                             ConversationRepository conversations, HeroRepository heroes,
                             EraRepository eras, FilmRepository films) {
        this(assignments, targets, completions, cardSessions, classroomService, profiles, quizResults,
                filmWatches, conversations, heroes, eras, films, null);
    }

    /** Savollar ro'yxatisiz shakl (bildirishnomali): eski sinovlar uchun. */
    public AssignmentService(ClassroomAssignmentRepository assignments, AssignmentTargetRepository targets,
                             AssignmentCompletionRepository completions, CardSessionRepository cardSessions,
                             ClassroomService classroomService, LearnerProfileRepository profiles,
                             QuizResultRepository quizResults, FilmWatchRepository filmWatches,
                             ConversationRepository conversations, HeroRepository heroes,
                             EraRepository eras, FilmRepository films, NotificationService notifications) {
        this(assignments, targets, completions, cardSessions, classroomService, profiles, quizResults,
                filmWatches, conversations, heroes, eras, films, notifications, null, null, null);
    }

    @Autowired
    public AssignmentService(ClassroomAssignmentRepository assignments, AssignmentTargetRepository targets,
                             AssignmentCompletionRepository completions, CardSessionRepository cardSessions,
                             ClassroomService classroomService, LearnerProfileRepository profiles,
                             QuizResultRepository quizResults, FilmWatchRepository filmWatches,
                             ConversationRepository conversations, HeroRepository heroes,
                             EraRepository eras, FilmRepository films, NotificationService notifications,
                             AssignmentQuestionRepository assignmentQuestions, QuizAnswerRepository quizAnswers,
                             QuizQuestionRepository questionBank) {
        this.assignmentQuestions = assignmentQuestions;
        this.quizAnswers = quizAnswers;
        this.questionBank = questionBank;
        this.assignments = assignments;
        this.targets = targets;
        this.completions = completions;
        this.cardSessions = cardSessions;
        this.classroomService = classroomService;
        this.profiles = profiles;
        this.quizResults = quizResults;
        this.filmWatches = filmWatches;
        this.conversations = conversations;
        this.heroes = heroes;
        this.eras = eras;
        this.films = films;
        this.notifications = notifications;
    }

    // ============================== O'qituvchi ==============================

    @Transactional
    public AssignmentView create(AuthPrincipal teacher, Long classroomId, CreateRequest request) {
        classroomService.ownedClassroom(teacher, classroomId);
        if (request == null) {
            throw bad("Topshiriq turi va mavzusi kerak");
        }
        // «Shu savollardan topshiriq» (B57): tur yozilmagan, lekin savollar ro'yxati bor
        List<Long> questionIds = request.questionIds() == null ? List.of()
                : request.questionIds().stream().filter(i -> i != null).distinct().toList();
        boolean fixedList = request.kind() == Kind.QUESTIONS || (request.kind() == null && !questionIds.isEmpty());
        if (!fixedList && (request.kind() == null || request.scope() == null || request.scope().isBlank())) {
            throw bad("Topshiriq turi va mavzusi kerak");
        }
        Kind kind = fixedList ? Kind.QUESTIONS : request.kind();
        String scope = fixedList ? QUESTIONS_SCOPE : request.scope().trim();
        OffsetDateTime now = OffsetDateTime.now();
        if (request.dueAt() == null || !request.dueAt().isAfter(now)) {
            throw bad("Muddat kelajakda bo'lsin");
        }
        if (fixedList) {
            validateQuestions(questionIds);
        } else {
            validateScope(kind, scope);
        }
        // Bonus XP «ko'paytirib» olinmasin: bir sinfda topshiriqlar soni va bir xil topshiriq takrori cheklangan
        if (assignments.countByClassroomIdAndClosedAtIsNull(classroomId) >= MAX_OPEN_PER_CLASS) {
            throw bad("Sinfda ochiq topshiriqlar " + MAX_OPEN_PER_CLASS + " tadan oshmasin — eskilarini yoping");
        }
        // Savollar ro'yxati har safar boshqacha — takror tekshirilmaydi
        if (!fixedList && assignments.existsByClassroomIdAndKindAndScopeAndClosedAtIsNullAndDueAtAfter(
                classroomId, kind, scope, now)) {
            throw bad("Bu mavzu bo'yicha topshiriq allaqachon bor — muddatini uzaytiring yoki uni yoping");
        }
        if (request.profileIds() != null && request.profileIds().size() > MAX_TARGET_PUPILS) {
            throw bad("Bir topshiriqqa " + MAX_TARGET_PUPILS + " tadan ortiq o'quvchi tanlab bo'lmaydi");
        }

        // Faqat sinovlarda (va filmda) natija talab qilinadi; qolganlarida bajarilgani yetarli
        Integer minScore = kind.hasScore() ? request.minScore() : null;
        if (minScore != null && (minScore < 1 || minScore > 100)) {
            throw bad("Chegara 1–100 % oralig'ida bo'lsin");
        }
        Integer attempts = kind.hasScore() ? request.attempts() : null;
        if (attempts != null && (attempts < 1 || attempts > 20)) {
            throw bad("Urinishlar soni 1–20 bo'lsin");
        }
        // Halol nazorat (B91): faqat davr/ajdod sinovlarida; «o'z varianti» uchun pul yetarli bo'lsin
        boolean reveal = Boolean.TRUE.equals(request.revealAfterDue());
        boolean variant = Boolean.TRUE.equals(request.perPupilVariant());
        if ((reveal || variant) && !kind.isQuiz()) {
            throw bad("Halol nazorat faqat davr va ajdod testlari uchun");
        }
        if (reveal || variant) {
            int pool = poolIds(kind, scope).size();
            if (pool == 0) {
                throw bad("Bu mavzuda savollar yo'q");
            }
            if (variant && pool < MIN_VARIANT_POOL) {
                throw bad("Bu mavzuda savollar kam (" + pool + " ta) — har kimga alohida variant chiqmaydi");
            }
        }
        if (reveal) {
            attempts = 1;   // nazorat — bir urinish
        }
        // O'yin-topshiriq (B90): chegara foiz emas — ballar yig'indisi
        Integer goal = null;
        if (kind == Kind.GAME) {
            goal = request.goalPoints() != null ? request.goalPoints()
                    : GAME_DEFAULT_ROUNDS * roundPoints(gameKindOf(scope).orElseThrow(() -> bad("Mavzu topilmadi")));
            if (goal < 1 || goal > MAX_GOAL_POINTS) {
                throw bad("Maqsad 1–" + MAX_GOAL_POINTS + " ball oralig'ida bo'lsin");
            }
        }

        String defaultUz = fixedList ? QUESTIONS_TITLE_UZ : orElse(classroomService.labelFor(scope, false), scope);
        String typed = request.titleUz() == null ? "" : request.titleUz().trim();
        if (typed.length() > MAX_TITLE) {
            throw bad("Sarlavha " + MAX_TITLE + " belgidan oshmasin");
        }
        // O'qituvchi sarlavhani o'zgartirmagan bo'lsa — ruscha sarlavha ham bor; o'zgartirsa — uning so'zi
        boolean untouched = typed.isEmpty() || typed.equals(defaultUz);
        String titleUz = untouched ? defaultUz : typed;
        String titleRu = untouched ? (fixedList ? QUESTIONS_TITLE_RU : classroomService.labelFor(scope, true)) : null;

        List<LearnerProfile> picked = List.of();
        if (request.profileIds() != null && !request.profileIds().isEmpty()) {
            picked = profiles.findAllById(request.profileIds().stream().distinct().toList()).stream()
                    .filter(p -> classroomId.equals(p.getClassroomId()))
                    .toList();
            if (picked.isEmpty()) {
                throw bad("Tanlangan o'quvchilar bu sinfda topilmadi");
            }
        }

        ClassroomAssignment created = new ClassroomAssignment(classroomId, teacher.userId(),
                kind, scope, titleUz, titleRu, request.dueAt(), minScore, attempts, DEFAULT_BONUS_XP, goal);
        created.setGuestCode(freshGuestCode());
        created.setRevealAfterDue(reveal);
        created.setPerPupilVariant(variant);
        ClassroomAssignment saved = assignments.save(created);
        for (LearnerProfile p : picked) {
            targets.save(new AssignmentTarget(saved.getId(), p.getId()));
        }
        for (int i = 0; i < questionIds.size() && fixedList; i++) {
            assignmentQuestions.save(new AssignmentQuestion(saved.getId(), questionIds.get(i), i));
        }
        List<LearnerProfile> pupils = profiles.findByClassroomIdOrderByXpDesc(classroomId);
        // Qo'ng'iroqcha (B29): nishon tanlangan bo'lsa — faqat ularga, aks holda butun sinfga
        if (notifications != null) {
            List<LearnerProfile> audience = picked.isEmpty() ? pupils : picked;
            notifications.notifyPupils(audience.stream().map(LearnerProfile::getId).toList(),
                    Notification.ASSIGNMENT_NEW, NotificationMessages.assignmentNew(titleUz, titleRu));
        }
        return view(saved, pupils);
    }

    @Transactional(readOnly = true)
    public List<AssignmentView> listForClass(AuthPrincipal teacher, Long classroomId) {
        classroomService.ownedClassroom(teacher, classroomId);
        // O'quvchilar ro'yxati bir marta; har topshiriq uchun faktlar ham bittadan so'rov bilan
        List<LearnerProfile> pupils = profiles.findByClassroomIdOrderByXpDesc(classroomId);
        return assignments.findByClassroomIdOrderByDueAtDesc(classroomId).stream()
                .map(a -> view(a, pupils)).toList();
    }

    @Transactional(readOnly = true)
    public AssignmentGrid grid(AuthPrincipal teacher, Long assignmentId) {
        ClassroomAssignment a = ownedAssignment(teacher, assignmentId);
        Set<Long> only = targetIds(a);
        List<GridRow> rows = rowsOf(a, profiles.findByClassroomIdOrderByXpDesc(a.getClassroomId()), only);
        return new AssignmentGrid(summary(a, rows, only.size()), rows);
    }

    /**
     * Ustun × o'quvchi × savol jadvali (B57). QUESTIONS topshirig'ida ustunlar — tanlangan
     * savollar; sinov/film topshirig'ida — topshiriq berilgandan keyin bolalar javob bergan
     * savollar. Katak: bolaning shu savoldagi ENG OXIRGI javobi (OK | WRONG), javob yo'q — bo'sh.
     * Begona sinf topshirig'i — 404 (ownedAssignment).
     */
    @Transactional(readOnly = true)
    public QuestionGrid questionGrid(AuthPrincipal teacher, Long assignmentId) {
        ClassroomAssignment a = ownedAssignment(teacher, assignmentId);
        Set<Long> only = targetIds(a);
        List<LearnerProfile> shown = profiles.findByClassroomIdOrderByXpDesc(a.getClassroomId()).stream()
                .filter(p -> only.isEmpty() || only.contains(p.getId()))
                .sorted(Comparator.comparing(AssignmentService::pupilName, String.CASE_INSENSITIVE_ORDER))
                .toList();
        List<GridPupil> pupils = shown.stream().map(p -> new GridPupil(p.getId(), pupilName(p))).toList();
        if (quizAnswers == null || questionBank == null || shown.isEmpty()) {
            return new QuestionGrid(a.getId(), List.of(), pupils, Map.of());
        }
        List<Long> ids = shown.stream().map(LearnerProfile::getId).toList();
        OffsetDateTime since = a.getCreatedAt();
        List<Long> fixed = null;
        List<QuizAnswer> answers = switch (a.getKind()) {
            case QUESTIONS -> {
                fixed = questionIdsOf(a.getId());
                yield fixed.isEmpty() ? List.<QuizAnswer>of()
                        : quizAnswers.findByProfileIdInAndQuestionIdInAndAnsweredAtAfter(ids, fixed, since);
            }
            // Halol nazorat (B91): har xil variantlar savol id si bo'yicha bir jadvalga yig'iladi
            case QUIZ_ERA, QUIZ_HERO -> a.isHonest()
                    ? quizAnswers.findByProfileIdInAndScopeAndAnsweredAtAfter(ids, HONEST_PREFIX + a.getId(), since)
                    : quizAnswers.findByProfileIdInAndScopeStartingWithAndAnsweredAtAfter(ids, a.getScope() + ":", since);
            case FILM -> quizAnswers.findByProfileIdInAndScopeAndAnsweredAtAfter(ids, a.getScope(), since);
            // O'yinlar topshiriq bo'yicha quiz_answers yozmaydi (B90)
            case HERO_TALK, CARDS, GAME -> List.<QuizAnswer>of();
        };
        List<Long> columns = fixed != null ? fixed : questionColumns(answers);
        Map<Long, QuizQuestion> bank = columns.isEmpty() ? Map.of()
                : questionBank.findAllById(columns).stream()
                        .collect(Collectors.toMap(QuizQuestion::getId, q -> q, (x, y) -> x));
        List<GridQuestion> questions = columns.stream().map(bank::get).filter(q -> q != null)
                .map(q -> new GridQuestion(q.getId(), q.getQuestionUz(),
                        orElse(q.getQuestionRu(), q.getQuestionUz())))
                .toList();
        return new QuestionGrid(a.getId(), questions, pupils,
                buildCells(answers, questions.stream().map(GridQuestion::id).collect(Collectors.toSet())));
    }

    /** Sinov/film topshirig'ida ustunlar: javob berilgan savollar, birinchi javob tartibida (≤{@value #MAX_GRID_QUESTIONS}). */
    static List<Long> questionColumns(List<QuizAnswer> answers) {
        return answers.stream()
                .sorted(Comparator.comparing(QuizAnswer::getAnsweredAt, Comparator.nullsLast(Comparator.naturalOrder())))
                .map(QuizAnswer::getQuestionId).filter(i -> i != null)
                .distinct().limit(MAX_GRID_QUESTIONS).toList();
    }

    /** Profil → savol → «OK» | «WRONG»: har juftlikning eng oxirgi javobi. Faqat {@code questionIds} dagi savollar. */
    static Map<Long, Map<Long, String>> buildCells(List<QuizAnswer> answers, Set<Long> questionIds) {
        Map<Long, Map<Long, QuizAnswer>> last = new HashMap<>();
        for (QuizAnswer x : answers) {
            if (x.getProfileId() == null || x.getQuestionId() == null || !questionIds.contains(x.getQuestionId())) continue;
            last.computeIfAbsent(x.getProfileId(), k -> new HashMap<>()).merge(x.getQuestionId(), x,
                    (old, now) -> newer(now, old) ? now : old);
        }
        Map<Long, Map<Long, String>> cells = new HashMap<>();
        last.forEach((profile, byQuestion) -> {
            Map<Long, String> row = new HashMap<>();
            byQuestion.forEach((q, x) -> row.put(q, x.isCorrect() ? "OK" : "WRONG"));
            cells.put(profile, row);
        });
        return cells;
    }

    /** {@code a} {@code b} dan keyinmi (vaqti noma'lum — eskiroq hisoblanadi). */
    private static boolean newer(QuizAnswer a, QuizAnswer b) {
        if (a.getAnsweredAt() == null) return false;
        return b.getAnsweredAt() == null || a.getAnsweredAt().isAfter(b.getAnsweredAt());
    }

    private static String pupilName(LearnerProfile p) {
        String real = ((p.getFirstName() == null ? "" : p.getFirstName()) + " "
                + (p.getLastName() == null ? "" : p.getLastName())).trim();
        if (!real.isEmpty()) return real;
        return p.getDisplayName() == null || p.getDisplayName().isBlank() ? "#" + p.getId() : p.getDisplayName();
    }

    /** QUESTIONS topshirig'ining savollari — o'qituvchi tanlagan tartibda. */
    private List<Long> questionIdsOf(Long assignmentId) {
        if (assignmentQuestions == null) return List.of();
        return assignmentQuestions.findByAssignmentIdOrderByPositionAsc(assignmentId).stream()
                .map(AssignmentQuestion::getQuestionId).toList();
    }

    @Transactional
    public AssignmentView extend(AuthPrincipal teacher, Long assignmentId, OffsetDateTime dueAt) {
        ClassroomAssignment a = ownedAssignment(teacher, assignmentId);
        // Halol nazorat (B91): javoblar ochilgach muddatni surish ma'nosiz (to'g'ri javoblar ko'rinib bo'ldi).
        // Muddatning o'ziga qaraymiz, RevealScheduler bayrog'iga emas: tahlil (revealFor) muddat
        // o'tishi bilan ochiladi, bayroq esa 10 daqiqagacha kechikadi.
        if (a.isRevealAfterDue() && (a.getRevealedAt() != null || !a.isSealedAt(OffsetDateTime.now()))) {
            throw bad("Javoblar allaqachon ochilgan — muddatni uzaytirib bo'lmaydi");
        }
        if (dueAt == null || !dueAt.isAfter(OffsetDateTime.now())) {
            throw bad("Muddat kelajakda bo'lsin");
        }
        a.setDueAt(dueAt);
        return view(assignments.save(a), profiles.findByClassroomIdOrderByXpDesc(a.getClassroomId()));
    }

    @Transactional
    public void close(AuthPrincipal teacher, Long assignmentId) {
        ClassroomAssignment a = ownedAssignment(teacher, assignmentId);
        if (a.getClosedAt() == null) {
            a.setClosedAt(OffsetDateTime.now());
            assignments.save(a);
        }
    }

    @Transactional
    public void delete(AuthPrincipal teacher, Long assignmentId) {
        ClassroomAssignment a = ownedAssignment(teacher, assignmentId);
        completions.deleteByAssignmentId(a.getId());
        targets.deleteByAssignmentId(a.getId());
        if (assignmentQuestions != null) {
            assignmentQuestions.deleteByAssignmentId(a.getId());
        }
        assignments.delete(a);
    }

    /** Begona sinf topshirig'i — «yo'q» deb javob beriladi (sinf bilan bir xil siyosat). */
    ClassroomAssignment ownedAssignment(AuthPrincipal teacher, Long assignmentId) {
        ClassroomAssignment a = assignments.findById(assignmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Topshiriq topilmadi"));
        classroomService.ownedClassroom(teacher, a.getClassroomId());
        return a;
    }

    // ======================= Kirishsiz havola (B77) =======================

    /**
     * Yangi topshiriq uchun yagona 4 belgili havola kodi ({@link GuestAssignmentService#randomCode}).
     * 31^4 ≈ 920 ming kombinatsiya; to'qnashuvda qayta tanlanadi (50 urinishgacha).
     */
    String freshGuestCode() {
        for (int attempt = 0; attempt < 50; attempt++) {
            String code = GuestAssignmentService.randomCode(random);
            if (!assignments.existsByGuestCode(code)) {
                return code;
            }
        }
        throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Havola kodi tanlanmadi");
    }

    /**
     * «Xatolar ustida ish» topshirig'ining savollari (tanlangan tartibda) — kirishsiz havola
     * uchun: sinf a'zosi tekshiruvi chaqiruvchida (u yerda hisob yo'q).
     */
    @Transactional(readOnly = true)
    public List<QuizQuestion> fixedQuestions(ClassroomAssignment a) {
        List<Long> ids = a.getKind() == Kind.QUESTIONS ? questionIdsOf(a.getId()) : List.of();
        if (ids.isEmpty() || questionBank == null) {
            return List.of();
        }
        Map<Long, QuizQuestion> byId = questionBank.findAllById(ids).stream()
                .collect(Collectors.toMap(QuizQuestion::getId, q -> q, (x, y) -> x));
        return ids.stream().map(byId::get).filter(Objects::nonNull).toList();
    }

    /**
     * Mehmon natijasi o'qituvchi tomonidan ro'yxatdagi bolaga bog'langanda topshiriqqa yoziladi.
     *
     * <p>Topshiriq bajarilishi odatda faktlardan hisoblanadi, lekin mehmon natijasi bolaning
     * profilida yo'q (u anonim profilda). Shuning uchun talab bajarilgan bo'lsa ({@code minScore};
     * savollar ro'yxatida chegara yo'q bo'lsa 100 %) bajarilish satri yoziladi — BONUS XPSIZ:
     * mehmon XP sini allaqachon anonim profilida olgan. Chegaradan past natija jadvalga
     * tushmaydi (faqat to'liq bajarilish yoziladi — {@link AssignmentCompletion}). Bola o'zi
     * topshiriqni allaqachon bajargan bo'lsa ham hech narsa yozilmaydi (bonusi {@link #mine} da).
     *
     * @return jadvalga yozildimi
     */
    @Transactional
    public boolean recordResult(LearnerProfile pupil, ClassroomAssignment a, int score, int total,
                                OffsetDateTime at) {
        if (total <= 0 || !a.getKind().hasScore()) {
            return false;
        }
        int pct = (int) Math.round(100.0 * score / total);
        int needed = a.getMinScore() != null ? a.getMinScore() : a.getKind() == Kind.QUESTIONS ? 100 : 0;
        if (pct < needed) {
            return false;
        }
        if (evaluate(a, pupil).status() == Status.DONE_THRESHOLD) {
            return false;
        }
        OffsetDateTime when = at == null ? OffsetDateTime.now() : at;
        return completions.insertIfAbsent(a.getId(), pupil.getId(), when, pct,
                when.isAfter(a.getDueAt()), 0) > 0;
    }

    // =============================== O'quvchi ===============================

    /**
     * O'quvchining topshiriqlari. YON TA'SIR: hali yozilmagan, lekin bajarilgan
     * topshiriq uchun bajarilish satri yoziladi va bonus XP beriladi (bir marta).
     * Muddati {@value #MINE_WINDOW_DAYS} kundan oldin tugagan topshiriqlar ro'yxatga kirmaydi.
     */
    @Transactional
    public List<MyAssignment> mine(AuthPrincipal pupil) {
        LearnerProfile p = profiles.findByClientId(pupil.clientId()).orElse(null);
        if (p == null || p.getClassroomId() == null) {
            return List.of();
        }
        OffsetDateTime now = OffsetDateTime.now();
        List<ClassroomAssignment> open = assignments.findByClassroomIdAndClosedAtIsNull(p.getClassroomId())
                .stream().filter(a -> a.getDueAt().isAfter(now.minusDays(MINE_WINDOW_DAYS))).toList();
        if (open.isEmpty()) {
            return List.of();
        }
        Map<Long, Set<Long>> targeted = new HashMap<>();
        for (AssignmentTarget t : targets.findByAssignmentIdIn(open.stream().map(ClassroomAssignment::getId).toList())) {
            targeted.computeIfAbsent(t.getAssignmentId(), k -> new HashSet<>()).add(t.getProfileId());
        }
        Map<Long, AssignmentCompletion> done = completions.findByProfileId(p.getId()).stream()
                .collect(Collectors.toMap(AssignmentCompletion::getAssignmentId, c -> c, (x, y) -> x));

        List<MyAssignment> out = new ArrayList<>();
        for (ClassroomAssignment a : open) {
            Set<Long> only = targeted.get(a.getId());
            if (only != null && !only.contains(p.getId())) continue;

            if (a.isSealedAt(now)) {
                Progress pr = evaluate(a, p);
                boolean sent = pr.status() != Status.NOT_STARTED;
                // Halol nazorat (B91): natija yashirin — bonus va bajarilish satri faqat muddatdan keyin
                out.add(mineView(a, sent ? Status.DONE : Status.NOT_STARTED, null, null, false, null, sent, false));
                continue;
            }
            AssignmentCompletion c = done.get(a.getId());
            if (c != null) {
                // O'yin: bajarilgandan keyin ham ballar yig'ilaveradi — ko'rsatish uchun qayta hisob (bitta so'rov)
                Integer points = a.getKind() == Kind.GAME ? evaluate(a, p).points() : null;
                out.add(mineView(a, Status.DONE_THRESHOLD, c.getBestScorePct(), c.getCompletedAt(), c.isLate(), points,
                        false, a.isRevealAfterDue()));
                continue;
            }
            Progress pr = evaluate(a, p);
            if (pr.status() == Status.DONE_THRESHOLD) {
                OffsetDateTime at = pr.at() == null ? now : pr.at();
                boolean late = at.isAfter(a.getDueAt());
                int bonus = late ? a.getBonusXp() / 2 : a.getBonusXp();
                // 1 — yangi satr; 0 — parallel so'rov allaqachon yozgan (bonus ikki marta berilmaydi)
                int inserted = completions.insertIfAbsent(a.getId(), p.getId(), at, pr.bestPct(), late, bonus);
                if (inserted > 0 && bonus > 0) {
                    // XP to'g'ridan-to'g'ri: recordActivity seriyani ham «bugun faol» deb hisoblardi,
                    // holbuki bola sinovni oldin yechgan
                    p.addXp(bonus);
                    profiles.save(p);
                }
                out.add(mineView(a, Status.DONE_THRESHOLD, pr.bestPct(), at, late, pr.points(),
                        false, a.isRevealAfterDue()));
            } else {
                out.add(mineView(a, pr.status(), pr.bestPct(), null, false, pr.points(),
                        false, a.isRevealAfterDue() && pr.status() != Status.NOT_STARTED));
            }
        }
        return out;
    }

    /**
     * QUESTIONS topshirig'ining savollari — faqat shu sinf o'quvchisiga va (ko'rsatilgan bo'lsa)
     * nishonlangan bolaga; yopilgan yoki boshqa turdagi topshiriq «yo'q» deb javob beradi.
     * Savollar o'qituvchi tanlagan tartibda.
     */
    @Transactional(readOnly = true)
    public List<QuizQuestion> pupilQuestions(AuthPrincipal pupil, Long assignmentId) {
        LearnerProfile p = pupilProfile(pupil);
        ClassroomAssignment a = assignments.findById(assignmentId).orElse(null);
        boolean allowed = a != null && (a.getKind() == Kind.QUESTIONS || a.isHonest()) && a.getClosedAt() == null
                && reaches(a, p);
        List<QuizQuestion> questions = allowed ? questionsFor(a, p) : List.of();
        if (questions.isEmpty()) {
            throw notFound("Topshiriq topilmadi");
        }
        return questions;
    }

    /**
     * Bolaning savollari: QUESTIONS — o'qituvchi tanlagan tartibda; halol nazorat (B91) — puldan
     * deterministik variant (o'z varianti bo'lmasa butun sinfga bitta, lekin baribir qat'iy to'plam).
     */
    private List<QuizQuestion> questionsFor(ClassroomAssignment a, LearnerProfile p) {
        if (questionBank == null) return List.of();
        List<Long> ids = a.getKind() == Kind.QUESTIONS ? questionIdsOf(a.getId())
                : a.isHonest() ? variantOf(a.getId(), a.isPerPupilVariant() ? p.getId() : 0L,
                        poolIds(a.getKind(), a.getScope()), VARIANT_SIZE)
                : List.of();
        if (ids.isEmpty()) return List.of();
        Map<Long, QuizQuestion> byId = questionBank.findAllById(ids).stream()
                .collect(Collectors.toMap(QuizQuestion::getId, q -> q, (x, y) -> x));
        return ids.stream().map(byId::get).filter(Objects::nonNull).toList();
    }

    /** Topshiriq shu bolaga tegishlimi: o'z sinfi va (ko'rsatilgan bo'lsa) nishonlar ichida. */
    private boolean reaches(ClassroomAssignment a, LearnerProfile p) {
        if (p.getClassroomId() == null || !p.getClassroomId().equals(a.getClassroomId())) return false;
        Set<Long> only = targetIds(a);
        return only.isEmpty() || only.contains(p.getId());
    }

    private LearnerProfile pupilProfile(AuthPrincipal pupil) {
        return profiles.findByClientId(pupil.clientId())
                .orElseThrow(() -> notFound("Topshiriq topilmadi"));
    }

    // ======================= Halol nazorat (B91) =======================

    /** Deterministik variant: pul id lari mix(id ^ seed) bo'yicha tartiblanadi, birinchi {@code size} tasi. */
    static List<Long> variantOf(long assignmentId, long profileId, Collection<Long> poolIds, int size) {
        long seed = QuizService.mix(assignmentId * 0x9E3779B97F4A7C15L ^ profileId);
        return poolIds.stream().filter(Objects::nonNull).distinct()
                .sorted(Comparator.comparingLong((Long id) -> QuizService.mix(id ^ seed)).thenComparingLong(Long::longValue))
                .limit(size).toList();
    }

    /** Token = muhr × {@value #TOKEN_BASE} + (tartib raqami + 1). Variant {@value #VARIANT_SIZE} dan oshmaydi. */
    static final long TOKEN_BASE = 100;

    /**
     * Varaqdagi savol tokeni (B91): bank id si o'rniga variant ichidagi tartib raqami va variant
     * muhri. Muhr butun ro'yxatdan hisoblanadi — varaq berilgandan keyin pul o'zgarsa (savol
     * qo'shildi/o'chirildi), eski tokenlar boshqa savolga «jim» bog'lanmaydi: 409.
     */
    static long questionToken(long assignmentId, List<Long> ids, int index) {
        return variantStamp(assignmentId, ids) * TOKEN_BASE + index + 1;
    }

    private static long variantStamp(long assignmentId, List<Long> ids) {
        long h = QuizService.mix(assignmentId);
        for (Long id : ids) {
            h = QuizService.mix(h ^ (id == null ? 0L : id));
        }
        return Math.floorMod(h, 10_000L);
    }

    private static List<QuizService.QuestionDto> tokenized(long assignmentId, List<QuizQuestion> qs) {
        List<Long> ids = qs.stream().map(QuizQuestion::getId).toList();
        List<QuizService.QuestionDto> out = new ArrayList<>(qs.size());
        for (int i = 0; i < qs.size(); i++) {
            QuizQuestion q = qs.get(i);
            out.add(new QuizService.QuestionDto(questionToken(assignmentId, ids, i), q.getQuestionUz(), q.getOptions(),
                    q.getQuestionRu(), q.getOptionsRu()));
        }
        return out;
    }

    /**
     * Yopiq nazorat javoblaridagi tokenlarni bank id lariga qaytaradi ({@link #tokenized} ning teskarisi).
     * Muhr mos kelmasa — varaq eskirgan (pul o'zgargan yoki eski sahifa): 409, bola sahifani yangilaydi.
     */
    static List<QuizService.AnswerItem> fromTokens(long assignmentId, List<Long> ids,
                                                   List<QuizService.AnswerItem> answers) {
        long stamp = variantStamp(assignmentId, ids);
        List<QuizService.AnswerItem> out = new ArrayList<>(answers.size());
        for (QuizService.AnswerItem a : answers) {
            if (a == null || a.questionId() == null) {
                throw bad("Savol takrorlangan yoki bo'sh");
            }
            long token = a.questionId();
            long index = Math.floorMod(token, TOKEN_BASE) - 1;
            if (Math.floorDiv(token, TOKEN_BASE) != stamp || index < 0 || index >= ids.size()) {
                throw conflict("Savollar yangilandi — sahifani yangilang");
            }
            out.add(new QuizService.AnswerItem(ids.get((int) index), a.chosenIndex(), a.hintUsed()));
        }
        return out;
    }

    /** Javoblar yopiq bo'lsa natija yashiriladi: ball, tahlil, qalqon, jihoz — 0/bo'sh. */
    static QuizService.SubmitResult masked(QuizService.SubmitResult r) {
        return new QuizService.SubmitResult(0, r.total(), 0, r.totalXp(), r.streakDays(), false, List.of(), List.of(),
                false, null, 0, 0, r.shieldUsed(), r.streakShields(), r.milestone(), false);
    }

    /** Mavzu puli (savol id lari o'sish tartibida): davr — findByEraId, ajdod — findByHeroId. */
    private List<Long> poolIds(Kind kind, String scope) {
        if (questionBank == null || scope == null) return List.of();
        List<QuizQuestion> pool;
        if (kind == Kind.QUIZ_ERA && scope.startsWith("era:")) {
            pool = eras.findByCode(scope.substring("era:".length()))
                    .map(e -> questionBank.findByEraId(e.getId())).orElse(List.of());
        } else if (kind == Kind.QUIZ_HERO && scope.startsWith("hero:")) {
            pool = heroes.findBySlug(scope.substring("hero:".length()))
                    .map(h -> questionBank.findByHeroId(h.getId())).orElse(List.of());
        } else {
            return List.of();
        }
        return pool.stream().map(QuizQuestion::getId).filter(Objects::nonNull).distinct().sorted().toList();
    }

    /** O'qituvchi ustasi uchun: mavzu pulida nechta savol (B91). Noma'lum prefiks — 400. */
    @Transactional(readOnly = true)
    public PoolInfo poolInfo(String scope) {
        String s = scope == null ? "" : scope.trim();
        Kind kind = s.startsWith("era:") ? Kind.QUIZ_ERA : s.startsWith("hero:") ? Kind.QUIZ_HERO : null;
        if (kind == null) {
            throw bad("Mavzu topilmadi");
        }
        int pool = poolIds(kind, s).size();
        return new PoolInfo(pool, Math.min(VARIANT_SIZE, pool), MIN_VARIANT_POOL);
    }

    /** Bola shu topshiriq sahifasida natija yuborganmi (scope assignment:{id}). */
    private boolean submitted(LearnerProfile p, ClassroomAssignment a) {
        return quizResults.existsByProfileIdAndScopeAndCreatedAtAfter(p.getId(), HONEST_PREFIX + a.getId(),
                a.getCreatedAt().minusSeconds(1));
    }

    /**
     * Topshiriq sahifasi (B91). Kirish — {@link #pupilQuestions} dagi kabi; yopilgan topshiriq faqat
     * javoblari ochilgan bo'lsa ko'rinadi (bildirishnoma havolasi bo'sh sahifaga olib bormasin).
     */
    @Transactional(readOnly = true)
    public Sheet sheet(AuthPrincipal pupil, Long id) {
        LearnerProfile p = pupilProfile(pupil);
        OffsetDateTime now = OffsetDateTime.now();
        ClassroomAssignment a = assignments.findById(id).orElse(null);
        boolean allowed = a != null && (a.getKind() == Kind.QUESTIONS || a.isHonest())
                && (a.getClosedAt() == null || (a.isRevealAfterDue() && !a.isSealedAt(now)))
                && reaches(a, p);
        if (!allowed) {
            throw notFound("Topshiriq topilmadi");
        }
        String state = SHEET_OPEN;
        if (a.isRevealAfterDue()) {
            boolean sent = submitted(p, a);
            state = a.isSealedAt(now) ? (sent ? SHEET_SUBMITTED : SHEET_OPEN) : (sent ? SHEET_REVEALED : SHEET_LOCKED);
        }
        List<QuizService.QuestionDto> questions = List.of();
        if (SHEET_OPEN.equals(state)) {
            if (a.getClosedAt() != null) {
                throw notFound("Topshiriq topilmadi");
            }
            List<QuizQuestion> qs = questionsFor(a, p);
            if (qs.isEmpty()) {
                throw notFound("Topshiriq topilmadi");
            }
            // «Muddatdan keyin» nazoratida bank id lari berilmaydi: aks holda ochiq /api/quiz/check
            // orqali har savolning to'g'ri javobini muddatgacha bilib olish mumkin edi (yashirin token)
            questions = a.isRevealAfterDue() ? tokenized(a.getId(), qs)
                    : qs.stream().map(QuizService.QuestionDto::from).toList();
        }
        return new Sheet(a.getId(), a.getKind(), a.getTitleUz(), a.getTitleRu(), a.getDueAt(),
                a.isRevealAfterDue(), a.isPerPupilVariant(), state, questions);
    }

    /**
     * Yuborishdan oldingi tekshiruv (B91): halol nazoratda barcha savollarga javob (qisman yuborib
     * «1 ta ma'lum savol — 100 %» olinmasin); «muddatdan keyin» rejimida — bitta urinish va muddatgacha.
     */
    @Transactional(readOnly = true)
    public SubmitTicket ticket(AuthPrincipal pupil, Long id, int answers) {
        List<Long> ids = pupilQuestions(pupil, id).stream().map(QuizQuestion::getId).toList();
        ClassroomAssignment a = assignments.findById(id).orElseThrow(() -> notFound("Topshiriq topilmadi"));
        OffsetDateTime now = OffsetDateTime.now();
        if (a.isHonest() && answers != ids.size()) {
            throw bad("Barcha savollarga javob yuboring");
        }
        if (a.isRevealAfterDue()) {
            if (!now.isBefore(a.getDueAt())) {
                throw conflict("Muddat tugadi — nazorat yopildi");
            }
            if (submitted(pupilProfile(pupil), a)) {
                throw conflict("Javoblar allaqachon yuborilgan");
            }
        }
        return new SubmitTicket(ids, a.isSealedAt(now));
    }

    /**
     * Muddatdan keyingi tahlil (B91): bolaning oxirgi urinishi. Yopilgan topshiriq ham — yopish
     * tahlilni yashirmaydi. Muddatgacha — 409, natija yo'q — 404.
     */
    @Transactional(readOnly = true)
    public Reveal revealFor(AuthPrincipal pupil, Long id) {
        LearnerProfile p = pupilProfile(pupil);
        ClassroomAssignment a = assignments.findById(id).orElse(null);
        if (a == null || !a.isRevealAfterDue() || !a.isHonest() || !reaches(a, p)) {
            throw notFound("Topshiriq topilmadi");
        }
        if (a.isSealedAt(OffsetDateTime.now())) {
            throw conflict("Javoblar muddat tugagach ochiladi");
        }
        QuizResult result = quizResults.findByProfileIdAndScopeAndCreatedAtAfter(p.getId(), HONEST_PREFIX + id,
                        a.getCreatedAt().minusSeconds(1)).stream()
                .max(Comparator.comparing(QuizResult::getCreatedAt, Comparator.nullsFirst(Comparator.naturalOrder()))
                        .thenComparing(QuizResult::getId, Comparator.nullsFirst(Comparator.naturalOrder())))
                .orElseThrow(() -> notFound("Natija topilmadi"));
        List<QuizAnswer> answers = quizAnswers == null ? List.of()
                : quizAnswers.findByResultId(result.getId()).stream()
                        .sorted(Comparator.comparing(QuizAnswer::getId, Comparator.nullsLast(Comparator.naturalOrder())))
                        .toList();
        List<Long> order = answers.stream().map(QuizAnswer::getQuestionId).filter(Objects::nonNull).distinct().toList();
        Map<Long, QuizQuestion> byId = order.isEmpty() || questionBank == null ? Map.of()
                : questionBank.findAllById(order).stream()
                        .collect(Collectors.toMap(QuizQuestion::getId, q -> q, (x, y) -> x));
        List<QuizAnswer> known = answers.stream().filter(x -> byId.containsKey(x.getQuestionId())).toList();
        List<QuizQuestion> questions = known.stream().map(x -> byId.get(x.getQuestionId())).toList();
        return new Reveal(a, result, known, questions);
    }

    /**
     * Muddati kelgan «muddatdan keyin» topshiriqlarini ochilgan deb belgilaydi va yuborganlarning
     * javoblarini qaytaradi (B91). {@code revealed_at} qo'yilgani uchun takroriy chaqiruv hech narsa
     * qaytarmaydi — bildirishnoma va xatolar daftari bir marta.
     */
    @Transactional
    public List<Revealed> claimReveals(OffsetDateTime now) {
        List<Revealed> out = new ArrayList<>();
        for (Long id : dueRevealIds(now)) {
            claimReveal(id, now).ifPresent(out::add);
        }
        return out;
    }

    /** Ochilishi kerak bo'lgan (muddati kelgan, hali ochilmagan) topshiriqlar id lari. */
    @Transactional(readOnly = true)
    public List<Long> dueRevealIds(OffsetDateTime now) {
        return assignments.findByRevealAfterDueTrueAndRevealedAtIsNullAndDueAtLessThanEqual(now).stream()
                .map(ClassroomAssignment::getId).toList();
    }

    /**
     * Bitta topshiriqni ochadi ({@code revealed_at}) va yuborganlarning javoblarini qaytaradi.
     * Chaqiruvchi (RevealScheduler) daftar va bildirishnomani SHU tranzaksiyada yozadi — biror
     * qadam yiqilsa, belgi ham qaytadi va keyingi ishga tushishda qayta uriniladi.
     * Allaqachon ochilgan yoki muddati kelmagan — bo'sh.
     */
    @Transactional
    public Optional<Revealed> claimReveal(Long id, OffsetDateTime now) {
        ClassroomAssignment a = assignments.findById(id).orElse(null);
        if (a == null || !a.isRevealAfterDue() || a.getRevealedAt() != null || a.getDueAt() == null
                || a.getDueAt().isAfter(now)) {
            return Optional.empty();
        }
        a.setRevealedAt(now);
        assignments.save(a);
        Set<Long> only = targetIds(a);
        List<Long> audience = only.isEmpty()
                ? profiles.findByClassroomIdOrderByXpDesc(a.getClassroomId()).stream().map(LearnerProfile::getId).toList()
                : List.copyOf(only);
        Map<Long, List<QuizAnswer>> byProfile = audience.isEmpty() || quizAnswers == null ? Map.of()
                : quizAnswers.findByProfileIdInAndScopeAndAnsweredAtAfter(audience, HONEST_PREFIX + a.getId(),
                                a.getCreatedAt()).stream()
                        .filter(x -> x.getProfileId() != null)
                        .collect(Collectors.groupingBy(QuizAnswer::getProfileId, LinkedHashMap::new,
                                Collectors.toList()));
        return Optional.of(new Revealed(a.getId(), a.getTitleUz(), a.getTitleRu(), byProfile));
    }

    /** Flesh-kartalar to'plami tugatilgani (CARDS topshirig'i uchun fakt). */
    @Transactional
    public void recordCardSession(AuthPrincipal pupil, String scope, int cards) {
        String s = scope == null ? "" : scope.trim();
        if (!CARD_SCOPE.matcher(s).matches()) {
            throw bad("Noma'lum kartalar to'plami");
        }
        if (cards < MIN_CARDS || cards > MAX_CARDS) {
            throw bad("Kartalar soni noto'g'ri");
        }
        LearnerProfile p = profiles.findByClientId(pupil.clientId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profil topilmadi"));
        // Spam: bir bola bir to'plamni ketma-ket yozolmaydi (oldingi yozuv fakt sifatida yetarli)
        OffsetDateTime recent = OffsetDateTime.now().minusMinutes(CARD_SESSION_COOLDOWN_MINUTES);
        boolean tooSoon = cardSessions.findFirstByProfileIdAndScopeOrderByCreatedAtDesc(p.getId(), s)
                .map(c -> c.getCreatedAt() != null && c.getCreatedAt().isAfter(recent)).orElse(false);
        if (tooSoon) {
            return;
        }
        cardSessions.save(new CardSession(p.getId(), s, cards));
    }

    // ====================== Tungi bildirishnomalar (B29) ======================

    /**
     * Muddati {@code [from, to)} oralig'ida bo'lgan yopilmagan topshiriq va uni hali
     * bajarmaganlar. «Bajarmagan» — jadvaldagi holat bilan bir xil hisob ({@link #rowsOf}):
     * bajarilish satri hali yozilmagan, lekin natijasi bor bola «bajarmagan» hisoblanmaydi.
     */
    @Transactional(readOnly = true)
    public List<Pending> pendingDueBetween(OffsetDateTime from, OffsetDateTime to) {
        List<Pending> out = new ArrayList<>();
        for (ClassroomAssignment a : assignments.findByClosedAtIsNullAndDueAtGreaterThanEqualAndDueAtLessThan(from, to)) {
            List<LearnerProfile> pupils = profiles.findByClassroomIdOrderByXpDesc(a.getClassroomId());
            // Halol nazorat (B91): yuborgan bola «bajarmagan» emas — aks holda eslatma natijani oshkor qilardi
            List<Long> pending = rowsOf(a, pupils, targetIds(a)).stream()
                    .filter(r -> a.isRevealAfterDue() ? r.status() == Status.NOT_STARTED
                            : r.status() != Status.DONE_THRESHOLD)
                    .map(GridRow::profileId).toList();
            out.add(new Pending(a.getId(), a.getClassroomId(), a.getTeacherUserId(), a.getTitleUz(), a.getTitleRu(), pending));
        }
        return out;
    }

    /** Bir topshiriq va uni bajarmagan o'quvchilar (profil id lari). */
    public record Pending(Long assignmentId, Long classroomId, Long teacherUserId, String titleUz, String titleRu,
                          List<Long> profileIds) {
    }

    // ============================== Hisoblash ==============================

    /**
     * Bola topshiriqni bajargani — faqat faktlardan, hech narsa yozmaydi.
     * Barcha faktlar {@code a.createdAt} dan keyin bo'lishi shart.
     */
    Progress evaluate(ClassroomAssignment a, LearnerProfile p) {
        return evaluate(a, p, null);
    }

    /**
     * {@code facts == null} — faktlar shu bola uchun alohida so'raladi (o'quvchi ro'yxati);
     * aks holda butun sinf uchun oldindan yuklangan {@link Facts} dan olinadi (jadval).
     */
    private Progress evaluate(ClassroomAssignment a, LearnerProfile p, Facts facts) {
        OffsetDateTime since = a.getCreatedAt();
        return switch (a.getKind()) {
            case QUIZ_ERA, QUIZ_HERO -> fromQuizzes(a, facts != null
                    ? facts.quizzes().getOrDefault(p.getId(), List.of())
                    // Halol nazorat (B91): faqat topshiriq sahifasidagi natija (aniq scope)
                    : a.isHonest()
                    ? quizResults.findByProfileIdAndScopeAndCreatedAtAfter(p.getId(), HONEST_PREFIX + a.getId(), since)
                    : quizResults.findByProfileIdAndScopeStartingWithAndCreatedAtAfter(
                            p.getId(), a.getScope() + ":", since));
            case FILM -> film(a, p, facts);
            case HERO_TALK -> heroTalk(a, p, facts);
            case CARDS -> (facts != null
                    ? Optional.ofNullable(facts.cards().get(p.getId()))
                    : cardSessions.findFirstByProfileIdAndScopeAndCreatedAtAfterOrderByCreatedAtAsc(
                            p.getId(), a.getScope(), since))
                    .map(c -> new Progress(Status.DONE_THRESHOLD, null, 1, c.getCreatedAt()))
                    .orElse(Progress.NONE);
            case QUESTIONS -> questions(a, p, facts);
            // Aniq scope (QUIZ_ERA dagi kabi prefiks emas): o'yinlarda qiyinlik qo'shimchasi yo'q
            case GAME -> fromGame(a, facts != null
                    ? facts.quizzes().getOrDefault(p.getId(), List.of())
                    : quizResults.findByProfileIdAndScopeAndCreatedAtAfter(p.getId(), a.getScope(), since));
        };
    }

    /** Savollar ro'yxati: har savolning eng oxirgi javobi to'g'ri bo'lsa — hisobga olinadi (B57). */
    private Progress questions(ClassroomAssignment a, LearnerProfile p, Facts facts) {
        List<Long> ids = facts != null ? facts.questionIds() : questionIdsOf(a.getId());
        if (ids.isEmpty()) return Progress.NONE;
        List<QuizAnswer> mine = facts != null
                ? facts.answers().getOrDefault(p.getId(), List.of())
                : quizAnswers == null ? List.of()
                        : quizAnswers.findByProfileIdAndQuestionIdInAndAnsweredAtAfter(p.getId(), ids, a.getCreatedAt());
        return fromAnswers(a, ids, mine);
    }

    /**
     * Bola javoblaridan holat: foiz = eng oxirgi javobi to'g'ri savollar ulushi; talab —
     * chegara (belgilanmasa 100 %). Bajarilgan payt — talabni yopgan javob vaqti.
     */
    static Progress fromAnswers(ClassroomAssignment a, List<Long> questionIds, List<QuizAnswer> answers) {
        if (answers.isEmpty() || questionIds.isEmpty()) return Progress.NONE;
        Map<Long, QuizAnswer> last = new HashMap<>();
        for (QuizAnswer x : answers) {
            if (x.getQuestionId() == null || !questionIds.contains(x.getQuestionId())) continue;
            last.merge(x.getQuestionId(), x, (old, now) -> newer(now, old) ? now : old);
        }
        if (last.isEmpty()) return Progress.NONE;
        List<QuizAnswer> right = last.values().stream().filter(QuizAnswer::isCorrect).toList();
        int pct = (int) Math.round(100.0 * right.size() / questionIds.size());
        int needed = a.getMinScore() == null ? 100 : a.getMinScore();
        Comparator<OffsetDateTime> byTime = Comparator.nullsFirst(Comparator.naturalOrder());
        if (pct >= needed) {
            OffsetDateTime at = right.stream().map(QuizAnswer::getAnsweredAt).max(byTime).orElse(null);
            return new Progress(Status.DONE_THRESHOLD, pct, answers.size(), at);
        }
        OffsetDateTime at = answers.stream().map(QuizAnswer::getAnsweredAt).max(byTime).orElse(null);
        return new Progress(Status.DONE, pct, answers.size(), at);
    }

    /** Topshiriq faktlarini butun sinf uchun bir martada yuklaydi (har tur uchun 1–2 so'rov). */
    private Facts loadFacts(ClassroomAssignment a, List<LearnerProfile> pupils) {
        if (pupils.isEmpty()) return Facts.EMPTY;
        List<Long> ids = pupils.stream().map(LearnerProfile::getId).toList();
        OffsetDateTime since = a.getCreatedAt();
        switch (a.getKind()) {
            case QUIZ_ERA, QUIZ_HERO -> {
                return new Facts(groupByProfile(a.isHonest()
                        ? quizResults.findByProfileIdInAndScopeAndCreatedAtAfter(ids, HONEST_PREFIX + a.getId(), since)
                        : quizResults.findByProfileIdInAndScopeStartingWithAndCreatedAtAfter(ids, a.getScope() + ":", since)),
                        Map.of(), Map.of(), Map.of());
            }
            case FILM -> {
                Long filmId = filmId(a.getScope());
                if (filmId == null) return Facts.EMPTY;
                Map<Long, FilmWatch> watches = filmWatches.findByProfileIdInAndFilmId(ids, filmId).stream()
                        .collect(Collectors.toMap(FilmWatch::getProfileId, w -> w, (x, y) -> x));
                return new Facts(groupByProfile(quizResults
                        .findByProfileIdInAndScopeAndCreatedAtAfter(ids, a.getScope(), since)),
                        watches, Map.of(), Map.of());
            }
            case HERO_TALK -> {
                if (!a.getScope().startsWith("hero:")) return Facts.EMPTY;
                Optional<Long> heroId = heroes.findBySlug(a.getScope().substring("hero:".length()))
                        .map(h -> h.getId());
                if (heroId.isEmpty()) return Facts.EMPTY;
                List<String> clientIds = pupils.stream().map(LearnerProfile::getClientId).toList();
                // ro'yxat eng eskisi birinchi — toMap birinchisini saqlaydi
                Map<String, Conversation> talks = conversations
                        .findByClientIdInAndHeroIdAndStartedAtAfterOrderByStartedAtAsc(clientIds, heroId.get(), since)
                        .stream().collect(Collectors.toMap(Conversation::getClientId, c -> c, (x, y) -> x));
                return new Facts(Map.of(), Map.of(), talks, Map.of());
            }
            case CARDS -> {
                Map<Long, CardSession> cards = cardSessions
                        .findByProfileIdInAndScopeAndCreatedAtAfterOrderByCreatedAtAsc(ids, a.getScope(), since)
                        .stream().collect(Collectors.toMap(CardSession::getProfileId, c -> c, (x, y) -> x));
                return new Facts(Map.of(), Map.of(), Map.of(), cards);
            }
            case QUESTIONS -> {
                List<Long> questionIds = questionIdsOf(a.getId());
                if (questionIds.isEmpty() || quizAnswers == null) return Facts.EMPTY;
                Map<Long, List<QuizAnswer>> byProfile = quizAnswers
                        .findByProfileIdInAndQuestionIdInAndAnsweredAtAfter(ids, questionIds, since).stream()
                        .filter(x -> x.getProfileId() != null)
                        .collect(Collectors.groupingBy(QuizAnswer::getProfileId));
                return new Facts(Map.of(), Map.of(), Map.of(), Map.of(), byProfile, questionIds);
            }
            case GAME -> {
                // Butun sinf uchun bitta so'rov (FILM dagi kabi)
                return new Facts(groupByProfile(quizResults
                        .findByProfileIdInAndScopeAndCreatedAtAfter(ids, a.getScope(), since)),
                        Map.of(), Map.of(), Map.of());
            }
        }
        return Facts.EMPTY;
    }

    private static Map<Long, List<QuizResult>> groupByProfile(List<QuizResult> results) {
        return results.stream().collect(Collectors.groupingBy(QuizResult::getProfileId));
    }

    /** Test natijalaridan: eng yaxshi foiz, chegaradan o'tganmi va qachon. */
    private static Progress fromQuizzes(ClassroomAssignment a, List<QuizResult> results) {
        if (results.isEmpty()) return Progress.NONE;
        List<QuizResult> byTime = results.stream()
                .sorted(Comparator.comparing(QuizResult::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
        int best = byTime.stream().mapToInt(AssignmentService::pct).max().orElse(0);
        Integer min = a.getMinScore();
        Optional<QuizResult> first = byTime.stream().filter(r -> min == null || pct(r) >= min).findFirst();
        if (first.isPresent()) {
            return new Progress(Status.DONE_THRESHOLD, best, results.size(), first.get().getCreatedAt());
        }
        return new Progress(Status.DONE, best, results.size(), byTime.get(byTime.size() - 1).getCreatedAt());
    }

    /**
     * O'yin raundlaridan (B90): ballar vaqt bo'yicha yig'iladi; yig'indi maqsadga yetgan raund —
     * bajarilgan payt. Har qanday raund (hatto 0 ball) bolani «boshlamadi» dan chiqaradi.
     */
    static Progress fromGame(ClassroomAssignment a, List<QuizResult> results) {
        if (results == null || results.isEmpty()) return Progress.NONE;
        List<QuizResult> byTime = results.stream()
                .sorted(Comparator.comparing(QuizResult::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
        int goal = goalOf(a);
        int sum = 0;
        OffsetDateTime reached = null;
        for (QuizResult r : byTime) {
            sum += Math.max(0, r.getScore());
            if (reached == null && sum >= goal) {
                reached = r.getCreatedAt();
            }
        }
        if (sum >= goal) {
            return new Progress(Status.DONE_THRESHOLD, 100, results.size(), reached, sum);
        }
        int pct = goal > 0 ? (int) Math.round(100.0 * sum / goal) : 0;
        return new Progress(Status.DONE, Math.min(100, pct), results.size(),
                byTime.get(byTime.size() - 1).getCreatedAt(), sum);
    }

    /** «Odatiy raund» balli — maqsad presetlari va standart uchun (frontdagi GAME_ROUND_POINTS bilan bir xil). */
    static int roundPoints(GameRound.GameKind kind) {
        return switch (kind) {
            case JUFTLASH -> 6;
            case TARTIBLA -> 5;
            case QAYSI_DAVR -> 8;
            case TEZKOR -> 10;      // 60 soniyada odatda 8–12 to'g'ri javob
            default -> 5;           // XARITADA, QACHON (B86) va kelajakdagi o'yinlar
        };
    }

    /** «game:juftlash:temuriylar» → JUFTLASH; noto'g'ri ko'rinish — bo'sh. */
    static Optional<GameRound.GameKind> gameKindOf(String scope) {
        if (scope == null) return Optional.empty();
        Matcher m = GAME_SCOPE.matcher(scope);
        return m.matches() ? GameRound.GameKind.fromCode(m.group(1)) : Optional.empty();
    }

    /** Maqsad: o'qituvchi bergani yoki {@value #GAME_DEFAULT_ROUNDS} × roundPoints. */
    static int goalOf(ClassroomAssignment a) {
        if (a.getGoalPoints() != null && a.getGoalPoints() > 0) return a.getGoalPoints();
        return GAME_DEFAULT_ROUNDS * gameKindOf(a.getScope()).map(AssignmentService::roundPoints).orElse(5);
    }

    /**
     * O'yin scope'i to'g'rimi: tur ma'lum; qaysi-davr — faqat «all»; tezkor — «all» yoki mavjud davr;
     * qolganlari — faqat mavjud davr. Davr borligi {@code eraExists} orqali (sinovda soxta).
     */
    static boolean validGameScope(String scope, Predicate<String> eraExists) {
        if (scope == null) return false;
        Matcher m = GAME_SCOPE.matcher(scope);
        if (!m.matches()) return false;
        Optional<GameRound.GameKind> kind = GameRound.GameKind.fromCode(m.group(1));
        if (kind.isEmpty()) return false;
        String era = m.group(2);
        boolean all = "all".equals(era);
        return switch (kind.get()) {
            case QAYSI_DAVR -> all;
            case TEZKOR -> all || eraExists.test(era);
            default -> !all && eraExists.test(era);
        };
    }

    /** «game:juftlash:temuriylar», 42 → «/oyinlar?kind=juftlash&era=temuriylar&topshiriq=42». */
    static String gameHref(Long id, String scope) {
        Matcher m = GAME_SCOPE.matcher(scope == null ? "" : scope);
        if (!m.matches()) return "/oyinlar";
        return "/oyinlar?kind=" + m.group(1) + "&era=" + m.group(2) + "&topshiriq=" + id;
    }

    static int pct(QuizResult r) {
        return r.getTotal() > 0 ? (int) Math.round(100.0 * r.getScore() / r.getTotal()) : 0;
    }

    /**
     * Film: film testi (chegara bilan) YOKI to'liq ko'rish. Chegara qo'yilmagan
     * bo'lsa ko'rib chiqish yetarli; chegara bor bo'lsa, faqat ko'rish — qisman ({@code DONE}).
     */
    private Progress film(ClassroomAssignment a, LearnerProfile p, Facts facts) {
        Long filmId = filmId(a.getScope());
        if (filmId == null) return Progress.NONE;
        Progress quiz = fromQuizzes(a, facts != null
                ? facts.quizzes().getOrDefault(p.getId(), List.of())
                : quizResults.findByProfileIdAndScopeAndCreatedAtAfter(p.getId(), a.getScope(), a.getCreatedAt()));
        Optional<OffsetDateTime> watched = (facts != null
                ? Optional.ofNullable(facts.watches().get(p.getId()))
                : filmWatches.findByProfileIdAndFilmId(p.getId(), filmId))
                .map(FilmWatch::getCompletedAt)
                .filter(t -> t != null && !t.isBefore(a.getCreatedAt()));
        if (watched.isEmpty() || quiz.status() == Status.DONE_THRESHOLD) return quiz;
        if (a.getMinScore() == null) {
            return new Progress(Status.DONE_THRESHOLD, quiz.bestPct(), quiz.attempts(), watched.get());
        }
        return new Progress(Status.DONE, quiz.bestPct(), quiz.attempts(),
                quiz.status() == Status.DONE ? quiz.at() : watched.get());
    }

    private Progress heroTalk(ClassroomAssignment a, LearnerProfile p, Facts facts) {
        if (!a.getScope().startsWith("hero:")) return Progress.NONE;
        if (facts != null) {
            return Optional.ofNullable(facts.talks().get(p.getClientId()))
                    .map(Conversation::getStartedAt)
                    .map(at -> new Progress(Status.DONE_THRESHOLD, null, 1, at))
                    .orElse(Progress.NONE);
        }
        return heroes.findBySlug(a.getScope().substring("hero:".length()))
                .flatMap(h -> conversations.findFirstByClientIdAndHeroIdAndStartedAtAfterOrderByStartedAtAsc(
                        p.getClientId(), h.getId(), a.getCreatedAt()))
                .map(Conversation::getStartedAt)
                .map(at -> new Progress(Status.DONE_THRESHOLD, null, 1, at))
                .orElse(Progress.NONE);
    }

    // ============================== Ko'rinishlar ==============================

    /** Topshiriq nishonlari (bo'sh — butun sinf). */
    private Set<Long> targetIds(ClassroomAssignment a) {
        return targets.findByAssignmentId(a.getId()).stream()
                .map(AssignmentTarget::getProfileId).collect(Collectors.toSet());
    }

    /**
     * Sinfdagi (yoki tanlangan) o'quvchilar bo'yicha qatorlar. Faktlar butun sinf uchun
     * bir marta yuklanadi ({@link #loadFacts}); {@code pupils} chaqiruvchidan keladi.
     */
    private List<GridRow> rowsOf(ClassroomAssignment a, List<LearnerProfile> pupils, Set<Long> only) {
        List<LearnerProfile> shown = pupils.stream()
                .filter(p -> only.isEmpty() || only.contains(p.getId())).toList();
        Facts facts = loadFacts(a, shown);
        Map<Long, AssignmentCompletion> done = completions.findByAssignmentId(a.getId()).stream()
                .collect(Collectors.toMap(AssignmentCompletion::getProfileId, c -> c, (x, y) -> x));
        List<GridRow> rows = new ArrayList<>();
        for (LearnerProfile p : shown) {
            Progress pr = evaluate(a, p, facts);
            AssignmentCompletion c = done.get(p.getId());
            if (c != null) {
                // yozilgan bajarilish — haqiqat (natijalar keyin o'chirilsa ham bonus berilgan)
                rows.add(new GridRow(p.getId(), p.getDisplayName(), p.getFirstName(), p.getLastName(),
                        Status.DONE_THRESHOLD, c.getBestScorePct(), pr.attempts(), c.getCompletedAt(), c.isLate(),
                        pr.points()));
            } else {
                boolean late = pr.status() != Status.NOT_STARTED && pr.at() != null && pr.at().isAfter(a.getDueAt());
                rows.add(new GridRow(p.getId(), p.getDisplayName(), p.getFirstName(), p.getLastName(),
                        pr.status(), pr.bestPct(), pr.attempts(), pr.at(), late, pr.points()));
            }
        }
        return rows;
    }

    private AssignmentView view(ClassroomAssignment a, List<LearnerProfile> pupils) {
        Set<Long> only = targetIds(a);
        return summary(a, rowsOf(a, pupils, only), only.size());
    }

    private AssignmentView summary(ClassroomAssignment a, List<GridRow> rows, int targetCount) {
        int withThreshold = (int) rows.stream().filter(r -> r.status() == Status.DONE_THRESHOLD).count();
        int notStarted = (int) rows.stream().filter(r -> r.status() == Status.NOT_STARTED).count();
        return new AssignmentView(a.getId(), a.getKind(), a.getScope(), a.getTitleUz(), a.getTitleRu(),
                a.getDueAt(), a.getMinScore(), a.getAttempts(), a.getBonusXp(), a.getCreatedAt(), a.getClosedAt(),
                targetCount == 0 ? null : targetCount,
                rows.size() - notStarted, withThreshold, notStarted, rows.size(), a.getGuestCode(),
                a.getKind() == Kind.GAME ? goalOf(a) : null,
                a.isRevealAfterDue(), a.isPerPupilVariant(),
                a.isHonest() && a.isPerPupilVariant() ? poolIds(a.getKind(), a.getScope()).size() : null);
    }

    private static MyAssignment mineView(ClassroomAssignment a, Status status, Integer bestPct,
                                         OffsetDateTime completedAt, boolean late, Integer points,
                                         boolean hidden, boolean reviewReady) {
        boolean game = a.getKind() == Kind.GAME;
        return new MyAssignment(a.getId(), a.getKind(), a.getScope(), a.getTitleUz(), a.getTitleRu(),
                a.getDueAt(), a.getMinScore(), a.getBonusXp(), status, bestPct, completedAt, late,
                hrefFor(a),
                game ? (points == null ? 0 : points) : null, game ? goalOf(a) : null,
                a.isRevealAfterDue() && a.isHonest(), hidden, reviewReady);
    }

    /** Halol nazorat (B91) topshiriq sahifasiga, qolganlari — mavzuga ({@link #hrefFor(Long, Kind, String)}). */
    static String hrefFor(ClassroomAssignment a) {
        return a.isHonest() ? "/vazifalar/savollar/" + a.getId() : hrefFor(a.getId(), a.getKind(), a.getScope());
    }

    /**
     * «Boshlash» tugmasi qayerga olib borishi — to'g'ridan-to'g'ri topshiriq mavzusiga:
     * kutubxona davr/ajdod filtri bilan (shunda to'plam tugatilgani aynan shu mavzu
     * deb yoziladi), ajdod mini-testi {@code ?mini=1} bilan darrov boshlanadi, film —
     * tanlangan holda.
     */
    static String hrefFor(Long id, Kind kind, String scope) {
        String rest = scope.contains(":") ? scope.substring(scope.indexOf(':') + 1) : scope;
        return switch (kind) {
            case QUIZ_ERA -> "/testlar?era=" + rest;
            case QUIZ_HERO -> "/qahramonlar/" + rest + "?mini=1";
            case HERO_TALK -> "/qahramonlar/" + rest;
            case FILM -> "/filmlar?film=" + rest;
            case CARDS -> scope.startsWith("hero:") ? "/kutubxona?ajdod=" + rest : "/kutubxona?davr=" + rest;
            // Savollar ro'yxati: aynan shu savollar bilan alohida sahifa
            case QUESTIONS -> "/vazifalar/savollar/" + id;
            // O'yin (B90): darrov kerakli o'yin va davrga, topshiriq polosasi bilan
            case GAME -> gameHref(id, scope);
        };
    }

    // ============================== Tekshiruvlar ==============================

    private void validateScope(Kind kind, String scope) {
        boolean ok = switch (kind) {
            case QUIZ_ERA -> eraExists(scope);
            case QUIZ_HERO, HERO_TALK -> heroExists(scope);
            case FILM -> {
                Long id = filmId(scope);
                yield id != null && films.findById(id).isPresent();
            }
            case CARDS -> eraExists(scope) || heroExists(scope);
            case QUESTIONS -> QUESTIONS_SCOPE.equals(scope);
            case GAME -> validGameScope(scope, code -> eras.findByCode(code).isPresent());
        };
        if (!ok) {
            throw bad("Mavzu topilmadi");
        }
    }

    /** Savollar ro'yxati: 1–{@value #MAX_QUESTIONS} ta, hammasi bazada bor. */
    private void validateQuestions(List<Long> questionIds) {
        if (questionIds.isEmpty()) {
            throw bad("Kamida bitta savol tanlang");
        }
        if (questionIds.size() > MAX_QUESTIONS) {
            throw bad("Bir topshiriqda " + MAX_QUESTIONS + " tadan ortiq savol bo'lmasin");
        }
        if (assignmentQuestions == null || questionBank == null
                || questionBank.findAllById(questionIds).size() != questionIds.size()) {
            throw bad("Savol topilmadi");
        }
    }

    private boolean eraExists(String scope) {
        return scope.startsWith("era:") && eras.findByCode(scope.substring("era:".length())).isPresent();
    }

    private boolean heroExists(String scope) {
        return scope.startsWith("hero:") && heroes.findBySlug(scope.substring("hero:".length())).isPresent();
    }

    /** «film:12» → 12; boshqa ko'rinish — null. */
    static Long filmId(String scope) {
        if (scope == null || !scope.startsWith("film:")) return null;
        try {
            return Long.valueOf(scope.substring("film:".length()));
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static String orElse(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}
