package uz.tiriktarix.assignment;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.assignment.ClassroomAssignment.Kind;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.classroom.Classroom;
import uz.tiriktarix.classroom.ClassroomRepository;
import uz.tiriktarix.classroom.ClassroomService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.quiz.QuizQuestion;
import uz.tiriktarix.quiz.QuizService;

/**
 * Kirishsiz qisqa havola orqali topshiriq (B77): {@code tiriktarix.uz/v/K7P3}.
 *
 * <p>HAQIQAT: sinfda 30 bola, 10 ta telefon, yarmida hisob yo'q. Bola faqat ismini yozib
 * testni yechadi; hisob ochilmaydi, aloqa ma'lumoti yig'ilmaydi. Baho va XP MAVJUD
 * {@link QuizService#submit} orqali bolaning anonim profiliga yoziladi (saytdagi har qanday
 * mehmon kabi). Keyin shu brauzerdan ro'yxatdan o'tsa, ro'yxatdan o'tish anonim profilni
 * hisobga biriktiradi — shu sabab sinov natijalari (quiz_results) bola sinfga kirgach
 * topshiriq hisobida o'zi ko'rinadi, {@link #claim} esa faqat mehmon qatorini «bog'langan»
 * deb belgilaydi.
 *
 * <p>Kirgan o'quvchi (shu sinf a'zosi) ism so'ralmaydi va mehmon qatori yozilmaydi: natija
 * oddiy sinov kabi, topshiriq hisobi uni o'zi ko'radi. Boshqa sinfdagi (yoki sinfsiz,
 * o'qituvchi) kirgan hisob — mehmon sifatida ishlanadi.
 *
 * <p>Suiiste'moldan himoya: IP bo'yicha tezlik chegarasi {@link GuestAssignmentController} da
 * ({@code IpRateLimiter}), ism uzunligi, (topshiriq, brauzer) yagonaligi, topshiriq boshiga
 * {@value #MAX_GUESTS} qator chegarasi; o'qituvchi keraksiz qatorni {@link #remove} bilan o'chiradi.
 * Sinf nomi faqat shu sinf a'zosiga ko'rinadi (kod topib olinsa ham sinf nomi oshkor bo'lmasin).
 */
@Service
public class GuestAssignmentService {

    /** Havola kodi uzunligi: 31^4 ≈ 920 ming kombinatsiya. */
    static final int CODE_LENGTH = 4;
    /** Bitta topshiriqdagi mehmon qatorlari chegarasi (jadval to'lib ketmasin). */
    static final int MAX_GUESTS = 300;
    /** Mehmon testi doim OSON (taymersiz, maslahat ruxsat): kirishsiz bola uchun eng yumshoq rejim. */
    static final QuizService.Difficulty GUEST_DIFFICULTY = QuizService.Difficulty.EASY;
    /** Ism: harf/raqam bilan boshlanadi, 2–40 belgi; apostrof (o'zbek ʻ ham), chiziqcha va bo'shliq mumkin. */
    private static final Pattern NAME = Pattern.compile("^[\\p{L}\\p{N}][\\p{L}\\p{N}'’‘ʻʼ`\\- ]{1,39}$");
    private static final Pattern HAS_LETTER = Pattern.compile("\\p{L}");
    /** Brauzer clientId si: UUID (36 belgi). */
    static final int CLIENT_ID_LENGTH = 36;
    private static final Pattern CLIENT_ID = Pattern.compile("^[A-Za-z0-9\\-]{36}$");

    /** Havola ochilganda mijozga beriladigan ko'rinish (to'g'ri javoblarsiz). */
    public record GuestAssignmentView(String code, Long assignmentId, String titleUz, String titleRu,
                                      String scope, String difficulty, String classroomName,
                                      OffsetDateTime dueAt, boolean member,
                                      List<QuizService.QuestionDto> questions) {
    }

    public record SubmitRequest(String displayName, String anonymousClientId,
                                List<QuizService.AnswerItem> answers) {
    }

    /** Sinov natijasi + mehmon belgisi (JSON tekis: SubmitResult maydonlari va {@code guest}). */
    public record GuestSubmitResult(@JsonUnwrapped QuizService.SubmitResult result, boolean guest) {
    }

    /** O'qituvchi ko'radigan mehmon qatori. */
    public record GuestRow(Long id, String displayName, int score, int total, int xpEarned,
                           OffsetDateTime at, Long attachedProfileId, String attachedName) {
    }

    /** {@code counted} — natija topshiriq jadvaliga tushdimi (chegaradan past natija tushmaydi). */
    public record AttachResult(Long attachedProfileId, boolean counted) {
    }

    private final ClassroomAssignmentRepository assignments;
    private final AssignmentGuestResultRepository guests;
    private final AssignmentService assignmentService;
    private final QuizService quizService;
    private final ClassroomRepository classrooms;
    private final LearnerProfileRepository profiles;

    public GuestAssignmentService(ClassroomAssignmentRepository assignments,
                                  AssignmentGuestResultRepository guests,
                                  AssignmentService assignmentService, QuizService quizService,
                                  ClassroomRepository classrooms, LearnerProfileRepository profiles) {
        this.assignments = assignments;
        this.guests = guests;
        this.assignmentService = assignmentService;
        this.quizService = quizService;
        this.classrooms = classrooms;
        this.profiles = profiles;
    }

    // ============================ Kod ============================

    /** Tasodifiy 4 belgili kod; alifbo sinf kodi bilan bir xil (0/O, 1/I/L yo'q). */
    static String randomCode(SecureRandom random) {
        StringBuilder sb = new StringBuilder(CODE_LENGTH);
        for (int i = 0; i < CODE_LENGTH; i++) {
            sb.append(ClassroomService.CODE_ALPHABET.charAt(random.nextInt(ClassroomService.CODE_ALPHABET.length())));
        }
        return sb.toString();
    }

    // ============================ Ochiq (mehmon) ============================

    /**
     * Havolani ochish: topshiriq ma'lumoti va savollar (to'g'ri javobsiz). {@code principal}
     * ixtiyoriy: shu sinf o'quvchisi bo'lsa {@code member=true} — mijoz ism so'ramaydi.
     */
    @Transactional(readOnly = true)
    public GuestAssignmentView open(String code, AuthPrincipal principal) {
        ClassroomAssignment a = byCode(code);
        List<QuizService.QuestionDto> questions = questionsOf(a);
        if (questions.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bu topshiriq uchun savollar hali yo'q");
        }
        boolean member = memberProfile(a, principal) != null;
        String className = member
                ? classrooms.findById(a.getClassroomId()).map(Classroom::getNameUz).orElse("") : "";
        return new GuestAssignmentView(a.getGuestCode(), a.getId(), a.getTitleUz(), a.getTitleRu(), a.getScope(),
                GUEST_DIFFICULTY.name(), className, a.getDueAt(), member, questions);
    }

    /**
     * Javoblarni qabul qilish. Sinf a'zosi kirgan bo'lsa — oddiy sinov natijasi (mehmon qatori
     * yo'q). Aks holda ism va clientId talab qilinadi; (topshiriq, brauzer) uchun bitta qator,
     * qayta urinish eng yaxshi natijani yangilaydi.
     */
    @Transactional
    public GuestSubmitResult submit(String code, SubmitRequest request, AuthPrincipal principal) {
        ClassroomAssignment a = byCode(code);
        if (request == null || request.answers() == null || request.answers().isEmpty()) {
            throw bad("Javoblar bo'sh");
        }
        LearnerProfile member = memberProfile(a, principal);
        if (member != null) {
            return new GuestSubmitResult(score(member.getClientId(), a, request.answers()), false);
        }

        // Ism va clientId — natija hisoblanishidan OLDIN tekshiriladi: yomon ism XP bermasin
        String name = validName(request.displayName());
        String clientId = validClientId(request.anonymousClientId());
        // Hisobga bog'langan profil nomidan faqat uning egasi yozishi mumkin (ProfileController kabi)
        LearnerProfile existing = profiles.findByClientId(clientId).orElse(null);
        if (existing != null && existing.getUserId() != null
                && (principal == null || !clientId.equals(principal.clientId()))) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Avval tizimga kiring");
        }
        AssignmentGuestResult row = guests.findByAssignmentIdAndAnonymousClientId(a.getId(), clientId).orElse(null);
        if (row == null && guests.countByAssignmentId(a.getId()) >= MAX_GUESTS) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Bu topshiriqqa juda ko'p natija yuborilgan. O'qituvchingga ayt");
        }

        QuizService.SubmitResult result = score(clientId, a, request.answers());
        if (row == null) {
            row = new AssignmentGuestResult(a.getId(), name, clientId, result.score(), result.total(),
                    result.xpEarned());
            // Allaqachon hisobli bola (kirib, lekin boshqa sinfda): natija darrov hisobiga bog'langan
            if (existing != null && existing.getUserId() != null) {
                row.setAttachedProfileId(existing.getId());
            }
        } else {
            row.retry(name, result.score(), result.total(), result.xpEarned());
        }
        guests.save(row);
        return new GuestSubmitResult(result, true);
    }

    // ============================ O'qituvchi ============================

    /** Topshiriqning mehmon natijalari (yangisi birinchi). Begona sinf topshirig'i — 404. */
    @Transactional(readOnly = true)
    public List<GuestRow> list(AuthPrincipal teacher, Long assignmentId) {
        ClassroomAssignment a = assignmentService.ownedAssignment(teacher, assignmentId);
        List<AssignmentGuestResult> rows = guests.findByAssignmentIdOrderByCreatedAtDesc(assignmentId);
        List<Long> profileIds = rows.stream().map(AssignmentGuestResult::getAttachedProfileId)
                .filter(i -> i != null).distinct().toList();
        Map<Long, LearnerProfile> byId = profileIds.isEmpty() ? Map.of()
                : profiles.findAllById(profileIds).stream()
                        .collect(Collectors.toMap(LearnerProfile::getId, Function.identity(), (x, y) -> x));
        // Map.of() null kalitni qabul qilmaydi: bog'lanmagan mehmon (attachedProfileId == null) — odatiy holat
        return rows.stream().map(g -> new GuestRow(g.getId(), g.getDisplayName(), g.getScore(), g.getTotal(),
                g.getXpEarned(), g.getCreatedAt(), g.getAttachedProfileId(),
                nameOf(g.getAttachedProfileId() == null ? null : byId.get(g.getAttachedProfileId()),
                        a.getClassroomId()))).toList();
    }

    /** Keraksiz (masalan, haqoratli) mehmon qatorini o'chirish. Begona sinf topshirig'i yoki qatori — 404. */
    @Transactional
    public void remove(AuthPrincipal teacher, Long assignmentId, Long guestId) {
        assignmentService.ownedAssignment(teacher, assignmentId);
        AssignmentGuestResult g = guests.findById(guestId)
                .filter(x -> assignmentId.equals(x.getAssignmentId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mehmon natijasi topilmadi"));
        guests.delete(g);
    }

    /**
     * Mehmon natijasini ro'yxatdagi bolaga bog'lash. Topshiriq o'qituvchiniki, bola esa shu
     * sinfniki bo'lishi shart (aks holda 404); allaqachon bog'langan natija — 409.
     */
    @Transactional
    public AttachResult attach(AuthPrincipal teacher, Long assignmentId, Long guestId, Long profileId) {
        ClassroomAssignment a = assignmentService.ownedAssignment(teacher, assignmentId);
        AssignmentGuestResult g = guests.findById(guestId)
                .filter(x -> assignmentId.equals(x.getAssignmentId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mehmon natijasi topilmadi"));
        LearnerProfile pupil = profileId == null ? null : profiles.findById(profileId)
                .filter(p -> a.getClassroomId().equals(p.getClassroomId())).orElse(null);
        if (pupil == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "O'quvchi bu sinfda topilmadi");
        }
        if (g.getAttachedProfileId() != null || guests.attachIfFree(g.getId(), pupil.getId()) == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Bu natija allaqachon bog'langan");
        }
        boolean counted = assignmentService.recordResult(pupil, a, g.getScore(), g.getTotal(), g.getCreatedAt());
        return new AttachResult(pupil.getId(), counted);
    }

    // ============================ Ro'yxatdan o'tish ============================

    /**
     * Bola shu brauzerdan ro'yxatdan o'tdi ({@code AuthService.register}): anonim profil
     * hisobga biriktirilgan bo'lsa, hali bog'lanmagan mehmon qatorlari shu profilga bog'lanadi.
     * Profil boshqa clientId bilan ochilgan bo'lsa (anonim profil band edi) — tegilmaydi:
     * natija boshqa bolaniki bo'lishi mumkin.
     *
     * @return bog'langan qatorlar soni
     */
    @Transactional
    public int claim(String anonymousClientId, LearnerProfile profile) {
        if (anonymousClientId == null || anonymousClientId.isBlank() || profile == null
                || !anonymousClientId.equals(profile.getClientId())) {
            return 0;
        }
        List<AssignmentGuestResult> rows = guests.findByAnonymousClientIdAndAttachedProfileIdIsNull(anonymousClientId);
        for (AssignmentGuestResult g : rows) {
            g.setAttachedProfileId(profile.getId());
        }
        if (!rows.isEmpty()) {
            guests.saveAll(rows);
        }
        return rows.size();
    }

    // ============================ Yordamchilar ============================

    /** Kod to'g'rilanadi (kichik harf, probel) va topshiriq topiladi; yopilgan — 410. */
    private ClassroomAssignment byCode(String code) {
        String normalized = ClassroomService.normalizeCode(code);
        ClassroomAssignment a = normalized.length() == CODE_LENGTH ? assignments.findByGuestCode(normalized).orElse(null) : null;
        if (a == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bunday havola topilmadi");
        }
        if (a.getClosedAt() != null) {
            throw new ResponseStatusException(HttpStatus.GONE, "Bu topshiriq yopilgan");
        }
        return a;
    }

    /** Topshiriq savollari: mavzu bo'yicha tasodifiy yoki o'qituvchi tanlagan ro'yxat; boshqa tur — 400. */
    private List<QuizService.QuestionDto> questionsOf(ClassroomAssignment a) {
        if (a.getKind() == Kind.QUESTIONS) {
            return assignmentService.fixedQuestions(a).stream().map(QuizService.QuestionDto::from).toList();
        }
        // Halol nazorat (B91): mehmonda variant uchun profil yo'q, umumiy /v/ esa javobni darrov ko'rsatadi
        if (a.getKind() == Kind.HERO_TALK || a.getKind() == Kind.CARDS || a.getKind() == Kind.GAME || a.isHonest()) {
            throw bad("Bu topshiriq havola orqali yechilmaydi");
        }
        return quizService.questionsFor(a.getScope());
    }

    /** Kirgan hisobning profili, agar u shu topshiriq sinfida bo'lsa; aks holda null (mehmon sifatida). */
    private LearnerProfile memberProfile(ClassroomAssignment a, AuthPrincipal principal) {
        if (principal == null || principal.clientId() == null) {
            return null;
        }
        return profiles.findByClientId(principal.clientId())
                .filter(p -> a.getClassroomId().equals(p.getClassroomId())).orElse(null);
    }

    /** Baho va XP: mavjud sinov mexanizmi orqali. */
    private QuizService.SubmitResult score(String clientId, ClassroomAssignment a,
                                           List<QuizService.AnswerItem> answers) {
        if (a.getKind() == Kind.QUESTIONS) {
            List<Long> ids = assignmentService.fixedQuestions(a).stream().map(QuizQuestion::getId).toList();
            return quizService.submitAssignment(clientId, a.getId(), ids, answers);
        }
        // Halol nazorat (B91): mehmonda variant uchun profil yo'q, umumiy /v/ esa javobni darrov ko'rsatadi
        if (a.getKind() == Kind.HERO_TALK || a.getKind() == Kind.CARDS || a.getKind() == Kind.GAME || a.isHonest()) {
            throw bad("Bu topshiriq havola orqali yechilmaydi");
        }
        return quizService.submit(clientId, a.getScope(), GUEST_DIFFICULTY, answers);
    }

    /** Ism: bo'shliqlar tuzatiladi, 2–40 belgi, harf bo'lishi shart (faqat raqam yoki @ bo'lmaydi). */
    static String validName(String raw) {
        String name = raw == null ? "" : raw.trim().replaceAll("\\s+", " ");
        if (!NAME.matcher(name).matches() || !HAS_LETTER.matcher(name).find()) {
            throw bad("Ism 2–40 ta harf bo'lsin");
        }
        return name;
    }

    private static String validClientId(String raw) {
        if (raw == null || !CLIENT_ID.matcher(raw).matches()) {
            throw bad("Brauzer aniqlanmadi — sahifani yangilab ko'ring");
        }
        return raw;
    }

    /**
     * Bog'langan bola ismi (o'qituvchi uchun): FAQAT shu sinf a'zosining ism-familiyasi.
     * Boshqa sinfdagi yoki sinfsiz hisobning haqiqiy ismi oshkor bo'lmaydi — taxallus ko'rsatiladi.
     */
    private static String nameOf(LearnerProfile p, Long classroomId) {
        if (p == null) {
            return null;
        }
        boolean inClass = classroomId != null && classroomId.equals(p.getClassroomId());
        String full = !inClass ? "" : ((p.getFirstName() == null ? "" : p.getFirstName()) + " "
                + (p.getLastName() == null ? "" : p.getLastName())).trim();
        if (!full.isEmpty()) {
            return full;
        }
        return p.getDisplayName() == null || p.getDisplayName().isBlank() ? "#" + p.getId() : p.getDisplayName();
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
