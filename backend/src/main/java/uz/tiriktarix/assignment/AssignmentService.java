package uz.tiriktarix.assignment;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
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
import uz.tiriktarix.hero.HeroRepository;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.quiz.QuizResult;
import uz.tiriktarix.quiz.QuizResultRepository;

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

    /**
     * Butun sinf uchun BIR martada yuklangan faktlar (jadval/ro'yxat): har bir bola uchun
     * alohida so'rov (N+1) o'rniga. Kalit — profil id (suhbat uchun clientId).
     */
    private record Facts(Map<Long, List<QuizResult>> quizzes, Map<Long, FilmWatch> watches,
                         Map<String, Conversation> talks, Map<Long, CardSession> cards) {
        static final Facts EMPTY = new Facts(Map.of(), Map.of(), Map.of(), Map.of());
    }

    private static final Pattern CARD_SCOPE = Pattern.compile("^(era|hero):[A-Za-z0-9_-]{1,80}$");

    /** Bola holati: talab bajarilgan / qisman (past natija) / boshlanmagan. */
    public enum Status {
        DONE_THRESHOLD, DONE, NOT_STARTED
    }

    public record CreateRequest(Kind kind, String scope, String titleUz, OffsetDateTime dueAt,
                                Integer minScore, Integer attempts, List<Long> profileIds) {
    }

    /**
     * Sinf ro'yxatidagi topshiriq. {@code targets} — null bo'lsa butun sinf;
     * {@code done} — biror narsa qilganlar, {@code doneWithThreshold} — talabni
     * bajarganlar, {@code notStarted} — hali boshlamaganlar.
     */
    public record AssignmentView(Long id, Kind kind, String scope, String titleUz, String titleRu,
                                 OffsetDateTime dueAt, Integer minScore, Integer attempts, int bonusXp,
                                 OffsetDateTime createdAt, OffsetDateTime closedAt, Integer targets,
                                 int done, int doneWithThreshold, int notStarted, int total) {
    }

    public record GridRow(Long profileId, String displayName, String firstName, String lastName,
                          Status status, Integer bestScorePct, int attempts,
                          OffsetDateTime completedAt, boolean late) {
    }

    public record AssignmentGrid(AssignmentView assignment, List<GridRow> rows) {
    }

    /** O'quvchining o'z topshirig'i; {@code href} — to'g'ridan-to'g'ri «Boshlash» manzili. */
    public record MyAssignment(Long id, Kind kind, String scope, String titleUz, String titleRu,
                               OffsetDateTime dueAt, Integer minScore, int bonusXp, Status status,
                               Integer bestScorePct, OffsetDateTime completedAt, boolean late, String href) {
    }

    /** Hisob natijasi: holat, eng yaxshi foiz, urinishlar soni va talab bajarilgan payt. */
    record Progress(Status status, Integer bestPct, int attempts, OffsetDateTime at) {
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

    public AssignmentService(ClassroomAssignmentRepository assignments, AssignmentTargetRepository targets,
                             AssignmentCompletionRepository completions, CardSessionRepository cardSessions,
                             ClassroomService classroomService, LearnerProfileRepository profiles,
                             QuizResultRepository quizResults, FilmWatchRepository filmWatches,
                             ConversationRepository conversations, HeroRepository heroes,
                             EraRepository eras, FilmRepository films) {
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
    }

    // ============================== O'qituvchi ==============================

    @Transactional
    public AssignmentView create(AuthPrincipal teacher, Long classroomId, CreateRequest request) {
        classroomService.ownedClassroom(teacher, classroomId);
        if (request == null || request.kind() == null || request.scope() == null || request.scope().isBlank()) {
            throw bad("Topshiriq turi va mavzusi kerak");
        }
        Kind kind = request.kind();
        String scope = request.scope().trim();
        OffsetDateTime now = OffsetDateTime.now();
        if (request.dueAt() == null || !request.dueAt().isAfter(now)) {
            throw bad("Muddat kelajakda bo'lsin");
        }
        validateScope(kind, scope);
        // Bonus XP «ko'paytirib» olinmasin: bir sinfda topshiriqlar soni va bir xil topshiriq takrori cheklangan
        if (assignments.countByClassroomIdAndClosedAtIsNull(classroomId) >= MAX_OPEN_PER_CLASS) {
            throw bad("Sinfda ochiq topshiriqlar " + MAX_OPEN_PER_CLASS + " tadan oshmasin — eskilarini yoping");
        }
        if (assignments.existsByClassroomIdAndKindAndScopeAndClosedAtIsNullAndDueAtAfter(
                classroomId, kind, scope, now)) {
            throw bad("Bu mavzu bo'yicha topshiriq allaqachon bor — muddatini uzaytiring yoki uni yoping");
        }
        if (request.profileIds() != null && request.profileIds().size() > MAX_TARGET_PUPILS) {
            throw bad("Bir topshiriqqa " + MAX_TARGET_PUPILS + " tadan ortiq o'quvchi tanlab bo'lmaydi");
        }

        // Faqat sinovlarda (va filmda) natija talab qilinadi; qolganlarida bajarilgani yetarli
        Integer minScore = (kind.isQuiz() || kind == Kind.FILM) ? request.minScore() : null;
        if (minScore != null && (minScore < 1 || minScore > 100)) {
            throw bad("Chegara 1–100 % oralig'ida bo'lsin");
        }
        Integer attempts = (kind.isQuiz() || kind == Kind.FILM) ? request.attempts() : null;
        if (attempts != null && (attempts < 1 || attempts > 20)) {
            throw bad("Urinishlar soni 1–20 bo'lsin");
        }

        String defaultUz = orElse(classroomService.labelFor(scope, false), scope);
        String typed = request.titleUz() == null ? "" : request.titleUz().trim();
        if (typed.length() > MAX_TITLE) {
            throw bad("Sarlavha " + MAX_TITLE + " belgidan oshmasin");
        }
        // O'qituvchi sarlavhani o'zgartirmagan bo'lsa — ruscha sarlavha ham bor; o'zgartirsa — uning so'zi
        boolean untouched = typed.isEmpty() || typed.equals(defaultUz);
        String titleUz = untouched ? defaultUz : typed;
        String titleRu = untouched ? classroomService.labelFor(scope, true) : null;

        List<LearnerProfile> picked = List.of();
        if (request.profileIds() != null && !request.profileIds().isEmpty()) {
            picked = profiles.findAllById(request.profileIds().stream().distinct().toList()).stream()
                    .filter(p -> classroomId.equals(p.getClassroomId()))
                    .toList();
            if (picked.isEmpty()) {
                throw bad("Tanlangan o'quvchilar bu sinfda topilmadi");
            }
        }

        ClassroomAssignment saved = assignments.save(new ClassroomAssignment(classroomId, teacher.userId(),
                kind, scope, titleUz, titleRu, request.dueAt(), minScore, attempts, DEFAULT_BONUS_XP));
        for (LearnerProfile p : picked) {
            targets.save(new AssignmentTarget(saved.getId(), p.getId()));
        }
        return view(saved, profiles.findByClassroomIdOrderByXpDesc(classroomId));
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

    @Transactional
    public AssignmentView extend(AuthPrincipal teacher, Long assignmentId, OffsetDateTime dueAt) {
        ClassroomAssignment a = ownedAssignment(teacher, assignmentId);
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
        assignments.delete(a);
    }

    /** Begona sinf topshirig'i — «yo'q» deb javob beriladi (sinf bilan bir xil siyosat). */
    private ClassroomAssignment ownedAssignment(AuthPrincipal teacher, Long assignmentId) {
        ClassroomAssignment a = assignments.findById(assignmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Topshiriq topilmadi"));
        classroomService.ownedClassroom(teacher, a.getClassroomId());
        return a;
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

            AssignmentCompletion c = done.get(a.getId());
            if (c != null) {
                out.add(mineView(a, Status.DONE_THRESHOLD, c.getBestScorePct(), c.getCompletedAt(), c.isLate()));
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
                out.add(mineView(a, Status.DONE_THRESHOLD, pr.bestPct(), at, late));
            } else {
                out.add(mineView(a, pr.status(), pr.bestPct(), null, false));
            }
        }
        return out;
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
        };
    }

    /** Topshiriq faktlarini butun sinf uchun bir martada yuklaydi (har tur uchun 1–2 so'rov). */
    private Facts loadFacts(ClassroomAssignment a, List<LearnerProfile> pupils) {
        if (pupils.isEmpty()) return Facts.EMPTY;
        List<Long> ids = pupils.stream().map(LearnerProfile::getId).toList();
        OffsetDateTime since = a.getCreatedAt();
        switch (a.getKind()) {
            case QUIZ_ERA, QUIZ_HERO -> {
                return new Facts(groupByProfile(quizResults
                        .findByProfileIdInAndScopeStartingWithAndCreatedAtAfter(ids, a.getScope() + ":", since)),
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
                        Status.DONE_THRESHOLD, c.getBestScorePct(), pr.attempts(), c.getCompletedAt(), c.isLate()));
            } else {
                boolean late = pr.status() != Status.NOT_STARTED && pr.at() != null && pr.at().isAfter(a.getDueAt());
                rows.add(new GridRow(p.getId(), p.getDisplayName(), p.getFirstName(), p.getLastName(),
                        pr.status(), pr.bestPct(), pr.attempts(), pr.at(), late));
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
                rows.size() - notStarted, withThreshold, notStarted, rows.size());
    }

    private static MyAssignment mineView(ClassroomAssignment a, Status status, Integer bestPct,
                                         OffsetDateTime completedAt, boolean late) {
        return new MyAssignment(a.getId(), a.getKind(), a.getScope(), a.getTitleUz(), a.getTitleRu(),
                a.getDueAt(), a.getMinScore(), a.getBonusXp(), status, bestPct, completedAt, late,
                hrefFor(a.getKind(), a.getScope()));
    }

    /**
     * «Boshlash» tugmasi qayerga olib borishi — to'g'ridan-to'g'ri topshiriq mavzusiga:
     * kutubxona davr/ajdod filtri bilan (shunda to'plam tugatilgani aynan shu mavzu
     * deb yoziladi), ajdod mini-testi {@code ?mini=1} bilan darrov boshlanadi, film —
     * tanlangan holda.
     */
    static String hrefFor(Kind kind, String scope) {
        String rest = scope.contains(":") ? scope.substring(scope.indexOf(':') + 1) : scope;
        return switch (kind) {
            case QUIZ_ERA -> "/testlar?era=" + rest;
            case QUIZ_HERO -> "/qahramonlar/" + rest + "?mini=1";
            case HERO_TALK -> "/qahramonlar/" + rest;
            case FILM -> "/filmlar?film=" + rest;
            case CARDS -> scope.startsWith("hero:") ? "/kutubxona?ajdod=" + rest : "/kutubxona?davr=" + rest;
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
        };
        if (!ok) {
            throw bad("Mavzu topilmadi");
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
}
