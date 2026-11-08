package uz.tiriktarix.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;

/**
 * CORS sozlamasi (B44): preflight bir soatga keshlanadi, ruxsat etilgan sarlavhalar
 * aniq, PATCH bor. Kuchsiz tarmoqda har GET oldidan OPTIONS yurmasligi shunga bog'liq.
 */
class WebConfigTest {

    /** {@code getCorsConfigurations()} himoyalangan — test uchun ochib beruvchi pastki sinf. */
    private static final class OpenRegistry extends CorsRegistry {
        Map<String, CorsConfiguration> configs() {
            return getCorsConfigurations();
        }
    }

    private static CorsConfiguration apiConfig() {
        AppProperties props = new AppProperties(
                new AppProperties.Cors("http://localhost:3000,https://tiriktarix.uz"),
                null, null, null, null, null, null);
        OpenRegistry registry = new OpenRegistry();
        new WebConfig(props).addCorsMappings(registry);
        CorsConfiguration config = registry.configs().get("/api/**");
        assertNotNull(config, "/api/** uchun CORS sozlamasi bo'lishi kerak");
        return config;
    }

    @Test
    void preflightIsCachedForOneHour() {
        assertEquals(3600L, apiConfig().getMaxAge());
    }

    @Test
    void allowsOnlyTheHeadersTheClientSends() {
        assertEquals(java.util.List.of("Content-Type", "Authorization"), apiConfig().getAllowedHeaders());
    }

    @Test
    void allowsPatchAndTheOtherMethods() {
        var methods = apiConfig().getAllowedMethods();
        assertNotNull(methods);
        for (String m : new String[] {"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"}) {
            assertTrue(methods.contains(m), m + " ruxsat etilishi kerak");
        }
    }

    @Test
    void splitsAllowedOrigins() {
        var origins = apiConfig().getAllowedOrigins();
        assertEquals(java.util.List.of("http://localhost:3000", "https://tiriktarix.uz"), origins);
    }
}
