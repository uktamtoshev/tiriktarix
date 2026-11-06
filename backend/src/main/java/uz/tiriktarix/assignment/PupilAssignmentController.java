package uz.tiriktarix.assignment;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;

/** O'quvchi tomoni (B27): o'z topshiriqlari va flesh-kartalar to'plami fakti. Kirgan hisob talab qilinadi. */
@RestController
@RequestMapping("/api/classroom")
public class PupilAssignmentController {

    public record CardSessionRequest(String scope, int cards) {
    }

    private final AssignmentService service;

    public PupilAssignmentController(AssignmentService service) {
        this.service = service;
    }

    /** Yon ta'sir: bajarilganlar yoziladi va bonus XP beriladi (bir marta). */
    @GetMapping("/assignments/mine")
    public List<AssignmentService.MyAssignment> mine(@AuthenticationPrincipal AuthPrincipal pupil) {
        return service.mine(pupil);
    }

    @PostMapping("/cards-session")
    public void cardsSession(@AuthenticationPrincipal AuthPrincipal pupil,
                             @RequestBody(required = false) CardSessionRequest request) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "So'rov bo'sh");
        }
        service.recordCardSession(pupil, request.scope(), request.cards());
    }
}
