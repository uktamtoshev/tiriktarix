package uz.tiriktarix.parent;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

/**
 * Ota-ona kartasi havolasi (B50, V355). Faqat tasodifiy token, bekor qilingan payt va
 * ko'rishlar soni saqlanadi — kartaning o'zi har ochilishda qayta hisoblanadi.
 */
@Entity
@Table(name = "parent_links")
public class ParentLink {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long profileId;

    private String token;

    private OffsetDateTime createdAt;

    private OffsetDateTime revokedAt;

    private OffsetDateTime lastViewedAt;

    private int viewCount;

    protected ParentLink() {
    }

    public ParentLink(Long profileId, String token, OffsetDateTime now) {
        this.profileId = profileId;
        this.token = token;
        this.createdAt = now;
        this.viewCount = 0;
    }

    public boolean isActive() {
        return revokedAt == null;
    }

    /** Bekor qilish; takroriy chaqiruv birinchi vaqtni o'zgartirmaydi. */
    public void revoke(OffsetDateTime now) {
        if (revokedAt == null) {
            revokedAt = now;
        }
    }

    public Long getId() {
        return id;
    }

    public Long getProfileId() {
        return profileId;
    }

    public String getToken() {
        return token;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getRevokedAt() {
        return revokedAt;
    }

    public OffsetDateTime getLastViewedAt() {
        return lastViewedAt;
    }

    public int getViewCount() {
        return viewCount;
    }
}
