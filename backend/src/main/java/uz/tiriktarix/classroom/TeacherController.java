package uz.tiriktarix.classroom;

import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import uz.tiriktarix.assignment.AssignmentService;
import uz.tiriktarix.auth.AuthPrincipal;

/** O'qituvchi kabineti (V320). Ruxsat SecurityConfig da: TEACHER yoki ADMIN. */
@RestController
@RequestMapping("/api/teacher")
public class TeacherController {

    public record CreateRequest(String nameUz) {
    }

    /** O'quvchilarni ommaviy qo'shish (B53): bir so'rovda ≤60 qator. */
    public record BulkRequest(List<PupilProvisioningService.PupilInput> pupils) {
    }

    private final ClassroomService service;
    private final PupilProvisioningService provisioning;
    private final AssignmentService assignments;

    public TeacherController(ClassroomService service, PupilProvisioningService provisioning,
                             AssignmentService assignments) {
        this.service = service;
        this.provisioning = provisioning;
        this.assignments = assignments;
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
}
