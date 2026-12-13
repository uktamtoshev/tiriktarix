package uz.tiriktarix.classroom;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import uz.tiriktarix.assignment.AssignmentService;
import uz.tiriktarix.auth.AuthPrincipal;
import uz.tiriktarix.auth.AuthService;
import uz.tiriktarix.auth.LoginThrottle;
import uz.tiriktarix.era.Curriculum;
import org.springframework.web.server.ResponseStatusException;

/** O'qituvchi kabineti (V320). Ruxsat SecurityConfig da: TEACHER yoki ADMIN. */
@RestController
@RequestMapping("/api/teacher")
public class TeacherController {

    public record CreateRequest(String nameUz) {
    }

    /** O'quvchilarni ommaviy qo'shish (B53): bir so'rovda ≤60 qator. */
    public record BulkRequest(List<PupilProvisioningService.PupilInput> pupils) {
    }

    /** Parolni almashtirish (B52). */
    public record PasswordRequest(String currentPassword, String newPassword) {
    }

    private final AuthService authService;
    private final LoginThrottle throttle;
    private final ClassroomService service;
    private final PupilProvisioningService provisioning;
    private final AssignmentService assignments;
    private final PrintPackService printPacks;
    private final TeacherAwardService teacherAwards;
    private final LessonKitService lessonKits;

    public TeacherController(ClassroomService service, PupilProvisioningService provisioning,
                             AssignmentService assignments, PrintPackService printPacks,
                             TeacherAwardService teacherAwards, LessonKitService lessonKits,
                             AuthService authService, LoginThrottle throttle) {
        this.lessonKits = lessonKits;
        this.authService = authService;
        this.throttle = throttle;
        this.teacherAwards = teacherAwards;
        this.service = service;
        this.provisioning = provisioning;
        this.assignments = assignments;
        this.printPacks = printPacks;
    }

    /** O'qituvchining o'z profili (B52): ism, maktab, hudud va sinflar soni. */
    @GetMapping("/me")
    public AuthService.TeacherProfile me(@AuthenticationPrincipal AuthPrincipal teacher) {
        return authService.teacherProfile(teacher, service.classCount(teacher));
    }

    /** Profilni saqlash. Maktab nomi keyingi YANGI sinflarga o'tadi; mavjudlari o'zgarmaydi. */
    @PutMapping("/me")
    public AuthService.TeacherProfile updateMe(@AuthenticationPrincipal AuthPrincipal teacher,
                                               @RequestBody(required = false) AuthService.TeacherProfileRequest request) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "So'rov bo'sh");
        }
        return authService.updateTeacherProfile(teacher, request, service.classCount(teacher));
    }

    /** Joriy parol noto'g'ri — 401, yangisi qisqa — 400; muvaffaqiyatda 204. */
    @PostMapping("/me/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@AuthenticationPrincipal AuthPrincipal teacher,
                               @RequestBody(required = false) PasswordRequest request) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "So'rov bo'sh");
        }
        // Joriy parolni cheksiz terib bo'lmasin: kalit — hisob, taxallus bilan aralashmaydi
        String key = "parol:" + teacher.userId();
        throttle.check(key);
        try {
            authService.changePassword(teacher.userId(), request.currentPassword(), request.newPassword());
        } catch (ResponseStatusException e) {
            if (e.getStatusCode().value() == HttpStatus.UNAUTHORIZED.value()) {
                throttle.failed(key);
            }
            throw e;
        }
        throttle.succeeded(key);
    }

    @GetMapping("/classes")
    public List<ClassroomService.ClassView> classes(@AuthenticationPrincipal AuthPrincipal teacher) {
        return service.mine(teacher);
    }

    @PostMapping("/classes")
    public ClassroomService.ClassView create(@AuthenticationPrincipal AuthPrincipal teacher,
                                             @RequestBody CreateRequest request) {
        return service.create(teacher, request.nameUz());
    }

    /** Umumiy statistika — barcha sinflar bo'yicha. */
    @GetMapping("/overview")
    public ClassroomService.Overview overview(@AuthenticationPrincipal AuthPrincipal teacher) {
        return service.overview(teacher);
    }

    /** {@code days} — «eng qiyin savollar» davri: 7 | 30 | 90 (boshqasi 30 ga to'g'rilanadi). */
    @GetMapping("/classes/{id}")
    public ClassroomService.ClassReport report(@AuthenticationPrincipal AuthPrincipal teacher,
                                               @PathVariable Long id,
                                               @RequestParam(defaultValue = "30") int days) {
        return service.report(teacher, id, days);
    }

    /** Topshiriq bo'yicha ustun × o'quvchi × savol jadvali (B57); begona sinf — 404. */
    @GetMapping("/assignments/{id}/grid")
    public AssignmentService.QuestionGrid questionGrid(@AuthenticationPrincipal AuthPrincipal teacher,
                                                       @PathVariable Long id) {
        return assignments.questionGrid(teacher, id);
    }

    /**
     * Maqtov yuborish (B30): {@code profileIds} bo'sh/null — butun sinfga. Kuniga bitta
     * o'qituvchidan bitta stiker; takrorlar {@code skippedProfileIds} da qaytadi.
     */
    @PostMapping("/classes/{id}/award")
    public TeacherAwardService.AwardResult award(@AuthenticationPrincipal AuthPrincipal teacher,
                                                 @PathVariable Long id,
                                                 @RequestBody TeacherAwardService.AwardRequest request) {
        return teacherAwards.award(teacher, id, request);
    }

    /** Sinfning so'nggi maqtovlari ({@code days} 1..90, standart 7). */
    @GetMapping("/classes/{id}/awards")
    public List<TeacherAwardService.ClassAwardView> awards(@AuthenticationPrincipal AuthPrincipal teacher,
                                                           @PathVariable Long id,
                                                           @RequestParam(defaultValue = "7") int days) {
        return teacherAwards.recentForClass(teacher, id, days);
    }

    /** Bitta o'quvchi haqida batafsil — faqat o'z sinfidagi bola. */
    @GetMapping("/pupils/{profileId}")
    public ClassroomService.PupilDetail pupil(@AuthenticationPrincipal AuthPrincipal teacher,
                                              @PathVariable Long profileId) {
        return service.pupilDetail(teacher, profileId);
    }

    @DeleteMapping("/classes/{id}")
    public void delete(@AuthenticationPrincipal AuthPrincipal teacher, @PathVariable Long id) {
        service.delete(teacher, id);
    }

    @DeleteMapping("/classes/{id}/pupils/{profileId}")
    public void removePupil(@AuthenticationPrincipal AuthPrincipal teacher,
                            @PathVariable Long id, @PathVariable Long profileId) {
        service.removePupil(teacher, id, profileId);
    }

    /** «Ism Familiya» ro'yxatidan hisoblar yaratish — login va bir martalik parollar javobda. */
    @PostMapping("/classes/{id}/pupils/bulk")
    public PupilProvisioningService.BulkResult bulkCreate(@AuthenticationPrincipal AuthPrincipal teacher,
                                                         @PathVariable Long id,
                                                         @RequestBody BulkRequest request) {
        return provisioning.createPupils(teacher, id, request == null ? null : request.pupils());
    }

    /** Parolni tiklash — yangi parol faqat shu javobda ko'rinadi. */
    @PostMapping("/classes/{id}/pupils/{profileId}/password")
    public PupilProvisioningService.Credential resetPassword(@AuthenticationPrincipal AuthPrincipal teacher,
                                                            @PathVariable Long id, @PathVariable Long profileId) {
        return provisioning.resetPassword(teacher, id, profileId);
    }

    /** Sinfdagi o'quvchilar loginlari (parolsiz) va taxallus tanlanganmi. */
    @GetMapping("/classes/{id}/pupils/logins")
    public List<PupilProvisioningService.PupilLogin> logins(@AuthenticationPrincipal AuthPrincipal teacher,
                                                           @PathVariable Long id) {
        return provisioning.logins(teacher, id);
    }

    /**
     * Chop etish materiali (B63): kalitli test, kartochkalar, dars paketi. {@code scope} —
     * «era:{code}» yoki «hero:{slug}»; {@code n} 5..20. Faqat o'qish, bolalar ma'lumoti yo'q —
     * shuning uchun sinf egaligi tekshirilmaydi (kalit ommaviy API'da yo'q, faqat shu yerda).
     */
    @GetMapping("/print/{scope}")
    public PrintPackService.PrintPack print(@PathVariable String scope,
                                            @RequestParam(defaultValue = "10") int n,
                                            @RequestParam(defaultValue = "1") long seed) {
        return printPacks.build(scope, n, seed);
    }

    /** «Sinf → chorak → davrlar» ma'lumotnomasi (B64); metodist tekshiradi. */
    @GetMapping("/kit/curriculum")
    public List<Curriculum.Row> kitCurriculum() {
        return Curriculum.rows();
    }

    /** Ajdod nomi bo'yicha qidiruv (≤10): «Bugungi dars»ga yo'l. */
    @GetMapping("/kit/search")
    public List<LessonKitService.KitHeroHit> kitSearch(@RequestParam(defaultValue = "") String q) {
        return lessonKits.search(q);
    }

    /**
     * «Bugungi dars» to'plami (B64): 10 savol (kalit bilan), 3 ajdod, film + 3 savol, suhbat savollari,
     * 5 voqea, o'yinlar. {@code hero} — ajdod slug'i (uning savollari birinchi); {@code shuffle=1} —
     * boshqa to'plam. Noma'lum davr — 404. Bolalar ma'lumoti yo'q, shuning uchun sinf egaligi shart emas.
     */
    @GetMapping("/kit/{eraCode}")
    public LessonKitService.LessonKit kit(@PathVariable String eraCode,
                                          @RequestParam(required = false) String hero,
                                          @RequestParam(defaultValue = "0") String shuffle) {
        boolean again = "1".equals(shuffle) || "true".equalsIgnoreCase(shuffle);
        return lessonKits.kit(eraCode, hero, again);
    }

    /**
     * Davrda o'ynash mumkin bo'lgan o'yinlar (B90: o'yin-topshiriq mastyori), masalan
     * ["juftlash","tartibla","qaysi-davr","tezkor","xaritada","qachon"]. Noma'lum davr — 404.
     */
    @GetMapping("/kit/{eraCode}/games")
    public List<String> kitGames(@PathVariable String eraCode) {
        return lessonKits.gamesFor(eraCode);
    }
}
