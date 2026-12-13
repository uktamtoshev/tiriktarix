package uz.tiriktarix.config;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Set;

/**
 * Sirlarni ishga tushishda tekshirish: JWT kaliti, birinchi admin paroli va
 * integratsiya kalitlarining shifr kaliti.
 *
 * <p>NEGA KERAK: {@code application.yml} da {@code ${TIRIK_TARIX_...}} standart
 * qiymatsiz turadi. Muhit o'zgaruvchisi berilmasa, Spring xato bermaydi —
 * {@code @ConfigurationProperties} ga o'sha matnning O'ZINI ({@code "${...}"})
 * beradi. Tekshiruvsiz ilova hammaga ma'lum «parol» va «kalit» bilan ishga
 * tushib ketardi. Shu sababli sir berilmagan, bo'sh, juda qisqa yoki eski
 * ochiq standart qiymatga teng bo'lsa — ilova ISHGA TUSHMAYDI.
 */
final class SecretRules {

    /** HMAC-SHA256 uchun eng kichik kalit (RFC 7518, 3.2-bo'lim). */
    static final int JWT_MIN_BYTES = 32;
    static final int SECRETS_KEY_MIN_CHARS = 16;
    static final int ADMIN_PASSWORD_MIN_CHARS = 8;

    /**
     * Ilgari repozitoriyda ochiq turgan standart qiymatlarning SHA-256 i.
     * Qiymatlarning o'zi bu yerda yozilmaydi; ular git tarixida qolgan, shuning
     * uchun ulardan foydalanish — sir yo'qligi bilan barobar.
     */
    private static final Set<String> LEAKED_DEFAULTS = Set.of(
            "16441f62fd59e59b73a68440df52fe4ec253f18b48a9280881f1d2e7b35b5ff2",
            "9be1cdb8b8c450d3e8bc84f0d05a19184d4554e2f86f7bc0e374b58fe51e7a20",
            "1571c753469b6d6e66e8b2280b0332ee0ea89b77601fc5f57cea269e2baf7cc6");

    private SecretRules() {
    }

    static void requireJwtSecret(String value) {
        require("TIRIK_TARIX_JWT_SECRET", value);
        int bytes = value.getBytes(StandardCharsets.UTF_8).length;
        if (bytes < JWT_MIN_BYTES) {
            throw fail("TIRIK_TARIX_JWT_SECRET",
                    "слишком короткий: " + bytes + " байт, нужно не меньше " + JWT_MIN_BYTES);
        }
    }

    static void requireSecretsKey(String value) {
        require("TIRIK_TARIX_SECRETS_KEY", value);
        requireLength("TIRIK_TARIX_SECRETS_KEY", value, SECRETS_KEY_MIN_CHARS);
    }

    static void requireAdminPassword(String value) {
        require("TIRIK_TARIX_ADMIN_PASSWORD", value);
        requireLength("TIRIK_TARIX_ADMIN_PASSWORD", value, ADMIN_PASSWORD_MIN_CHARS);
    }

    private static void require(String env, String value) {
        if (value == null || value.isBlank()) {
            throw fail(env, "не задан или пуст");
        }
        // Spring hal qila olmagan o'rinbosarni matn holida qoldiradi
        if (value.contains("${")) {
            throw fail(env, "не задан (в значение попала неразрешённая подстановка ${...})");
        }
        if (LEAKED_DEFAULTS.contains(sha256Hex(value))) {
            throw fail(env, "равен старому значению по умолчанию из репозитория — оно общеизвестно");
        }
    }

    private static void requireLength(String env, String value, int min) {
        if (value.length() < min) {
            throw fail(env, "слишком короткий: " + value.length() + " символов, нужно не меньше " + min);
        }
    }

    /** Xabarda sirning o'zi HECH QACHON chiqmaydi — faqat o'zgaruvchi nomi va sabab. */
    private static IllegalStateException fail(String env, String reason) {
        return new IllegalStateException("Секрет " + env + " " + reason
                + ". Задайте случайное уникальное значение в переменной окружения " + env
                + " — без него приложение не запускается.");
    }

    private static String sha256Hex(String value) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
