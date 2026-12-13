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
import org.springframework.web.bind.annotation.RequestParam;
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

    /** Mehmon natijasini ro'yxatdagi bolaga bog'lash (B77). */
    public record AttachRequest(Long profileId) {
    }

    private final AssignmentService service;
    private final GuestAssignmentService guests;

    public TeacherAssignmentController(AssignmentService service, GuestAssignmentService guests) {
        this.service = service;
        this.guests = guests;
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

    /** Halol nazorat (B91): mavzu pulida nechta savol — «o'z varianti» mumkinmi. */
    @GetMapping("/assignments/pool")
    public AssignmentService.PoolInfo pool(@RequestParam String scope) {
        return service.poolInfo(scope);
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

    /** Kirishsiz havola orqali yechganlar (B77): ism, natija, bog'langan bola. */
    @GetMapping("/assignments/{aid}/guests")
    public List<GuestAssignmentService.GuestRow> guests(@AuthenticationPrincipal AuthPrincipal teacher,
                                                        @PathVariable Long aid) {
        return guests.list(teacher, aid);
    }

    /** Keraksiz mehmon qatorini o'chirish. Begona topshiriq yoki qator — 404. */
    @DeleteMapping("/assignments/{aid}/guests/{guestId}")
    public void removeGuest(@AuthenticationPrincipal AuthPrincipal teacher, @PathVariable Long aid,
                            @PathVariable Long guestId) {
        guests.remove(teacher, aid, guestId);
    }

    /** Begona sinf bolasi yoki topshirig'i — 404, allaqachon bog'langan — 409. */
    @PostMapping("/assignments/{aid}/guests/{guestId}/attach")
    public GuestAssignmentService.AttachResult attach(@AuthenticationPrincipal AuthPrincipal teacher,
                                                      @PathVariable Long aid, @PathVariable Long guestId,
                                                      @RequestBody(required = false) AttachRequest request) {
        return guests.attach(teacher, aid, guestId, request == null ? null : request.profileId());
    }
}
