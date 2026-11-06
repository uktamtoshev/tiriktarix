package uz.tiriktarix.lesson;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import uz.tiriktarix.lesson.LessonService.LessonDto;

/** B71. Mikro-dars. Ochiq endpoint (mehmon ham o'qiy oladi), /api/quiz/** kabi. */
@RestController
@RequestMapping("/api/lessons")
public class LessonController {

    private final LessonService lessonService;

    public LessonController(LessonService lessonService) {
        this.lessonService = lessonService;
    }

    /** {@code kind} — {@code era} yoki {@code hero}; boshqa tur 404 beradi. */
    @GetMapping("/{kind}/{key}/next")
    public LessonDto next(@PathVariable String kind, @PathVariable String key,
                          @RequestParam(required = false) String clientId) {
        return lessonService.next(kind + ":" + key, clientId);
    }
}
