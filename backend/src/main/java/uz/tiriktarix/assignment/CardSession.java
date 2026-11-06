package uz.tiriktarix.assignment;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

/**
 * Flesh-kartalar to'plami tugatilgani (V337) — «CARDS» topshirig'ining
 * bajarilishini ko'rsatadigan yagona fakt. Frontdan yoziladi (Flashcards).
 */
@Entity
@Table(name = "card_sessions")
public class CardSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long profileId;

    /** era:{code} yoki hero:{slug}. */
    private String scope;

    private int cards;

    private OffsetDateTime createdAt;

    protected CardSession() {
    }

    public CardSession(Long profileId, String scope, int cards) {
        this.profileId = profileId;
        this.scope = scope;
        this.cards = cards;
        this.createdAt = OffsetDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Long getProfileId() {
        return profileId;
    }

    public String getScope() {
        return scope;
    }

    public int getCards() {
        return cards;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }
}
