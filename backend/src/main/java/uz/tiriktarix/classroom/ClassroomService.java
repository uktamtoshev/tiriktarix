package uz.tiriktarix.classroom;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.Map;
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
import uz.tiriktarix.profile.AchievementService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.profile.Levels;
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
    static final String CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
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
                           AvatarService.AvatarLook avatar) {
    }

    /** Sinf ro'yxatidagi sinf. {@code activeWeek} — oxirgi 7 kunda faol bolalar. */
    public record ClassView(Long id, String code, String nameUz, String schoolUz, long pupils, long activeWeek) {
    }

    /**
     * Mavzu bo'yicha sinf natijasi. Davr sinovlarida qiyinlik darajasi
     * ({@code era:temuriylar:hard}) birlashtiriladi — o'qituvchiga «Temuriylar
     * davri qiyin kelyapti» muhim, «qiyin variant qiyin kelyapti» emas.
     */
    public record TopicStat(String scope, String label, String labelRu, long attempts, long pupils, int avgScorePct) {
    }

    /**
     * Sinf hisoboti: o'quvchilar, to'rt haftalik jamlanma, mavzular
     * (eng zaifi birinchi) va sinf eng ko'p gaplashgan ajdodlar.
     */
    public record ClassReport(ClassView classroom, List<PupilRow> pupils, List<WeekActivity> weeks,
                              List<TopicStat> topics, List<HeroTalk> heroes) {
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
                              List<AchievementService.Achievement> achievements, List<FilmRow> films) {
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
    private final SecureRandom random = new SecureRandom();

    public ClassroomService(ClassroomRepository classrooms, LearnerProfileRepository profiles,
                            QuizResultRepository quizResults, ConversationRepository conversations,
                            HeroRepository heroes, EraRepository eras, FilmRepository films,
                            FilmWatchRepository filmWatches, AchievementService achievements,
                            AvatarService avatars) {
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

    @Transactional(readOnly = true)
    public List<ClassView> mine(AuthPrincipal teacher) {
        return classrooms.findByTeacherUserIdOrderByCreatedAtAsc(teacher.userId())
                .stream().map(this::view).toList();
    }

    @Transactional(readOnly = true)
    public ClassReport report(AuthPrincipal teacher, Long classroomId) {
        Classroom c = ownedClassroom(teacher, classroomId);
        OffsetDateTime now = OffsetDateTime.now(TASHKENT);
        Gathered g = gather(c, now);
        return new ClassReport(view(c), g.rows(), weeks(g.results(), g.talks(), now),
                topics(g.results()), heroTalks(g.talks(), CLASS_TOP_HEROES));
    }

    /** Sinf bo'yicha yig'ilgan xom ma'lumot: qatorlar va ular tuzilgan ro'yxatlar. */
    private record Gathered(List<PupilRow> rows, List<QuizResult> results, List<Conversation> talks) {
    }

    private Gathered gather(Classroom c, OffsetDateTime now) {
        List<PupilRow> rows = new ArrayList<>();
        List<QuizResult> allResults = new ArrayList<>();
        List<Conversation> allTalks = new ArrayList<>();
        for (LearnerProfile p : profiles.findByClassroomIdOrderByXpDesc(c.getId())) {
            List<QuizResult> results = quizResults.findByProfileIdOrderByCreatedAtDesc(p.getId());
            List<Conversation> talks = conversations.findByClientId(p.getClientId());
            rows.add(row(p, now, results, talks));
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

    private PupilRow row(LearnerProfile p, OffsetDateTime now,
                         List<QuizResult> results, List<Conversation> talks) {
        OffsetDateTime weekAgo = now.minusDays(7);
        OffsetDateTime monthAgo = now.minusDays(30);
        Levels.LevelInfo lvl = Levels.of(p.getXp());

        int asked = results.stream().mapToInt(QuizResult::getTotal).sum();
        int correct = results.stream().mapToInt(QuizResult::getScore).sum();
        Integer avg = asked == 0 ? null : (int) Math.round(100.0 * correct / asked);
        long perfect = results.stream().filter(r -> r.getTotal() > 0 && r.getScore() == r.getTotal()).count();
        long heroesTalked = talks.stream().map(Conversation::getHeroId).distinct().count();
        long filmsDone = filmWatches.findByProfileId(p.getId()).stream()
                .filter(fw -> fw.getCompletedAt() != null).count();
        List<AchievementService.Achievement> earned = achievements.compute(achievements.inputsFor(p, results, talks));

        return new PupilRow(p.getId(), p.getDisplayName(), p.getFirstName(), p.getLastName(),
                p.getXp(), lvl.level(), lvl.rankUz(), lvl.rankRu(), p.getStreakDays(), p.getLastActiveDate(),
                results.size(),
                results.stream().filter(r -> after(r.getCreatedAt(), weekAgo)).count(),
                heroesTalked,
                talks.stream().filter(t -> after(t.getStartedAt(), weekAgo)).count(),
                talks.size(),
                xpSince(results, weekAgo), xpSince(results, monthAgo), avg, perfect, filmsDone,
                earned.stream().filter(AchievementService.Achievement::earned).count(), earned.size(),
                avatars.lookOf(p.getClientId()));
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

        return new PupilDetail(row(p, now, results, talks), p.getSchoolUz(), c.getNameUz(), c.getId(),
                rank, Math.max(classmates.size(), 1), lvl.xpIntoLevel(), lvl.xpForNext(),
                weeks(results, talks, now), quizzes, heroTalks(talks, Integer.MAX_VALUE),
                achievements.compute(achievements.inputsFor(p, results, talks)), filmRows);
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

    /** Mavzular bo'yicha sinf natijasi — eng zaifi birinchi, teng bo'lsa ko'p yechilgani. */
    List<TopicStat> topics(List<QuizResult> results) {
        Map<String, List<QuizResult>> byScope = new LinkedHashMap<>();
        for (QuizResult r : results) {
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
                            (int) Math.round(100.0 * correct / asked));
                })
                .sorted((a, b) -> a.avgScorePct() != b.avgScorePct()
                        ? Integer.compare(a.avgScorePct(), b.avgScorePct())
                        : Long.compare(b.attempts(), a.attempts()))
                .toList();
    }

    /** «era:temuriylar:hard» → «era:temuriylar»; qolganlari o'zgarmaydi. */
    static String baseScope(String scope) {
        if (scope == null) return "?";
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
        LearnerProfile p = profileOf(pupil);
        p.setClassroomId(c.getId());
        profiles.save(p);
        return MyClass.of(c);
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

    // ============================== Yordamchilar ==============================

    /** Faqat egasiga: begona sinf so'ralsa — 404, «bor, lekin sizniki emas» deb aytilmaydi. */
    public Classroom ownedClassroom(AuthPrincipal teacher, Long classroomId) {
        return classrooms.findById(classroomId)
                .filter(c -> c.ownedBy(teacher.userId()) || teacher.isAdmin())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Sinf topilmadi"));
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
    static String normalizeCode(String code) {
        String s = code == null ? "" : code.trim().toUpperCase().replace(" ", "").replace("-", "");
        return s.replace('0', 'O').replace('1', 'I').replace('I', 'J').replace('L', 'J');
    }
}
