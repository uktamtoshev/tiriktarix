package uz.tiriktarix.classroom;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.Comparator;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import uz.tiriktarix.assignment.AssignmentService;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.chat.Conversation;
import uz.tiriktarix.chat.ConversationRepository;
import uz.tiriktarix.era.EraRepository;
import uz.tiriktarix.film.FilmRepository;
import uz.tiriktarix.film.FilmWatch;
import uz.tiriktarix.film.FilmWatchRepository;
import uz.tiriktarix.hero.Hero;
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.notification.Notification;
import uz.tiriktarix.notification.NotificationMessages;
import uz.tiriktarix.notification.NotificationService;
import uz.tiriktarix.profile.AchievementService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.profile.Levels;
import uz.tiriktarix.quiz.QuizAnswer;
import uz.tiriktarix.quiz.QuizAnswerRepository;
import uz.tiriktarix.quiz.QuizQuestion;
import uz.tiriktarix.quiz.QuizQuestionRepository;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;

/**
 * Sinflar: o'qituvchi yaratadi, o'quvchi kod bilan qo'shiladi, o'qituvchi
 * o'z sinfining hisobotini ko'radi.
 *
 * <p>QOIDA. O'qituvchi FAQAT o'z sinfini ko'radi — har bir so'rovda sinf
 * egasi tekshiriladi ({@link #ownedClassroom}). Bolaning haqiqiy ismi shu yerda
 * ko'rinadi (reytingda ko'rinmaydi): sinf o'qituvchisi bolani baribir
 * biladi, taxallus bo'yicha topish esa ish emas.
 *
 * <p>HISOBOT HAJMI. Sinf — o'ttizta bola. Har biri uchun testlar, suhbatlar
 * va filmlar ro'yxati alohida so'rov bilan olinadi va xotirada hisoblanadi:
 * bu maktab miqyosida arzon va yagona manbadan (o'sha ro'yxatlardan) ham
 * o'quvchi qatori, ham sinf bo'yicha jamlanma chiqadi — ikkita hisob bir-biriga
 * zid bo'lib qolmaydi.
 */
@Service
public class ClassroomService {

    /** Kod alifbosi: adashtiradigan 0/O, 1/I/L yo'q — bola doskadan ko'chiradi. */
    public static final String CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    static final int CODE_LENGTH = 6;

    /** Sinf hisobotidagi «eng ko'p suhbatlashilgan ajdodlar» ro'yxati uzunligi. */
    static final int CLASS_TOP_HEROES = 6;

    /**
     * Hisobotdagi bitta o'quvchi.
     *
     * <p>{@code xpWeek}/{@code xpMonth} — shu davrda SINOVLARDAN olingan XP:
     * profilda tarix yo'q, yagona manba {@code quiz_results} (ochiq reyting
     * jadvali ham shunday hisoblaydi). {@code avgScorePct} — barcha testlardagi
     * to'g'ri javoblar ulushi, test yechmagan bolada {@code null}.
     */
    public record PupilRow(Long profileId, String displayName, String firstName, String lastName,
                           int xp, int level, String rankUz, String rankRu, int streakDays, LocalDate lastActiveDate,
                           long quizzesTotal, long quizzesWeek, long heroesTalked, long chatsWeek,
                           long chatsTotal, int xpWeek, int xpMonth, Integer avgScorePct,
                           long perfectQuizzes, long filmsCompleted,
                           long achievementsEarned, long achievementsTotal,
                           /** Bolaning qahramoni — o'qituvchi sinfni kartochkalarda ko'radi (ClassDojo uslubi). */
                           AvatarService.AvatarLook avatar,
                           /** O'qituvchi maqtovlari soni (B30) va bugun (Toshkent) sinf egasi maqtaganmi. */
                           long awardsTotal, boolean awardedToday) {
    }

    /** Sinf ro'yxatidagi sinf. {@code activeWeek} — oxirgi 7 kunda faol bolalar. */
    public record ClassView(Long id, String code, String nameUz, String schoolUz, long pupils, long activeWeek) {
    }

    /**
     * Mavzu bo'yicha sinf natijasi. Davr sinovlarida qiyinlik darajasi
     * ({@code era:temuriylar:hard}) birlashtiriladi — o'qituvchiga «Temuriylar
     * davri qiyin kelyapti» muhim, «qiyin variant qiyin kelyapti» emas.
     */
    public record TopicStat(String scope, String label, String labelRu, long attempts, long pupils, int avgScorePct,
                            /** Har bir o'quvchining shu mavzudagi eng yaxshi natijasi (jurnal jadvali, B79). */
                            List<PupilTopicScore> perPupil) {
    }

    /** O'quvchining mavzu bo'yicha eng yaxshi urinishi (foiz) va urinishlar soni. */
    public record PupilTopicScore(Long profileId, int bestPct, int attempts) {
    }

    /**
     * Sinf hisoboti: o'quvchilar, to'rt haftalik jamlanma, mavzular
     * (eng zaifi birinchi) va sinf eng ko'p gaplashgan ajdodlar.
     */
    public record ClassReport(ClassView classroom, List<PupilRow> pupils, List<WeekActivity> weeks,
                              List<TopicStat> topics, List<HeroTalk> heroes,
                              /** Eng qiyin savollar (B57): davr ichida, kamida 3 urinish, xato ulushi bo'yicha. */
                              List<QuestionReport.QuestionStat> hardestQuestions, int days) {
    }

    // ===== Bitta o'quvchi haqida batafsil (o'qituvchi platformasi) =====

    /** Bir hafta: 0 — joriy hafta, 1 — o'tgan hafta, … */
    public record WeekActivity(int weeksAgo, long quizzes, long chats, long xp) {
    }

    /** Test natijasi, mavzu nomi bilan («Temuriylar davri — o'rta», «Amir Temur», «Kunlik topishmoq»). */
    public record QuizRow(OffsetDateTime at, String scopeLabel, String scopeLabelRu, int score, int total, int xp) {
    }

    public record HeroTalk(String slug, String nameUz, String nameRu, long conversations, OffsetDateTime last) {
    }

    public record FilmRow(String titleUz, String titleRu, OffsetDateTime startedAt, OffsetDateTime completedAt) {
    }

    /**
     * @param classRank sinfdagi o'rni jami XP bo'yicha (1 — birinchi)
     * @param xpIntoLevel joriy darajada yig'ilgan XP, {@code xpForNext} — keyingi darajagacha kerak bo'lgan jami
     */
    public record PupilDetail(PupilRow pupil, String schoolUz, String classroomName, Long classroomId,
                              int classRank, long classSize, int xpIntoLevel, int xpForNext,
                              List<WeekActivity> weeks, List<QuizRow> quizzes, List<HeroTalk> heroes,
                              List<AchievementService.Achievement> achievements, List<FilmRow> films,
                              /** Xatolar (B57): har savol bo'yicha eng oxirgisi, yangilari birinchi. */
                              List<QuestionReport.MistakeRow> mistakes) {
    }

    // ===== Umumiy statistika — o'qituvchining barcha sinflari bo'yicha =====

    /** Bitta sinfning qisqa ko'rsatkichlari — sinflarni yonma-yon solishtirish uchun. */
    public record ClassSummary(Long id, String code, String nameUz, String schoolUz, long pupils, long activeWeek,
                               long quizzesWeek, long chatsWeek, int xpWeek, Integer avgScorePct) {
    }

    /** Barcha sinflar ichidagi eng faol bola — qaysi sinfdanligi bilan. */
    public record TopPupil(Long profileId, String displayName, String firstName, String lastName,
                           Long classroomId, String classroomName, int xp, int xpWeek, int level,
                           String rankUz, String rankRu, int streakDays, AvatarService.AvatarLook avatar) {
    }

    /**
     * Umumiy manzara: jami raqamlar, sinflar solishtiruvi, to'rt haftalik
     * faollik, eng zaif mavzular, haftaning va butun davrning eng faol
     * bolalari, eng ko'p suhbatlashilgan ajdodlar. Hammasi sinf hisobotlari
     * bilan bir xil ro'yxatlardan hisoblanadi.
     */
    public record Overview(long classes, long pupils, long activeWeek, long idleWeek,
                           long quizzesWeek, long chatsWeek, int xpWeek, Integer avgScorePct,
                           long quizzesTotal, long chatsTotal,
                           List<ClassSummary> perClass, List<WeekActivity> weeks, List<TopicStat> topics,
                           List<TopPupil> topWeek, List<TopPupil> topAll, List<HeroTalk> heroes) {
    }

    /** Umumiy statistikadagi ro'yxatlar uzunligi. */
    static final int OVERVIEW_TOP_PUPILS = 10;
    static final int OVERVIEW_TOPICS = 8;

    /** O'quvchi tomonidan ko'rinadigan sinf. */
    public record MyClass(Long id, String code, String nameUz, String schoolUz) {
        static MyClass of(Classroom c) {
            return new MyClass(c.getId(), c.getCode(), c.getNameUz(), c.getSchoolUz());
        }
    }

    /**
     * Qo'shilishdan oldingi qisqa ko'rinish: bola kodni adashtirib boshqa sinfga
     * tushib qolmasin. O'qituvchining ismi ochilmaydi — faqat sinf nomi, maktab
     * va o'quvchilar soni.
     */
    public record ClassPreview(String code, String nameUz, String schoolUz, long pupils) {
    }

    private static final ZoneId TASHKENT = ZoneId.of("Asia/Tashkent");

    // ===== «Vazifalar» (B28): o'quvchining ishlar ro'yxati =====

    /** «Seriya xavf ostida» deb ogohlantirish boshlanadigan soat (Toshkent). */
    static final int STREAK_WARN_HOUR = 18;
    /** Muddati shuncha soatdan kam qolgan topshiriq «yaqin» (soon) hisoblanadi. */
    static final int SOON_HOURS = 48;

    /**
     * Bitta ish. {@code kind}: ASSIGNMENT | RIDDLE; {@code status}: ASSIGNED | OVERDUE | DONE;
     * {@code soon} — muddati {@value #SOON_HOURS} soat ichida (faqat ASSIGNED uchun).
     * {@code titleRu} doim to'ldirilgan (o'qituvchi sarlavhasi bo'lsa — o'zbekchasi).
     */
    public record TodoItem(String id, String kind, String titleUz, String titleRu, OffsetDateTime dueAt,
                           String link, String status, boolean soon, Integer scorePct, Long assignmentId,
                           /** Topshiriq turi (B90: «GAME» — o'yin-topshiriq) va o'yinda yig'ilgan ball / maqsad. */
                           String assignmentKind, Integer points, Integer goalPoints,
                           /** Halol nazorat (B91): yuborilgan, natija muddat tugagach ochiladi. */
                           boolean answersHidden) {
        /** Turi ko'rsatilmagan shakl (topishmoq va eski chaqiruvlar). */
        public TodoItem(String id, String kind, String titleUz, String titleRu, OffsetDateTime dueAt,
                        String link, String status, boolean soon, Integer scorePct, Long assignmentId) {
            this(id, kind, titleUz, titleRu, dueAt, link, status, soon, scorePct, assignmentId, null, null, null);
        }

        /** Halol nazoratsiz shakl (B90). */
        public TodoItem(String id, String kind, String titleUz, String titleRu, OffsetDateTime dueAt,
                        String link, String status, boolean soon, Integer scorePct, Long assignmentId,
                        String assignmentKind, Integer points, Integer goalPoints) {
            this(id, kind, titleUz, titleRu, dueAt, link, status, soon, scorePct, assignmentId,
                    assignmentKind, points, goalPoints, false);
        }
    }

    public record StreakInfo(int days, boolean activeToday, boolean atRisk) {
    }

    public record TodoBoard(List<TodoItem> assigned, List<TodoItem> overdue, List<TodoItem> done,
                            TodoItem riddle, StreakInfo streak, OffsetDateTime now) {
    }

    private final ClassroomRepository classrooms;
    private final LearnerProfileRepository profiles;
    private final QuizResultRepository quizResults;
    private final ConversationRepository conversations;
    private final HeroRepository heroes;
    private final EraRepository eras;
    private final FilmRepository films;
    private final FilmWatchRepository filmWatches;
    private final AchievementService achievements;
    private final AvatarService avatars;
    /** Qo'ng'iroqcha (B29); null bo'lsa (eski sinovlar) bildirishnoma yozilmaydi. */
    private final NotificationService notifications;
    /** Savollar hisoboti (B57); null bo'lsa (eski sinovlar) hisobot bo'sh qaytadi. */
    private final QuizAnswerRepository quizAnswers;
    private final QuizQuestionRepository questionBank;
    /** O'qituvchi maqtovlari (B30); null bo'lsa (eski sinovlar) maqtov ko'rsatkichlari 0 / false. */
    private final TeacherAwardRepository teacherAwards;
    private final SecureRandom random = new SecureRandom();

    /** Bildirishnomasiz shakl: faqat sinovlar uchun. */
    public ClassroomService(ClassroomRepository classrooms, LearnerProfileRepository profiles,
                            QuizResultRepository quizResults, ConversationRepository conversations,
                            HeroRepository heroes, EraRepository eras, FilmRepository films,
                            FilmWatchRepository filmWatches, AchievementService achievements,
                            AvatarService avatars) {
        this(classrooms, profiles, quizResults, conversations, heroes, eras, films, filmWatches,
                achievements, avatars, null);
    }

    /** Savollar hisobotisiz shakl (bildirishnomali): eski sinovlar uchun. */
    public ClassroomService(ClassroomRepository classrooms, LearnerProfileRepository profiles,
                            QuizResultRepository quizResults, ConversationRepository conversations,
                            HeroRepository heroes, EraRepository eras, FilmRepository films,
                            FilmWatchRepository filmWatches, AchievementService achievements,
                            AvatarService avatars, NotificationService notifications) {
        this(classrooms, profiles, quizResults, conversations, heroes, eras, films, filmWatches,
                achievements, avatars, notifications, null, null);
    }

    /** Maqtovsiz shakl: eski sinovlar uchun. */
    public ClassroomService(ClassroomRepository classrooms, LearnerProfileRepository profiles,
                            QuizResultRepository quizResults, ConversationRepository conversations,
                            HeroRepository heroes, EraRepository eras, FilmRepository films,
                            FilmWatchRepository filmWatches, AchievementService achievements,
                            AvatarService avatars, NotificationService notifications,
                            QuizAnswerRepository quizAnswers, QuizQuestionRepository questionBank) {
        this(classrooms, profiles, quizResults, conversations, heroes, eras, films, filmWatches,
                achievements, avatars, notifications, quizAnswers, questionBank, null);
    }

    @Autowired
    public ClassroomService(ClassroomRepository classrooms, LearnerProfileRepository profiles,
                            QuizResultRepository quizResults, ConversationRepository conversations,
                            HeroRepository heroes, EraRepository eras, FilmRepository films,
                            FilmWatchRepository filmWatches, AchievementService achievements,
                            AvatarService avatars, NotificationService notifications,
                            QuizAnswerRepository quizAnswers, QuizQuestionRepository questionBank,
                            TeacherAwardRepository teacherAwards) {
        this.teacherAwards = teacherAwards;
        this.quizAnswers = quizAnswers;
        this.questionBank = questionBank;
        this.notifications = notifications;
        this.avatars = avatars;
        this.classrooms = classrooms;
        this.profiles = profiles;
        this.quizResults = quizResults;
        this.conversations = conversations;
        this.heroes = heroes;
        this.eras = eras;
        this.films = films;
        this.filmWatches = filmWatches;
        this.achievements = achievements;
    }

    // ============================== O'qituvchi ==============================

    @Transactional
    public ClassView create(AuthPrincipal teacher, String nameUz) {
        String name = nameUz == null ? "" : nameUz.trim();
        if (name.isEmpty() || name.length() > 60) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Sinf nomi 1–60 belgi bo'lsin");
        }
        String school = profiles.findByClientId(teacher.clientId())
                .map(LearnerProfile::getSchoolUz).orElse(null);
        Classroom saved = classrooms.save(new Classroom(freshCode(), name, teacher.userId(), school));
        return view(saved);
    }

    /** O'qituvchi yaratgan sinflar soni (profil sahifasi uchun; sinf ko'rinishlarini yig'maydi). */
    @Transactional(readOnly = true)
    public long classCount(AuthPrincipal teacher) {
        return classrooms.findByTeacherUserIdOrderByCreatedAtAsc(teacher.userId()).size();
    }

    @Transactional(readOnly = true)
    public List<ClassView> mine(AuthPrincipal teacher) {
        return classrooms.findByTeacherUserIdOrderByCreatedAtAsc(teacher.userId())
                .stream().map(this::view).toList();
    }

    public ClassReport report(AuthPrincipal teacher, Long classroomId) {
        return report(teacher, classroomId, QuestionReport.DEFAULT_DAYS);
    }

    /** {@code days} — «eng qiyin savollar» davri: 7 | 30 | 90, boshqasi 30 ga to'g'rilanadi. */
    @Transactional(readOnly = true)
    public ClassReport report(AuthPrincipal teacher, Long classroomId, int days) {
        Classroom c = ownedClassroom(teacher, classroomId);
        OffsetDateTime now = OffsetDateTime.now(TASHKENT);
        Gathered g = gather(c, now);
        int period = QuestionReport.normalizeDays(days);
        List<Long> profileIds = g.rows().stream().map(PupilRow::profileId).toList();
        return new ClassReport(view(c), g.rows(), weeks(g.results(), g.talks(), now),
                topics(g.results()), heroTalks(g.talks(), CLASS_TOP_HEROES),
                hardestQuestions(profileIds, now.minusDays(period)), period);
    }

    /** Sinfning davr ichidagi javoblari bo'yicha eng qiyin savollar — savollar BITTA so'rovda olinadi. */
    private List<QuestionReport.QuestionStat> hardestQuestions(List<Long> profileIds, OffsetDateTime since) {
        if (quizAnswers == null || questionBank == null || profileIds.isEmpty()) {
            return List.of();
        }
        List<QuizAnswer> answers = quizAnswers.findByProfileIdInAndAnsweredAtAfter(profileIds, since);
        return QuestionReport.hardest(answers, questionsOf(answers), this::topicOf);
    }

    private Map<Long, QuizQuestion> questionsOf(List<QuizAnswer> answers) {
        Set<Long> ids = answers.stream().map(QuizAnswer::getQuestionId).filter(i -> i != null).collect(Collectors.toSet());
        if (ids.isEmpty() || questionBank == null) {
            return Map.of();
        }
        return questionBank.findAllById(ids).stream().collect(Collectors.toMap(QuizQuestion::getId, q -> q, (x, y) -> x));
    }

    /** Savolning mavzusi: avval ajdod, bo'lmasa davr (slug/kod va yorliq). */
    private QuestionReport.Topic topicOf(QuizQuestion q) {
        Hero hero = q.getHeroId() == null ? null : heroes.findById(q.getHeroId()).orElse(null);
        if (hero != null) {
            String scope = "hero:" + hero.getSlug();
            return new QuestionReport.Topic(hero.getSlug(), null, labelFor(scope, false), labelFor(scope, true));
        }
        var era = q.getEraId() == null ? null : eras.findById(q.getEraId()).orElse(null);
        if (era != null) {
            String scope = "era:" + era.getCode();
            return new QuestionReport.Topic(null, era.getCode(), labelFor(scope, false), labelFor(scope, true));
        }
        return QuestionReport.Topic.NONE;
    }

    /** Sinf bo'yicha yig'ilgan xom ma'lumot: qatorlar va ular tuzilgan ro'yxatlar. */
    private record Gathered(List<PupilRow> rows, List<QuizResult> results, List<Conversation> talks) {
    }

    private Gathered gather(Classroom c, OffsetDateTime now) {
        List<PupilRow> rows = new ArrayList<>();
        List<QuizResult> allResults = new ArrayList<>();
        List<Conversation> allTalks = new ArrayList<>();
        List<LearnerProfile> pupils = profiles.findByClassroomIdOrderByXpDesc(c.getId());
        AwardStats awardStats = awardStatsOf(pupils, c.getTeacherUserId(), now);
        for (LearnerProfile p : pupils) {
            List<QuizResult> results = quizResults.findByProfileIdOrderByCreatedAtDesc(p.getId());
            List<Conversation> talks = conversations.findByClientId(p.getClientId());
            rows.add(row(p, awardStats, results, talks, now));
            allResults.addAll(results);
            allTalks.addAll(talks);
        }
        return new Gathered(rows, allResults, allTalks);
    }

    /**
     * Umumiy statistika — o'qituvchining barcha sinflari. Sinf hisobotlari
     * bilan bir xil qatorlardan yig'iladi: umumiy sahifadagi raqam sinf
     * sahifasidagidan farq qilmasin.
     */
    @Transactional(readOnly = true)
    public Overview overview(AuthPrincipal teacher) {
        OffsetDateTime now = OffsetDateTime.now(TASHKENT);
        List<ClassSummary> perClass = new ArrayList<>();
        List<TopPupil> everyone = new ArrayList<>();
        List<QuizResult> allResults = new ArrayList<>();
        List<Conversation> allTalks = new ArrayList<>();
        for (Classroom c : classrooms.findByTeacherUserIdOrderByCreatedAtAsc(teacher.userId())) {
            Gathered g = gather(c, now);
            long active = g.rows().stream().filter(r -> r.quizzesWeek() + r.chatsWeek() > 0).count();
            perClass.add(new ClassSummary(c.getId(), c.getCode(), c.getNameUz(), c.getSchoolUz(),
                    g.rows().size(), active,
                    g.rows().stream().mapToLong(PupilRow::quizzesWeek).sum(),
                    g.rows().stream().mapToLong(PupilRow::chatsWeek).sum(),
                    g.rows().stream().mapToInt(PupilRow::xpWeek).sum(),
                    average(g.rows())));
            for (PupilRow r : g.rows()) {
                everyone.add(new TopPupil(r.profileId(), r.displayName(), r.firstName(), r.lastName(),
                        c.getId(), c.getNameUz(), r.xp(), r.xpWeek(), r.level(), r.rankUz(), r.rankRu(), r.streakDays(), r.avatar()));
            }
            allResults.addAll(g.results());
            allTalks.addAll(g.talks());
        }
        long pupils = everyone.size();
        long active = perClass.stream().mapToLong(ClassSummary::activeWeek).sum();
        List<Integer> avgs = perClass.stream().map(ClassSummary::avgScorePct).filter(a -> a != null).toList();
        Integer avg = avgs.isEmpty() ? null : (int) Math.round(avgs.stream().mapToInt(Integer::intValue).average().orElse(0));
        List<TopPupil> topWeek = everyone.stream()
                .filter(p -> p.xpWeek() > 0)
                .sorted((a, b) -> b.xpWeek() != a.xpWeek() ? Integer.compare(b.xpWeek(), a.xpWeek()) : Integer.compare(b.xp(), a.xp()))
                .limit(OVERVIEW_TOP_PUPILS).toList();
        List<TopPupil> topAll = everyone.stream()
                .filter(p -> p.xp() > 0)
                .sorted((a, b) -> Integer.compare(b.xp(), a.xp()))
                .limit(OVERVIEW_TOP_PUPILS).toList();
        return new Overview(perClass.size(), pupils, active, pupils - active,
                perClass.stream().mapToLong(ClassSummary::quizzesWeek).sum(),
                perClass.stream().mapToLong(ClassSummary::chatsWeek).sum(),
                perClass.stream().mapToInt(ClassSummary::xpWeek).sum(), avg,
                allResults.size(), allTalks.size(),
                perClass, weeks(allResults, allTalks, now),
                topics(allResults).stream().limit(OVERVIEW_TOPICS).toList(),
                topWeek, topAll, heroTalks(allTalks, CLASS_TOP_HEROES));
    }

    /** Sinf o'rtachasi — test yechgan bolalar o'rtachalarining o'rtachasi (sinf sahifasi bilan bir xil). */
    static Integer average(List<PupilRow> rows) {
        List<Integer> scored = rows.stream().map(PupilRow::avgScorePct).filter(a -> a != null).toList();
        if (scored.isEmpty()) return null;
        return (int) Math.round(scored.stream().mapToInt(Integer::intValue).average().orElse(0));
    }

    /** Maqtov ko'rsatkichlari butun sinf uchun BITTA hisobda: jami soni va bugun maqtalganlar. */
    private record AwardStats(Map<Long, Long> totals, Set<Long> today) {
        static final AwardStats EMPTY = new AwardStats(new java.util.HashMap<>(), new java.util.HashSet<>());
    }

    private AwardStats awardStatsOf(List<LearnerProfile> pupils, Long teacherUserId, OffsetDateTime now) {
        if (teacherAwards == null || pupils.isEmpty()) {
            return AwardStats.EMPTY;
        }
        List<Long> ids = pupils.stream().map(LearnerProfile::getId).toList();
        Map<Long, Long> totals = new java.util.HashMap<>();
        for (Object[] r : teacherAwards.countGroupedByProfile(ids)) {
            totals.put((Long) r[0], ((Number) r[1]).longValue());
        }
        Set<Long> today = new java.util.HashSet<>();
        if (teacherUserId != null) {
            OffsetDateTime dayStart = now.atZoneSameInstant(TASHKENT).toLocalDate()
                    .atStartOfDay(TASHKENT).toOffsetDateTime();
            today = new java.util.HashSet<>(
                    teacherAwards.profileIdsAwardedAfter(ids, teacherUserId, dayStart));
        }
        return new AwardStats(totals, today);
    }

    private PupilRow row(LearnerProfile p, AwardStats awardStats,
                         List<QuizResult> results, List<Conversation> talks, OffsetDateTime now) {
        OffsetDateTime weekAgo = now.minusDays(7);
        OffsetDateTime monthAgo = now.minusDays(30);
        Levels.LevelInfo lvl = Levels.of(p.getXp());

        // «Kim bu?» (urinish kodi) va halol nazorat (o'z jadvali bor) — test ko'rsatkichlariga kirmaydi
        List<QuizResult> quizzes = results.stream().filter(AchievementService::countsAsQuiz).toList();
        int asked = quizzes.stream().mapToInt(QuizResult::getTotal).sum();
        int correct = quizzes.stream().mapToInt(QuizResult::getScore).sum();
        Integer avg = asked == 0 ? null : (int) Math.round(100.0 * correct / asked);
        long perfect = quizzes.stream().filter(r -> r.getTotal() > 0 && r.getScore() == r.getTotal()).count();
        long heroesTalked = talks.stream().map(Conversation::getHeroId).distinct().count();
        long filmsDone = filmWatches.findByProfileId(p.getId()).stream()
                .filter(fw -> fw.getCompletedAt() != null).count();
        List<AchievementService.Achievement> earned = achievements.compute(achievements.inputsFor(p, results, talks));

        return new PupilRow(p.getId(), p.getDisplayName(), p.getFirstName(), p.getLastName(),
                p.getXp(), lvl.level(), lvl.rankUz(), lvl.rankRu(),
                p.liveStreak(now.atZoneSameInstant(TASHKENT).toLocalDate()), p.getLastActiveDate(),
                quizzes.size(),
                quizzes.stream().filter(r -> after(r.getCreatedAt(), weekAgo)).count(),
                heroesTalked,
                talks.stream().filter(t -> after(t.getStartedAt(), weekAgo)).count(),
                talks.size(),
                xpSince(results, weekAgo), xpSince(results, monthAgo), avg, perfect, filmsDone,
                earned.stream().filter(AchievementService.Achievement::earned).count(), earned.size(),
                avatars.lookOf(p.getClientId()),
                awardStats.totals().getOrDefault(p.getId(), 0L),
                awardStats.today().contains(p.getId()));
    }

    /**
     * Bitta o'quvchi haqida hamma narsa. Faqat o'z sinfidagi bola: aks holda
     * 404 — begona sinf bilan bir xil siyosat.
     */
    @Transactional(readOnly = true)
    public PupilDetail pupilDetail(AuthPrincipal teacher, Long profileId) {
        LearnerProfile p = profiles.findById(profileId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "O'quvchi topilmadi"));
        Classroom c = p.getClassroomId() == null ? null
                : classrooms.findById(p.getClassroomId()).orElse(null);
        if (c == null || !(c.ownedBy(teacher.userId()) || teacher.isAdmin())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "O'quvchi topilmadi");
        }
        OffsetDateTime now = OffsetDateTime.now(TASHKENT);
        List<QuizResult> results = quizResults.findByProfileIdOrderByCreatedAtDesc(p.getId());
        List<Conversation> talks = conversations.findByClientId(p.getClientId());

        List<QuizRow> quizzes = results.stream().limit(50)
                .map(r -> new QuizRow(r.getCreatedAt(), labelFor(r.getScope(), false), labelFor(r.getScope(), true),
                        r.getScore(), r.getTotal(), r.getXpEarned()))
                .toList();

        List<FilmRow> filmRows = filmWatches.findByProfileId(p.getId()).stream()
                .map(fw -> new FilmRow(films.findById(fw.getFilmId()).map(f -> f.getTitleUz()).orElse("?"),
                        films.findById(fw.getFilmId()).map(f -> f.getTitleRu()).orElse(null),
                        fw.getStartedAt(), fw.getCompletedAt()))
                .toList();

        // Sinfdagi o'rni — jami XP bo'yicha; teng XP da bir xil o'rin.
        List<LearnerProfile> classmates = profiles.findByClassroomIdOrderByXpDesc(c.getId());
        int rank = 1 + (int) classmates.stream().filter(m -> m.getXp() > p.getXp()).count();
        Levels.LevelInfo lvl = Levels.of(p.getXp());

        return new PupilDetail(row(p, awardStatsOf(List.of(p), c.getTeacherUserId(), now), results, talks, now),
                p.getSchoolUz(), c.getNameUz(), c.getId(),
                rank, Math.max(classmates.size(), 1), lvl.xpIntoLevel(), lvl.xpForNext(),
                weeks(results, talks, now), quizzes, heroTalks(talks, Integer.MAX_VALUE),
                achievements.compute(achievements.inputsFor(p, results, talks)), filmRows,
                mistakesOf(p.getId()));
    }

    /** Bolaning xatolari (B57): javoblar eng yangisi birinchi; savollar bitta so'rovda. */
    private List<QuestionReport.MistakeRow> mistakesOf(Long profileId) {
        if (quizAnswers == null || questionBank == null) {
            return List.of();
        }
        List<QuizAnswer> answers = quizAnswers.findByProfileIdOrderByAnsweredAtDesc(profileId);
        return QuestionReport.mistakes(answers, questionsOf(answers));
    }

    // ============================ Jamlanmalar ============================

    /** Haftalar: 0 — joriy, 3 — uch hafta oldin. Bir o'quvchi uchun ham, butun sinf uchun ham. */
    private static List<WeekActivity> weeks(List<QuizResult> results, List<Conversation> talks, OffsetDateTime now) {
        List<WeekActivity> weeks = new ArrayList<>();
        for (int w = 0; w < 4; w++) {
            OffsetDateTime from = now.minusDays(7L * (w + 1));
            OffsetDateTime to = now.minusDays(7L * w);
            long q = results.stream().filter(r -> inRange(r.getCreatedAt(), from, to)).count();
            long xp = results.stream().filter(r -> inRange(r.getCreatedAt(), from, to)).mapToLong(QuizResult::getXpEarned).sum();
            long ch = talks.stream().filter(t -> inRange(t.getStartedAt(), from, to)).count();
            weeks.add(new WeekActivity(w, q, ch, xp));
        }
        return weeks;
    }

    /** Ajdodlar bo'yicha guruhlab: nechta suhbat, oxirgisi qachon; ko'pidan kamiga. */
    private List<HeroTalk> heroTalks(List<Conversation> talks, int limit) {
        Map<Long, List<Conversation>> byHero = new LinkedHashMap<>();
        for (Conversation t : talks) {
            byHero.computeIfAbsent(t.getHeroId(), k -> new ArrayList<>()).add(t);
        }
        return byHero.entrySet().stream()
                .map(e -> {
                    Hero h = heroes.findById(e.getKey()).orElse(null);
                    OffsetDateTime last = e.getValue().stream().map(Conversation::getStartedAt)
                            .filter(x -> x != null).max(OffsetDateTime::compareTo).orElse(null);
                    return new HeroTalk(h == null ? null : h.getSlug(), h == null ? "?" : h.getNameUz(),
                            h == null ? null : h.getNameRu(), e.getValue().size(), last);
                })
                .sorted((a, b) -> Long.compare(b.conversations(), a.conversations()))
                .limit(limit)
                .toList();
    }

    /**
     * Mavzular bo'yicha sinf natijasi — eng zaifi birinchi, teng bo'lsa ko'p yechilgani.
     * O'yinlar (B73) va kirish sinovi (B34) mavzu emas: ular jurnalga tushmaganidek, «eng zaif
     * mavzu» ro'yxatiga ham tushmaydi — o'yindagi past ball o'qituvchini davr bo'yicha adashtirmasin.
     */
    List<TopicStat> topics(List<QuizResult> results) {
        Map<String, List<QuizResult>> byScope = new LinkedHashMap<>();
        for (QuizResult r : results) {
            if (isGameOrStarter(r.getScope())) continue;
            byScope.computeIfAbsent(baseScope(r.getScope()), k -> new ArrayList<>()).add(r);
        }
        return byScope.entrySet().stream()
                .filter(e -> e.getValue().stream().mapToInt(QuizResult::getTotal).sum() > 0)
                .map(e -> {
                    int asked = e.getValue().stream().mapToInt(QuizResult::getTotal).sum();
                    int correct = e.getValue().stream().mapToInt(QuizResult::getScore).sum();
                    long pupils = e.getValue().stream().map(QuizResult::getProfileId).distinct().count();
                    return new TopicStat(e.getKey(), labelFor(e.getKey(), false), labelFor(e.getKey(), true),
                            e.getValue().size(), pupils,
                            (int) Math.round(100.0 * correct / asked), perPupil(e.getValue()));
                })
                .sorted((a, b) -> a.avgScorePct() != b.avgScorePct()
                        ? Integer.compare(a.avgScorePct(), b.avgScorePct())
                        : Long.compare(b.attempts(), a.attempts()))
                .toList();
    }

    /**
     * Mavzu bo'yicha har bir o'quvchining eng yaxshi urinishi (foiz) — jurnal jadvali uchun.
     * Mikro-darslar (3 savol) kirmaydi: aks holda 3/3 dars butun davr uchun «5» baho bo'lib qolardi.
     * O'yinlar (B73) ham kirmaydi: «game:...» alohida mavzu, baho emas — jurnalga tushmaydi.
     * «Birinchi sandiq» (B34, kirish sinovi) ham baho emas.
     */
    static List<PupilTopicScore> perPupil(List<QuizResult> results) {
        Map<Long, int[]> best = new LinkedHashMap<>();
        for (QuizResult r : results) {
            if (r.getProfileId() == null || r.getTotal() <= 0) continue;
            if (r.getScope() != null && (r.getScope().startsWith("lesson:") || isGameOrStarter(r.getScope()))) continue;
            int pct = (int) Math.round(100.0 * r.getScore() / r.getTotal());
            int[] cur = best.computeIfAbsent(r.getProfileId(), k -> new int[] {0, 0});
            cur[0] = Math.max(cur[0], pct);
            cur[1]++;
        }
        return best.entrySet().stream()
                .map(e -> new PupilTopicScore(e.getKey(), e.getValue()[0], e.getValue()[1]))
                .toList();
    }

    /**
     * «game:juftlash:qadimgi», «starter» va «Kim bu?» (B47, «kimbu:amir-temur») — baho ham,
     * mavzu ham emas (o'yin, kirish sinovi va kun jumbog'i).
     */
    static boolean isGameOrStarter(String scope) {
        return scope != null && (scope.startsWith("game:") || "starter".equals(scope)
                || scope.startsWith("kimbu:"));
    }

    /**
     * «era:temuriylar:hard» → «era:temuriylar»; mikro-dars «lesson:era:temuriylar:3» ham
     * shu mavzuga (B71) tushadi; qolganlari o'zgarmaydi.
     */
    public static String baseScope(String scope) {
        if (scope == null) return "?";
        if (scope.startsWith("lesson:")) {
            String[] parts = scope.split(":");
            return parts.length >= 3 ? parts[1] + ":" + parts[2] : scope;
        }
        if (scope.startsWith("era:")) {
            String[] parts = scope.split(":");
            return parts.length > 2 ? parts[0] + ":" + parts[1] : scope;
        }
        return scope;
    }

    private static int xpSince(List<QuizResult> results, OffsetDateTime since) {
        return results.stream().filter(r -> after(r.getCreatedAt(), since)).mapToInt(QuizResult::getXpEarned).sum();
    }

    private static boolean after(OffsetDateTime t, OffsetDateTime since) {
        return t != null && !t.isBefore(since);
    }

    private static boolean inRange(OffsetDateTime t, OffsetDateTime from, OffsetDateTime to) {
        return t != null && !t.isBefore(from) && t.isBefore(to);
    }

    /**
     * «era:temuriylar:medium» → «Temuriylar davri · o'rta», «hero:amir-temur» → «Amir Temur».
     * {@code ru} — ruscha yorliq (V335): davr/ajdod/film nomi bazadagi ruscha
     * ustundan, u bo'sh bo'lsa o'zbekcha nom qoladi.
     */
    public String labelFor(String scope, boolean ru) {
        if (scope == null) return "?";
        if ("riddle".equals(scope)) return ru ? "Ежедневная загадка" : "Kunlik topishmoq";
        if ("starter".equals(scope)) return ru ? "Первый сундук" : "Birinchi sandiq";
        if (scope.startsWith("lesson:")) {
            // «lesson:era:temuriylar:3» → «Temuriylar davri · dars 4» (indeks 0 dan, ko'rsatish 1 dan)
            String[] parts = scope.split(":");
            String topic = baseScope(scope);
            int number = lessonNumber(parts);
            if (number <= 0 || topic.equals(scope)) return scope;
            return labelFor(topic, ru) + (ru ? " · урок " : " · dars ") + number;
        }
        if (scope.startsWith("kimbu:")) {
            // «Kim bu?» (B47): «kimbu:amir-temur» → «Kim bu? · Amir Temur»
            return heroes.findBySlug(scope.substring("kimbu:".length()))
                    .map(h -> "Kim bu? · " + (ru ? firstNonBlank(h.getNameRu(), h.getNameUz()) : h.getNameUz()))
                    .orElse("Kim bu?");
        }
        if (scope.startsWith("game:")) {
            return gameLabel(scope, ru);
        }
        if (scope.startsWith("assignment:")) {
            // Topshiriq sahifasidagi natija (B57 «Xatolar ustida ish», B91 halol nazorat)
            String id = scope.substring("assignment:".length());
            return (ru ? "Задание №" : "Topshiriq №") + id;
        }
        if (scope.startsWith("hero:")) {
            return heroes.findBySlug(scope.substring(5))
                    .map(h -> ru ? firstNonBlank(h.getNameRu(), h.getNameUz()) : h.getNameUz()).orElse(scope);
        }
        if (scope.startsWith("era:")) {
            String[] parts = scope.split(":");
            String name = eras.findByCode(parts[1])
                    .map(e -> ru ? firstNonBlank(e.getNameRu(), e.getNameUz()) : e.getNameUz()).orElse(parts[1]);
            String level = parts.length > 2 ? switch (parts[2]) {
                case "easy" -> ru ? " · лёгкий" : " · oson";
                case "hard" -> ru ? " · сложный" : " · qiyin";
                default -> ru ? " · средний" : " · o'rta"; } : "";
            return name + level;
        }
        if (scope.startsWith("film:")) {
            try {
                return films.findById(Long.valueOf(scope.substring(5)))
                        .map(f -> ru ? "Фильм: " + firstNonBlank(f.getTitleRu(), f.getTitleUz()) : "Film: " + f.getTitleUz())
                        .orElse(scope);
            } catch (NumberFormatException e) {
                return scope;
            }
        }
        return scope;
    }

    /**
     * O'yin natijasi (B73): «game:juftlash:temuriylar» → «O'yin · Juftlash · Temuriylar davri»
     * (ru: «Игра · Пары · Эпоха Тимуридов»); davr «all» bo'lsa — «barcha davrlar» / «все эпохи».
     * O'yin turi noma'lum bo'lsa scope o'zi qaytadi.
     */
    private String gameLabel(String scope, boolean ru) {
        String[] parts = scope.split(":");
        if (parts.length < 3) return scope;
        return uz.tiriktarix.game.GameRound.GameKind.fromCode(parts[1]).map(kind -> {
            String eraPart = "all".equals(parts[2])
                    ? (ru ? "все эпохи" : "barcha davrlar")
                    : eras.findByCode(parts[2])
                            .map(e -> ru ? firstNonBlank(e.getNameRu(), e.getNameUz()) : e.getNameUz())
                            .orElse(parts[2]);
            return (ru ? "Игра · " + kind.labelRu() : "O'yin · " + kind.labelUz()) + " · " + eraPart;
        }).orElse(scope);
    }

    /** «lesson:era:x:3» → 4 (1 dan boshlab); raqam noto'g'ri bo'lsa 0. */
    private static int lessonNumber(String[] parts) {
        if (parts.length < 4) return 0;
        try {
            return Integer.parseInt(parts[3]) + 1;
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    private static String firstNonBlank(String preferred, String fallback) {
        return preferred == null || preferred.isBlank() ? fallback : preferred;
    }

    /** O'quvchini sinfdan chiqarish — progressi saqlanadi, faqat a'zolik ketadi. */
    @Transactional
    public void removePupil(AuthPrincipal teacher, Long classroomId, Long profileId) {
        Classroom c = ownedClassroom(teacher, classroomId);
        LearnerProfile p = profiles.findById(profileId)
                .filter(x -> c.getId().equals(x.getClassroomId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bu sinfda bunday o'quvchi yo'q"));
        p.setClassroomId(null);
        profiles.save(p);
    }

    @Transactional
    public void delete(AuthPrincipal teacher, Long classroomId) {
        classrooms.delete(ownedClassroom(teacher, classroomId));
    }

    // =============================== O'quvchi ===============================

    @Transactional
    public MyClass join(AuthPrincipal pupil, String code) {
        String normalized = normalizeCode(code);
        Classroom c = classrooms.findByCode(normalized)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Bunday kodli sinf topilmadi. Kodni o'qituvchingdan qayta so'ra."));
        // O'qituvchi hisobi (B52) bolalar mexanikasida qatnashmaydi: sinfga o'quvchi bo'lib kirmaydi
        if (c.ownedBy(pupil.userId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "O'qituvchi o'z sinfiga o'quvchi sifatida qo'shila olmaydi");
        }
        if (pupil.isTeacher()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "O'qituvchi hisobi sinfga o'quvchi sifatida qo'shilmaydi");
        }
        LearnerProfile p = profileOf(pupil);
        Long previous = p.getClassroomId();
        p.setClassroomId(c.getId());
        profiles.save(p);
        // Qo'ng'iroqcha (B29): o'qituvchi yangi o'quvchini ko'radi; o'sha sinfga qayta kirish xabar bermaydi
        if (notifications != null && (previous == null || !previous.equals(c.getId()))) {
            notifications.notifyTeacher(c.getTeacherUserId(), Notification.TEACHER_NEW_PUPIL,
                    NotificationMessages.newPupil(joinedName(p), c.getId()));
        }
        return MyClass.of(c);
    }

    /** Qo'ng'iroqchadagi ism (faqat o'qituvchi ko'radi): ism va familiya, bo'lmasa taxallus. */
    private static String joinedName(LearnerProfile p) {
        String full = ((p.getFirstName() == null ? "" : p.getFirstName()) + " "
                + (p.getLastName() == null ? "" : p.getLastName())).trim();
        return full.isEmpty() ? p.getDisplayName() : full;
    }

    /** Kod bo'yicha sinfning qisqa ko'rinishi; kod {@link #join} dagidek to'g'rilanadi, topilmasa — 404. */
    @Transactional(readOnly = true)
    public ClassPreview preview(String code) {
        Classroom c = classrooms.findByCode(normalizeCode(code))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Bunday kodli sinf topilmadi. Kodni o'qituvchingdan qayta so'ra."));
        return new ClassPreview(c.getCode(), c.getNameUz(), c.getSchoolUz(),
                profiles.countByClassroomId(c.getId()));
    }

    @Transactional
    public void leave(AuthPrincipal pupil) {
        LearnerProfile p = profileOf(pupil);
        p.setClassroomId(null);
        profiles.save(p);
    }

    @Transactional(readOnly = true)
    public MyClass myClass(AuthPrincipal pupil) {
        Long id = profileOf(pupil).getClassroomId();
        return id == null ? null : classrooms.findById(id).map(MyClass::of).orElse(null);
    }

    /**
     * «Vazifalar»: o'qituvchi topshiriqlari (muddati o'tgan / tayinlangan / bajarilgan),
     * kunlik topishmoq va seriya holati — bitta javobda. Topshiriqlar ro'yxatini
     * {@link AssignmentService#mine} beradi (bajarilishni hisoblash va bonus XP o'sha yerda —
     * ikkala joy bir-biriga zid bo'lmasin), bu yerda faqat guruhlanadi.
     */
    @Transactional(readOnly = true)
    public TodoBoard todo(AuthPrincipal pupil, List<AssignmentService.MyAssignment> mine) {
        return todo(pupil, mine, OffsetDateTime.now(TASHKENT));
    }

    /** Vaqt tashqaridan beriladi — sinov soatga bog'lanib qolmasin. */
    TodoBoard todo(AuthPrincipal pupil, List<AssignmentService.MyAssignment> mine, OffsetDateTime now) {
        ZonedDateTime local = now.atZoneSameInstant(TASHKENT);
        LocalDate today = local.toLocalDate();
        LearnerProfile p = profiles.findByClientId(pupil.clientId()).orElse(null);
        boolean riddleDone = p != null && quizResults.existsByProfileIdAndScopeAndCreatedAtAfter(
                p.getId(), "riddle", today.atStartOfDay(TASHKENT).toOffsetDateTime());
        StreakInfo streak = p == null
                ? new StreakInfo(0, false, false)
                : new StreakInfo(p.liveStreak(today), today.equals(p.getLastActiveDate()),
                        streakAtRisk(p.getStreakDays(), p.getLastActiveDate(), p.getStreakShields(), today,
                                local.getHour()));
        return buildTodo(mine == null ? List.of() : mine, riddleDone, streak, now);
    }

    /**
     * Seriya xavf ostida: seriya tirik, bola bugun hali faol emas (kecha faol yoki faqat qalqon
     * ushlab turibdi) va kech tushdi. Qoida bitta joyda — {@link LearnerProfile#streakAtRisk}
     * (profil bilan bir xil), qo'shimcha: soat.
     */
    static boolean streakAtRisk(int streakDays, LocalDate lastActive, int shields, LocalDate today, int hour) {
        return LearnerProfile.streakAtRisk(streakDays, lastActive, shields, today) && hour >= STREAK_WARN_HOUR;
    }

    /** Sof guruhlash: holat muddatdan va bajarilganligidan; ro'yxatlar muddat bo'yicha o'sish tartibida. */
    static TodoBoard buildTodo(List<AssignmentService.MyAssignment> mine, boolean riddleDone,
                               StreakInfo streak, OffsetDateTime now) {
        List<TodoItem> assigned = new ArrayList<>();
        List<TodoItem> overdue = new ArrayList<>();
        List<TodoItem> done = new ArrayList<>();
        OffsetDateTime soonEdge = now.plusHours(SOON_HOURS);
        for (AssignmentService.MyAssignment a : mine) {
            // Halol nazorat (B91): yuborilgan nazorat — «Bajarilgan» da (natijasi yopiq yoki tahlili tayyor);
            // muddatdan keyin qayta yuborib bo'lmaydi, shuning uchun «Muddati o'tgan» ga tushmaydi
            boolean finished = a.status() == AssignmentService.Status.DONE_THRESHOLD
                    || a.answersHidden() || a.reviewReady();
            boolean late = !finished && a.dueAt() != null && a.dueAt().isBefore(now);
            String status = finished ? "DONE" : late ? "OVERDUE" : "ASSIGNED";
            boolean soon = !finished && !late && a.dueAt() != null && !a.dueAt().isAfter(soonEdge);
            String titleRu = a.titleRu() != null && !a.titleRu().isBlank() ? a.titleRu() : a.titleUz();
            TodoItem item = new TodoItem("a" + a.id(), "ASSIGNMENT", a.titleUz(), titleRu, a.dueAt(),
                    a.href(), status, soon, finished && !a.answersHidden() ? a.bestScorePct() : null, a.id(),
                    a.kind() == null ? null : a.kind().name(), a.points(), a.goalPoints(), a.answersHidden());
            (finished ? done : late ? overdue : assigned).add(item);
        }
        Comparator<TodoItem> byDue = Comparator.comparing(TodoItem::dueAt,
                Comparator.nullsLast(Comparator.naturalOrder()));
        assigned.sort(byDue);
        overdue.sort(byDue);
        done.sort(byDue);
        TodoItem riddle = new TodoItem("riddle", "RIDDLE", "Kunlik topishmoq", "Ежедневная загадка", null,
                "/#topishmoq", riddleDone ? "DONE" : "ASSIGNED", false, null, null);
        return new TodoBoard(assigned, overdue, done, riddle, streak, now);
    }

    // ============================== Yordamchilar ==============================

    /** Faqat egasiga: begona sinf so'ralsa — 404, «bor, lekin sizniki emas» deb aytilmaydi. */
    public Classroom ownedClassroom(AuthPrincipal teacher, Long classroomId) {
        return classrooms.findById(classroomId)
                .filter(c -> c.ownedBy(teacher.userId()) || teacher.isAdmin())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Sinf topilmadi"));
    }

    /** Sinf qatorini qulflaydi: shu sinfdagi parallel yozuvlar (maqtovlar) ketma-ket bajariladi. */
    public void lockForUpdate(Long classroomId) {
        classrooms.lockById(classroomId);
    }

    /** Eski nom (PupilProvisioningService shuni ishlatadi) — {@link #ownedClassroom} ga yo'naltiradi. */
    Classroom owned(AuthPrincipal teacher, Long classroomId) {
        return ownedClassroom(teacher, classroomId);
    }

    private LearnerProfile profileOf(AuthPrincipal principal) {
        return profiles.findByClientId(principal.clientId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profil topilmadi"));
    }

    private ClassView view(Classroom c) {
        LocalDate weekAgo = LocalDate.now(TASHKENT).minusDays(7);
        return new ClassView(c.getId(), c.getCode(), c.getNameUz(), c.getSchoolUz(),
                profiles.countByClassroomId(c.getId()),
                profiles.countByClassroomIdAndLastActiveDateAfter(c.getId(), weekAgo));
    }

    private String freshCode() {
        for (int attempt = 0; attempt < 50; attempt++) {
            String code = randomCode(random);
            if (!classrooms.existsByCode(code)) {
                return code;
            }
        }
        throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Sinf kodi tanlanmadi");
    }

    static String randomCode(SecureRandom random) {
        StringBuilder sb = new StringBuilder(CODE_LENGTH);
        for (int i = 0; i < CODE_LENGTH; i++) {
            sb.append(CODE_ALPHABET.charAt(random.nextInt(CODE_ALPHABET.length())));
        }
        return sb.toString();
    }

    /** Bola kichik harf, probel yoki 0/O ni adashtirib yozishi mumkin — to'g'rilab beramiz. */
    public static String normalizeCode(String code) {
        String s = code == null ? "" : code.trim().toUpperCase().replace(" ", "").replace("-", "");
        return s.replace('0', 'O').replace('1', 'I').replace('I', 'J').replace('L', 'J');
    }
}
