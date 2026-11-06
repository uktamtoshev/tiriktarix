package uz.tiriktarix.classroom;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.auth.AuthPrincipal;

/** O'quvchi tomoni: sinfga kod bilan qo'shilish va chiqish. Kirgan hisob talab qilinadi. */
@RestController
@RequestMapping("/api/classroom")
public class ClassroomController {

    public record JoinRequest(String code) {
    }

    private final ClassroomService service;
    private final CodeGuessThrottle codeGuessThrottle;

    public ClassroomController(ClassroomService service, CodeGuessThrottle codeGuessThrottle) {
        this.service = service;
        this.codeGuessThrottle = codeGuessThrottle;
    }

    /** null — sinfga qo'shilmagan (JSON da bo'sh javob emas, aynan null). */
    @GetMapping("/mine")
    public ClassroomService.MyClass mine(@AuthenticationPrincipal AuthPrincipal pupil) {
        return service.myClass(pupil);
    }

    /**
     * Qo'shilishdan oldin sinf nomi va maktabni ko'rsatish (kodni adashtirishdan himoya).
     * Topilmagan kodlar hisob bo'yicha sanaladi: kod taxmin qilish «oracle» bo'lib qolmasin.
     */
    @GetMapping("/preview/{code}")
    public ClassroomService.ClassPreview preview(@AuthenticationPrincipal AuthPrincipal pupil,
                                                 @PathVariable String code) {
        Long key = pupil == null ? Long.valueOf(0L) : pupil.userId();
        codeGuessThrottle.check(key);
        try {
            return service.preview(code);
        } catch (ResponseStatusException e) {
            countMiss(key, e);
            throw e;
        }
    }

    @PostMapping("/join")
    public ClassroomService.MyClass join(@AuthenticationPrincipal AuthPrincipal pupil,
                                         @RequestBody JoinRequest request) {
        Long key = pupil == null ? Long.valueOf(0L) : pupil.userId();
        codeGuessThrottle.check(key);
        try {
            return service.join(pupil, request.code());
        } catch (ResponseStatusException e) {
            countMiss(key, e);
            throw e;
        }
    }

    private void countMiss(Long key, ResponseStatusException e) {
        if (e.getStatusCode().value() == HttpStatus.NOT_FOUND.value()) {
            codeGuessThrottle.miss(key);
        }
    }

    @DeleteMapping("/leave")
    public void leave(@AuthenticationPrincipal AuthPrincipal pupil) {
        service.leave(pupil);
    }
}
