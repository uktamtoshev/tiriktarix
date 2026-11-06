package uz.tiriktarix.assignment;

import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import uz.tiriktarix.auth.AuthPrincipal;

/**
 * O'qituvchi topshiriqlari (B27). Ruxsat SecurityConfig da: {@code /api/teacher/**}
 * — TEACHER yoki ADMIN; sinf egasini {@link AssignmentService} tekshiradi.
 */
@RestController
@RequestMapping("/api/teacher")
public class TeacherAssignmentController {

    public record ExtendRequest(OffsetDateTime dueAt) {
    }

    private final AssignmentService service;

    public TeacherAssignmentController(AssignmentService service) {
        this.service = service;
    }

    @GetMapping("/classes/{id}/assignments")
    public List<AssignmentService.AssignmentView> list(@AuthenticationPrincipal AuthPrincipal teacher,
                                                       @PathVariable Long id) {
        return service.listForClass(teacher, id);
    }

    @PostMapping("/classes/{id}/assignments")
    public AssignmentService.AssignmentView create(@AuthenticationPrincipal AuthPrincipal teacher,
                                                   @PathVariable Long id,
                                                   @RequestBody AssignmentService.CreateRequest request) {
        return service.create(teacher, id, request);
    }

    /** Ustun × ustoz jadvali: har bir o'quvchi uchun holat. */
    @GetMapping("/assignments/{aid}")
    public AssignmentService.AssignmentGrid grid(@AuthenticationPrincipal AuthPrincipal teacher,
                                                 @PathVariable Long aid) {
        return service.grid(teacher, aid);
    }

    /** Muddatni uzaytirish (yoki o'zgartirish). */
    @PatchMapping("/assignments/{aid}")
    public AssignmentService.AssignmentView extend(@AuthenticationPrincipal AuthPrincipal teacher,
                                                   @PathVariable Long aid,
                                                   @RequestBody ExtendRequest request) {
        return service.extend(teacher, aid, request == null ? null : request.dueAt());
    }

    @PostMapping("/assignments/{aid}/close")
    public void close(@AuthenticationPrincipal AuthPrincipal teacher, @PathVariable Long aid) {
        service.close(teacher, aid);
    }

    @DeleteMapping("/assignments/{aid}")
    public void delete(@AuthenticationPrincipal AuthPrincipal teacher, @PathVariable Long aid) {
        service.delete(teacher, aid);
    }
}
