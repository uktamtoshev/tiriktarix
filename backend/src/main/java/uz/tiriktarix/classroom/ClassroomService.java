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
 * egasi tekshiriladi ({@link #owned}). Bolaning haqiqiy ismi shu yerda
 * ko'rinadi (reytingda ko'rinmaydi): sinf o'qituvchisi bolani baribir
 * biladi, taxallus bo'yicha topish esa ish emas.
 */
@Service
public class ClassroomService {

    /** Kod alifbosi: adashtiradigan 0/O, 1/I/L yo'q — bola doskadan ko'chiradi. */
    static final String CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    static final int CODE_LENGTH = 6;

    /** Hisobotdagi bitta o'quvchi. */
    public record PupilRow(Long profileId, String displayName, String firstName, String lastName,
                           int xp, int level, String rankUz, int streakDays, LocalDate lastActiveDate,
                           long quizzesTotal, long quizzesWeek, long heroesTalked, long chatsWeek) {
    }

    public record ClassView(Long id, String code, String nameUz, String schoolUz, long pupils) {
    }

    public record ClassReport(ClassView classroom, List<PupilRow> pupils) {
    }

    // ===== Bitta o'quvchi haqida batafsil (o'qituvchi platformasi) =====

    /** Bir hafta: 0 — joriy hafta, 1 — o'tgan hafta, … */
    public record WeekActivity(int weeksAgo, long quizzes, long chats, long xp) {
    }

    /** Test natijasi, mavzu nomi bilan («Temuriylar davri — o'rta», «Amir Temur», «Kunlik topishmoq»). */
    public record QuizRow(OffsetDateTime at, String scopeLabel, int score, int total, int xp) {
    }

    public record HeroTalk(String slug, String nameUz, long conversations, OffsetDateTime last) {
    }

    public record FilmRow(String titleUz, OffsetDateTime startedAt, OffsetDateTime completedAt) {
    }

    public record PupilDetail(PupilRow pupil, String schoolUz, String classroomName, Long classroomId,
                              List<WeekActivity> weeks, List<QuizRow> quizzes, List<HeroTalk> heroes,
                              List<AchievementService.Achievement> achievements, List<FilmRow> films) {
    }

    /** O'quvchi tomonidan ko'rinadigan sinf. */
    public record MyClass(Long id, String code, String nameUz, String schoolUz) {
        static MyClass of(Classroom c) {
            return new MyClass(c.getId(), c.getCode(), c.getNameUz(), c.getSchoolUz());
        }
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
    private final SecureRandom random = new SecureRandom();

    public ClassroomService(ClassroomRepository classrooms, LearnerProfileRepository profiles,
                            QuizResultRepository quizResults, ConversationRepository conversations,
                            HeroRepository heroes, EraRepository eras, FilmRepository films,
                            FilmWatchRepository filmWatches, AchievementService achievements) {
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
        Classroom c = owned(teacher, classroomId);
        OffsetDateTime weekAgo = OffsetDateTime.now(TASHKENT).minusDays(7);
        List<PupilRow> rows = profiles.findByClassroomIdOrderByXpDesc(c.getId()).stream()
                .map(p -> row(p, weekAgo))
                .toList();
        return new ClassReport(view(c), rows);
    }

    private PupilRow row(LearnerProfile p, OffsetDateTime weekAgo) {
        Levels.LevelInfo lvl = Levels.of(p.getXp());
        return new PupilRow(p.getId(), p.getDisplayName(), p.getFirstName(), p.getLastName(),
                p.getXp(), lvl.level(), lvl.rankUz(), p.getStreakDays(), p.getLastActiveDate(),
                quizResults.countByProfileId(p.getId()),
                quizResults.countByProfileIdAndCreatedAtAfter(p.getId(), weekAgo),
                conversations.countDistinctHeroesByClientId(p.getClientId()),
                conversations.countByClientIdAndStartedAtAfter(p.getClientId(), weekAgo));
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

        // Haftalar: 0 — joriy, 3 — uch hafta oldin
        List<WeekActivity> weeks = new ArrayList<>();
        for (int w = 0; w < 4; w++) {
            OffsetDateTime from = now.minusDays(7L * (w + 1));
            OffsetDateTime to = now.minusDays(7L * w);
            long q = results.stream().filter(r -> inRange(r.getCreatedAt(), from, to)).count();
            long xp = results.stream().filter(r -> inRange(r.getCreatedAt(), from, to)).mapToLong(QuizResult::getXpEarned).sum();
            long ch = talks.stream().filter(t -> inRange(t.getStartedAt(), from, to)).count();
            weeks.add(new WeekActivity(w, q, ch, xp));
        }

        List<QuizRow> quizzes = results.stream().limit(50)
                .map(r -> new QuizRow(r.getCreatedAt(), scopeLabel(r.getScope()), r.getScore(), r.getTotal(), r.getXpEarned()))
                .toList();

        // Ajdodlar bo'yicha guruhlab: nechta suhbat, oxirgisi qachon
        Map<Long, List<Conversation>> byHero = new LinkedHashMap<>();
        for (Conversation t : talks) {
            byHero.computeIfAbsent(t.getHeroId(), k -> new ArrayList<>()).add(t);
        }
        List<HeroTalk> heroTalks = byHero.entrySet().stream()
                .map(e -> {
                    Hero h = heroes.findById(e.getKey()).orElse(null);
                    OffsetDateTime last = e.getValue().stream().map(Conversation::getStartedAt)
                            .filter(x -> x != null).max(OffsetDateTime::compareTo).orElse(null);
                    return new HeroTalk(h == null ? null : h.getSlug(), h == null ? "?" : h.getNameUz(),
                            e.getValue().size(), last);
                })
                .sorted((a, b) -> Long.compare(b.conversations(), a.conversations()))
                .toList();

        int perfect = (int) results.stream().filter(r -> r.getTotal() > 0 && r.getScore() == r.getTotal()).count();
        int totalQuestions = results.stream().mapToInt(QuizResult::getTotal).sum();
        boolean riddle = results.stream().anyMatch(r -> "riddle".equals(r.getScope()) && r.getScore() > 0);
        List<AchievementService.Achievement> earned = achievements.compute(new AchievementService.Inputs(
                p.getXp(), p.getStreakDays(), results.size(), perfect, totalQuestions,
                talks.size(), byHero.size(), riddle));

        List<FilmRow> filmRows = filmWatches.findByProfileId(p.getId()).stream()
                .map(fw -> new FilmRow(films.findById(fw.getFilmId()).map(f -> f.getTitleUz()).orElse("?"),
                        fw.getStartedAt(), fw.getCompletedAt()))
                .toList();

        return new PupilDetail(row(p, now.minusDays(7)), p.getSchoolUz(), c.getNameUz(), c.getId(),
                weeks, quizzes, heroTalks, earned, filmRows);
    }

    private static boolean inRange(OffsetDateTime t, OffsetDateTime from, OffsetDateTime to) {
        return t != null && !t.isBefore(from) && t.isBefore(to);
    }

    /** «era:temuriylar:medium» → «Temuriylar davri · o'rta», «hero:amir-temur» → «Amir Temur». */
    private String scopeLabel(String scope) {
        if (scope == null) return "?";
        if ("riddle".equals(scope)) return "Kunlik topishmoq";
        if (scope.startsWith("hero:")) {
            return heroes.findBySlug(scope.substring(5)).map(Hero::getNameUz).orElse(scope);
        }
        if (scope.startsWith("era:")) {
            String[] parts = scope.split(":");
            String name = eras.findByCode(parts[1]).map(e -> e.getNameUz()).orElse(parts[1]);
            String level = parts.length > 2 ? switch (parts[2]) {
                case "easy" -> " · oson"; case "hard" -> " · qiyin"; default -> " · o'rta"; } : "";
            return name + level;
        }
        if (scope.startsWith("film:")) {
            try {
                return films.findById(Long.valueOf(scope.substring(5))).map(f -> "Film: " + f.getTitleUz()).orElse(scope);
            } catch (NumberFormatException e) {
                return scope;
            }
        }
        return scope;
    }

    /** O'quvchini sinfdan chiqarish — progressi saqlanadi, faqat a'zolik ketadi. */
    @Transactional
    public void removePupil(AuthPrincipal teacher, Long classroomId, Long profileId) {
        Classroom c = owned(teacher, classroomId);
        LearnerProfile p = profiles.findById(profileId)
                .filter(x -> c.getId().equals(x.getClassroomId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bu sinfda bunday o'quvchi yo'q"));
        p.setClassroomId(null);
        profiles.save(p);
    }

    @Transactional
    public void delete(AuthPrincipal teacher, Long classroomId) {
        classrooms.delete(owned(teacher, classroomId));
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
    private Classroom owned(AuthPrincipal teacher, Long classroomId) {
        return classrooms.findById(classroomId)
                .filter(c -> c.ownedBy(teacher.userId()) || teacher.isAdmin())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Sinf topilmadi"));
    }

    private LearnerProfile profileOf(AuthPrincipal principal) {
        return profiles.findByClientId(principal.clientId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profil topilmadi"));
    }

    private ClassView view(Classroom c) {
        return new ClassView(c.getId(), c.getCode(), c.getNameUz(), c.getSchoolUz(),
                profiles.countByClassroomId(c.getId()));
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
