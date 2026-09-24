package uz.tiriktarix.classroom;

import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import uz.tiriktarix.auth.AuthPrincipal;

/** O'qituvchi kabineti (V320). Ruxsat SecurityConfig da: TEACHER yoki ADMIN. */
@RestController
@RequestMapping("/api/teacher")
public class TeacherController {

    public record CreateRequest(String nameUz) {
    }

    private final ClassroomService service;

    public TeacherController(ClassroomService service) {
        this.service = service;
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

    @GetMapping("/classes/{id}")
    public ClassroomService.ClassReport report(@AuthenticationPrincipal AuthPrincipal teacher,
                                               @PathVariable Long id) {
        return service.report(teacher, id);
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
}
