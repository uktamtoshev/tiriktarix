package uz.tiriktarix.voice;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import uz.tiriktarix.config.IpRateLimiter;

/**
 * Ajdodlar ovozi: bola savolni ovoz bilan beradi (STT), ajdod javobni ovoz
 * bilan o'qiydi (TTS). Faqat ovozi yoqilgan ajdodlar uchun ishlaydi.
 *
 * <p>Ikkalasi ham pullik tashqi xizmat va kirishsiz ochiq: IP bo'yicha chegara (maktab bitta IP
 * orqali chiqadi — saxiy) va STT uchun audio hajmi chegarasi.
 */
@RestController
@RequestMapping("/api/voice")
public class VoiceController {

    public record StatusDto(boolean tts, boolean stt, List<String> heroes) {
    }

    public record TtsRequest(@NotBlank @Size(max = 100) String heroSlug, @NotBlank @Size(max = 4000) String text) {
    }

    /** TTS: IP uchun 10 daqiqada. */
    static final int MAX_TTS_PER_WINDOW = 300;
    /** STT: IP uchun 10 daqiqada (har biri pullik tanib olish). */
    static final int MAX_STT_PER_WINDOW = 150;
    static final long WINDOW_MS = 10 * 60_000L;
    /** Bitta ovozli savol (webm/opus) — bir necha daqiqa ham shundan ancha kichik. */
    static final long MAX_STT_BYTES = 4L * 1024 * 1024;

    public record SttResult(String text) {
    }

    private final VoiceService voiceService;
    private final IpRateLimiter limiter;

    public VoiceController(VoiceService voiceService, IpRateLimiter limiter) {
        this.voiceService = voiceService;
        this.limiter = limiter;
    }

    /** Sahifa tugmalarni ko'rsatishdan oldin holatni so'raydi. */
    /** {@code hero} berilsa, {@code tts} aynan shu ajdod uchun ovoz bor-yo'qligini aytadi (V321). */
    @GetMapping("/status")
    public StatusDto status(@RequestParam(required = false) String hero) {
        boolean tts = hero == null || hero.isBlank()
                ? voiceService.ttsConfigured()
                : voiceService.ttsConfiguredFor(hero);
        return new StatusDto(tts, voiceService.sttConfigured(),
                List.copyOf(voiceService.enabledHeroes()));
    }

    @PostMapping("/tts")
    public ResponseEntity<byte[]> tts(@Valid @RequestBody TtsRequest request, HttpServletRequest http) {
        limiter.hit("tts", IpRateLimiter.clientIp(http), MAX_TTS_PER_WINDOW, WINDOW_MS);
        VoiceService.TtsAudio audio = voiceService.speak(request.heroSlug(), request.text());
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(audio.contentType()))
                .body(audio.bytes());
    }

    @PostMapping(value = "/stt", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public SttResult stt(@RequestParam String heroSlug,
                         @RequestParam("audio") MultipartFile audio,
                         HttpServletRequest http) throws Exception {
        if (audio.getSize() > MAX_STT_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Ovozli savol juda uzun");
        }
        limiter.hit("stt", IpRateLimiter.clientIp(http), MAX_STT_PER_WINDOW, WINDOW_MS);
        return new SttResult(voiceService.transcribe(heroSlug, audio.getBytes(),
                audio.getOriginalFilename(), audio.getContentType()));
    }
}
