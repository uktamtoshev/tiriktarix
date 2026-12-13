package uz.tiriktarix.classroom;

import java.security.SecureRandom;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.auth.User;
import uz.tiriktarix.auth.UserRepository;
import uz.tiriktarix.avatar.AvatarService;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;

/**
 * O'qituvchi uchun o'quvchilarni ommaviy yaratish (B53): 30 ta bola birinchi
 * darsda o'zi ro'yxatdan o'tmaydi — o'qituvchi «Ism Familiya» ro'yxatini
 * tashlaydi, tizim login va parol beradi, bolalar darhol sinfga biriktirilgan.
 *
 * <p>PAROL MODELI. Parol bir marta ko'rsatiladi (ekran/chop etish) va bazada
 * faqat xesh saqlanadi. Shuning uchun u o'qiladigan so'z: «kamotu» — bola
 * doskadan yoki kartochkadan adashmay ko'chiradi (0/O, 1/l yo'q).
 *
 * <p>QOIDA. Faqat o'z sinfi ({@link ClassroomService#owned}); begona sinf — 404.
 * Parolni faqat oddiy o'quvchi hisobi (USER) uchun tiklash mumkin: aks holda
 * sinfga qo'shilgan o'qituvchi yoki administrator hisobini egallab olish mumkin
 * bo'lardi.
 */
@Service
public class PupilProvisioningService {

    /** Bitta so'rovda eng ko'pi bilan nechta qator (BCrypt sekin, javob esa bitta oyna). */
    static final int MAX_BULK = 60;
    static final int MAX_USERNAME = 20;
    static final int MIN_USERNAME = 3;
    /** 4 juft: (12*5)^4 ≈ 13 mln variant (~23,6 bit); 3 juft (216 ming) cheklovsiz terishga yetarli emas edi. */
    static final int PASSWORD_PAIRS = 4;

    /** Undosh va unli harflar: o'xshash/adashtiradigan belgilar (l, q, w, x, y, c, j) yo'q. */
    static final String CONSONANTS = "bdgkmnprstvz";
    static final String VOWELS = "aeiou";

    /** AuthService.NAME bilan BIR XIL: harflar, apostrof, chiziqcha, bo'sh joy; 2–60 belgi. */
    private static final Pattern NAME = Pattern.compile("^[\\p{L}][\\p{L}'’`\\- ]{1,59}$");

    /** Kirill → lotin, frontend/src/lib/username.ts (suggestUsername) bilan bir xil. */
    private static final Map<Character, String> CYRILLIC = Map.ofEntries(
            Map.entry('а', "a"), Map.entry('б', "b"), Map.entry('в', "v"), Map.entry('г', "g"),
            Map.entry('д', "d"), Map.entry('е', "e"), Map.entry('ё', "yo"), Map.entry('ж', "j"),
            Map.entry('з', "z"), Map.entry('и', "i"), Map.entry('й', "y"), Map.entry('к', "k"),
            Map.entry('л', "l"), Map.entry('м', "m"), Map.entry('н', "n"), Map.entry('о', "o"),
            Map.entry('п', "p"), Map.entry('р', "r"), Map.entry('с', "s"), Map.entry('т', "t"),
            Map.entry('у', "u"), Map.entry('ф', "f"), Map.entry('х', "x"), Map.entry('ц', "ts"),
            Map.entry('ч', "ch"), Map.entry('ш', "sh"), Map.entry('щ', "sh"), Map.entry('ъ', ""),
            Map.entry('ы', "i"), Map.entry('ь', ""), Map.entry('э', "e"), Map.entry('ю', "yu"),
            Map.entry('я', "ya"), Map.entry('ў', "o"), Map.entry('қ', "q"), Map.entry('ғ', "g"),
            Map.entry('ҳ', "h"));

    /**
     * @param line o'qituvchi yozgan ro'yxatdagi ASL qator raqami (1 dan). Frontend
     *             bo'sh/yaroqsiz qatorlarni siqib yuboradi, shuning uchun «3-qator»
     *             matn maydonidagi 3-qator bo'lishi uchun u shu yerda keladi. Yo'q
     *             bo'lsa — ro'yxatdagi o'rni.
     */
    public record PupilInput(String firstName, String lastName, Integer line) {
        public PupilInput(String firstName, String lastName) {
            this(firstName, lastName, null);
        }
    }

    public record Credential(Long profileId, String firstName, String lastName, String username, String password) {
    }

    /**
     * O'tkazib yuborilgan qator. {@code code} — mashina kodi (frontend uz/ru matnini
     * o'zi tanlaydi), {@code reason} — zaxira o'zbekcha matn.
     */
    public record Skipped(int line, String firstName, String lastName, String code, String reason) {
    }

    /** {@link Skipped#code()} qiymatlari. */
    public static final String SKIP_BAD_NAME = "BAD_NAME";
    public static final String SKIP_DUPLICATE_IN_LIST = "DUPLICATE_IN_LIST";
    public static final String SKIP_ALREADY_IN_CLASS = "ALREADY_IN_CLASS";

    public record BulkResult(List<Credential> created, List<Skipped> skipped) {
    }

    /** Parolsiz — faqat login va taxallus tanlanganmi (o'qituvchi ro'yxati uchun). */
    public record PupilLogin(Long profileId, String firstName, String lastName, String displayName,
                             String username, boolean nicknameChosen) {
    }

    private final ClassroomService classrooms;
    private final UserRepository users;
    private final LearnerProfileRepository profiles;
    private final PasswordEncoder passwordEncoder;
    private final AvatarService avatars;
    private final SecureRandom random = new SecureRandom();

    public PupilProvisioningService(ClassroomService classrooms, UserRepository users,
                                    LearnerProfileRepository profiles, PasswordEncoder passwordEncoder,
                                    AvatarService avatars) {
        this.classrooms = classrooms;
        this.users = users;
        this.profiles = profiles;
        this.passwordEncoder = passwordEncoder;
        this.avatars = avatars;
    }

    // ============================== Yaratish ==============================

    @Transactional
    public BulkResult createPupils(AuthPrincipal teacher, Long classroomId, List<PupilInput> inputs) {
        Classroom c = classrooms.owned(teacher, classroomId);
        List<PupilInput> rows = inputs == null ? List.of() : inputs;
        if (rows.size() > MAX_BULK) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Bir so'rovda " + MAX_BULK + " tadan ko'p o'quvchi qo'shib bo'lmaydi");
        }

        // Sinfda allaqachon bor ismlar va shu ro'yxatdagi ismlar — takror yaratmaslik uchun
        Set<String> seen = new HashSet<>();
        for (LearnerProfile p : profiles.findByClassroomIdOrderByXpDesc(c.getId())) {
            seen.add(nameKey(p.getFirstName(), p.getLastName()));
        }
        Set<String> inList = new HashSet<>();
        Set<String> reservedUsernames = new HashSet<>();

        List<Credential> created = new ArrayList<>();
        List<Skipped> skipped = new ArrayList<>();
        for (int i = 0; i < rows.size(); i++) {
            PupilInput in = rows.get(i);
            int line = in != null && in.line() != null && in.line() > 0 ? in.line() : i + 1;
            String first = clean(in == null ? null : in.firstName());
            String last = clean(in == null ? null : in.lastName());
            if (!NAME.matcher(first).matches() || !NAME.matcher(last).matches()) {
                skipped.add(new Skipped(line, first, last, SKIP_BAD_NAME, "Ism faqat harflardan iborat bo'lsin"));
                continue;
            }
            String key = nameKey(first, last);
            if (!inList.add(key)) {
                skipped.add(new Skipped(line, first, last, SKIP_DUPLICATE_IN_LIST, "Ro'yxatda takrorlangan"));
                continue;
            }
            if (seen.contains(key)) {
                skipped.add(new Skipped(line, first, last, SKIP_ALREADY_IN_CLASS, "Bu sinfda allaqachon bor"));
                continue;
            }

            String username = freshUsername(baseUsername(first, last), reservedUsernames);
            reservedUsernames.add(username.toLowerCase(Locale.ROOT));
            String password = wordPassword(random);

            User user = users.save(new User(username, passwordEncoder.encode(password), User.ROLE_USER));
            LearnerProfile profile = new LearnerProfile(UUID.randomUUID().toString());
            profile.attachTo(user.getId());
            // Taxallus (displayName) ataylab bo'sh: bola birinchi kirishda o'zi tanlaydi
            profile.fillPersonalDetails(first, last, null, null, null, c.getSchoolUz());
            profile.setClassroomId(c.getId());
            profiles.save(profile);
            avatars.initialise(profile, "MALE", null, null);
            created.add(new Credential(profile.getId(), first, last, username, password));
        }
        return new BulkResult(created, skipped);
    }

    // ============================ Parolni tiklash ============================

    @Transactional
    public Credential resetPassword(AuthPrincipal teacher, Long classroomId, Long profileId) {
        Classroom c = classrooms.owned(teacher, classroomId);
        LearnerProfile p = profiles.findById(profileId)
                .filter(x -> c.getId().equals(x.getClassroomId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bu sinfda bunday o'quvchi yo'q"));
        if (p.getUserId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Bu o'quvchi hisobsiz — parolni tiklab bo'lmaydi");
        }
        User user = users.findById(p.getUserId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Bu o'quvchi hisobsiz — parolni tiklab bo'lmaydi"));
        if (!User.ROLE_USER.equals(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Bu hisobning parolini tiklab bo'lmaydi");
        }
        String password = wordPassword(random);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.revokeTokens();
        users.save(user);
        return new Credential(p.getId(), p.getFirstName(), p.getLastName(), user.getUsername(), password);
    }

    // ============================== Loginlar ==============================

    @Transactional(readOnly = true)
    public List<PupilLogin> logins(AuthPrincipal teacher, Long classroomId) {
        Classroom c = classrooms.owned(teacher, classroomId);
        List<LearnerProfile> pupils = profiles.findByClassroomIdOrderByXpDesc(c.getId());
        // Bitta so'rov bilan hamma hisoblar (N+1 yo'q)
        List<Long> userIds = pupils.stream().map(LearnerProfile::getUserId).filter(Objects::nonNull).toList();
        Map<Long, User> byId = new HashMap<>();
        for (User u : users.findAllById(userIds)) {
            byId.put(u.getId(), u);
        }
        List<PupilLogin> result = new ArrayList<>();
        for (LearnerProfile p : pupils) {
            User user = p.getUserId() == null ? null : byId.get(p.getUserId());
            if (user == null) {
                continue;
            }
            String nick = p.getDisplayName();
            result.add(new PupilLogin(p.getId(), p.getFirstName(), p.getLastName(), nick,
                    user.getUsername(), nick != null && !nick.isBlank()));
        }
        return result;
    }

    // ============================== Yordamchilar ==============================

    private static String clean(String s) {
        return s == null ? "" : s.trim().replaceAll("\\s+", " ");
    }

    private static String nameKey(String first, String last) {
        return (first == null ? "" : first.trim().toLowerCase(Locale.ROOT))
                + "|" + (last == null ? "" : last.trim().toLowerCase(Locale.ROOT));
    }

    /**
     * Kirill/lotin ismdan login bo'lagi: kichik harf, kirill lotinga, apostrof
     * tashlanadi, bo'shliq va chiziqcha «_» ga aylanadi, faqat [a-z0-9_].
     * «Ғозал Ўринова» → «gozal_orinova».
     */
    static String translit(String s) {
        if (s == null) {
            return "";
        }
        StringBuilder sb = new StringBuilder();
        for (char ch : s.trim().toLowerCase(Locale.ROOT).toCharArray()) {
            String mapped = CYRILLIC.get(ch);
            if (mapped != null) {
                sb.append(mapped);
            } else if (Character.isWhitespace(ch) || ch == '-') {
                sb.append('_');
            } else {
                // Lotin diakritikasi (ö, ü, ş...) asosiy harfga: boshqa belgilar (apostrof...) tushib qoladi
                String base = Normalizer.normalize(String.valueOf(ch), Normalizer.Form.NFD);
                sb.append(base);
            }
        }
        return sb.toString().replaceAll("[^a-z0-9_]", "").replaceAll("_+", "_").replaceAll("^_|_$", "");
    }

    /** «ali» + «valiyev» → «ali_valiyev», eng ko'pi 20 belgi, kamida 3 belgi. */
    static String baseUsername(String first, String last) {
        String base = translit(first) + "_" + translit(last);
        if (base.length() > MAX_USERNAME) {
            base = base.substring(0, MAX_USERNAME);
        }
        while (base.length() < MIN_USERNAME) {
            base += "_o";
        }
        return base;
    }

    /** Band bo'lsa 2, 3, … qo'shiladi; uzunlik 20 dan oshmasligi uchun asos qirqiladi. */
    String freshUsername(String base) {
        return freshUsername(base, Set.of());
    }

    String freshUsername(String base, Set<String> reserved) {
        String candidate = base;
        int n = 2;
        while (reserved.contains(candidate.toLowerCase(Locale.ROOT))
                || users.findByUsernameIgnoreCase(candidate).isPresent()) {
            String suffix = String.valueOf(n++);
            int keep = Math.min(base.length(), MAX_USERNAME - suffix.length());
            candidate = base.substring(0, keep) + suffix;
        }
        return candidate;
    }

    /** СГСГСГСГ shakldagi o'qiladigan parol, masalan «kamotubi» (AuthService: kamida 6 belgi). */
    static String wordPassword(SecureRandom r) {
        StringBuilder sb = new StringBuilder(PASSWORD_PAIRS * 2);
        for (int i = 0; i < PASSWORD_PAIRS; i++) {
            sb.append(CONSONANTS.charAt(r.nextInt(CONSONANTS.length())));
            sb.append(VOWELS.charAt(r.nextInt(VOWELS.length())));
        }
        return sb.toString();
    }
}
