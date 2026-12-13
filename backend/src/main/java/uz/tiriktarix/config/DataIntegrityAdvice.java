package uz.tiriktarix.config;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Bazadagi cheklov buzilishi (parallel so'rov, takroriy qator) controllerdan chiqib ketsa —
 * mijozga umumiy 409. {@code server.error.include-message: always} o'zbekcha xabarlar uchun
 * yoqilgan, lekin u SQL matnini (jadval va cheklov nomlari) ham oshkor qilardi.
 * Faqat shu turdagi xato ushlanadi — qolganlari odatdagi yo'ldan ketadi.
 */
@RestControllerAdvice
public class DataIntegrityAdvice {

    private static final Logger log = LoggerFactory.getLogger(DataIntegrityAdvice.class);

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> conflict(DataIntegrityViolationException e) {
        log.warn("Bazadagi cheklov buzildi: {}", e.getMostSpecificCause().getMessage());
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", OffsetDateTime.now().toString());
        body.put("status", HttpStatus.CONFLICT.value());
        body.put("error", HttpStatus.CONFLICT.getReasonPhrase());
        body.put("message", "Bir vaqtda ikki so'rov keldi — qayta urinib ko'ring");
        return ResponseEntity.status(HttpStatus.CONFLICT).body(body);
    }
}
