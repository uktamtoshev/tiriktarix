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
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.chat.ConversationRepository;
import uz.tiriktarix.profile.LearnerProfile;
import uz.tiriktarix.profile.LearnerProfileRepository;
import uz.tiriktarix.profile.Levels;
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
    private final SecureRandom random = new SecureRandom();

    public ClassroomService(ClassroomRepository classrooms, LearnerProfileRepository profiles,
                            QuizResultRepository quizResults, ConversationRepository conversations) {
        this.classrooms = classrooms;
        this.profiles = profiles;
        this.quizResults = quizResults;
        this.conversations = conversations;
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
                .map(p -> {
                    Levels.LevelInfo lvl = Levels.of(p.getXp());
                    return new PupilRow(p.getId(), p.getDisplayName(), p.getFirstName(), p.getLastName(),
                            p.getXp(), lvl.level(), lvl.rankUz(), p.getStreakDays(), p.getLastActiveDate(),
                            quizResults.countByProfileId(p.getId()),
                            quizResults.countByProfileIdAndCreatedAtAfter(p.getId(), weekAgo),
                            conversations.countDistinctHeroesByClientId(p.getClientId()),
                            conversations.countByClientIdAndStartedAtAfter(p.getClientId(), weekAgo));
                })
                .toList();
        return new ClassReport(view(c), rows);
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
