package uz.tiriktarix.classroom;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import uz.tiriktarix.auth.AuthPrincipal;

/** O'quvchi tomoni: sinfga kod bilan qo'shilish va chiqish. Kirgan hisob talab qilinadi. */
@RestController
@RequestMapping("/api/classroom")
public class ClassroomController {

    public record JoinRequest(String code) {
    }

    private final ClassroomService service;

    public ClassroomController(ClassroomService service) {
        this.service = service;
    }

    /** null — sinfga qo'shilmagan (JSON da bo'sh javob emas, aynan null). */
    @GetMapping("/mine")
    public ClassroomService.MyClass mine(@AuthenticationPrincipal AuthPrincipal pupil) {
        return service.myClass(pupil);
    }

    @PostMapping("/join")
    public ClassroomService.MyClass join(@AuthenticationPrincipal AuthPrincipal pupil,
                                         @RequestBody JoinRequest request) {
        return service.join(pupil, request.code());
    }

    @DeleteMapping("/leave")
    public void leave(@AuthenticationPrincipal AuthPrincipal pupil) {
        service.leave(pupil);
    }
}
