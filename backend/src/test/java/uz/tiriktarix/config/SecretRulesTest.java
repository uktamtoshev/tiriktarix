package uz.tiriktarix.config;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class SecretRulesTest {

    private static final String JWT = "0123456789abcdef0123456789abcdef";
    private static final String KEY = "shifr-kaliti-0123456789";
    private static final String PASSWORD = "parol-123456";

    @Test
    void yaroqliSirlarQabulQilinadi() {
        assertThatCode(() -> new AppProperties.Auth(JWT, 30, 8)).doesNotThrowAnyException();
        assertThatCode(() -> new AppProperties.Admin("admin", PASSWORD, KEY).requireBootstrapPassword())
                .doesNotThrowAnyException();
    }

    @Test
    void berilmaganYokiBoshSirRadEtiladi() {
        assertThatThrownBy(() -> new AppProperties.Auth(null, 30, 8))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("TIRIK_TARIX_JWT_SECRET");
        assertThatThrownBy(() -> new AppProperties.Admin("admin", "  ", KEY).requireBootstrapPassword())
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("TIRIK_TARIX_ADMIN_PASSWORD");
        assertThatThrownBy(() -> new AppProperties.Admin("admin", PASSWORD, ""))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("TIRIK_TARIX_SECRETS_KEY");
    }

    /** Muhit o'zgaruvchisi yo'q bo'lsa, Spring o'rinbosarni matn holida beradi. */
    @Test
    void halQilinmaganOrinbosarRadEtiladi() {
        // 32 baytdan uzun: uzunlik tekshiruvi emas, aynan o'rinbosar tekshiruvi ishlashi kerak
        assertThatThrownBy(() -> new AppProperties.Auth("${TIRIK_TARIX_JWT_SECRET}-0123456789abcdef", 30, 8))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("${...}");
        assertThatThrownBy(() -> new AppProperties.Admin("admin", "${TIRIK_TARIX_ADMIN_PASSWORD}", KEY).requireBootstrapPassword())
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("TIRIK_TARIX_ADMIN_PASSWORD");
        assertThatThrownBy(() -> new AppProperties.Admin("admin", PASSWORD, "${TIRIK_TARIX_SECRETS_KEY}"))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("TIRIK_TARIX_SECRETS_KEY");
    }

    @Test
    void qisqaSirRadEtiladiVaXabardaSirYoq() {
        assertThatThrownBy(() -> new AppProperties.Auth("qisqa-kalit-31-bayt-0123456789a", 30, 8))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("байт")
                .hasMessageNotContaining("qisqa-kalit");
        assertThatThrownBy(() -> new AppProperties.Admin("admin", "1234567", KEY).requireBootstrapPassword())
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("TIRIK_TARIX_ADMIN_PASSWORD");
        assertThatThrownBy(() -> new AppProperties.Admin("admin", PASSWORD, "qisqa"))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("TIRIK_TARIX_SECRETS_KEY");
    }

    /** Eski ochiq standart parol (repozitoriy tarixida va README da turgan). */
    @Test
    void eskiStandartQiymatRadEtiladi() {
        assertThatThrownBy(() -> new AppProperties.Admin("admin", "tirik-tarix-dev-admin-change-me", KEY).requireBootstrapPassword())
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("общеизвестно");
    }

    /** Admin allaqachon bor bo'lsa parol kerak emas: env da parolsiz ham ilova ishga tushadi. */
    @Test
    void parolsizHamIshgaTushadiFaqatYaratishdaTalabQilinadi() {
        assertThatCode(() -> new AppProperties.Admin("admin", "${TIRIK_TARIX_ADMIN_PASSWORD}", KEY))
                .doesNotThrowAnyException();
        assertThatCode(() -> new AppProperties.Admin("admin", null, KEY)).doesNotThrowAnyException();
    }
}
