package uz.tiriktarix.classroom;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

/**
 * O'qituvchining sinfi (V320). {@code code} — o'quvchilar kiritadigan qisqa
 * kod; bir o'qituvchida bir nechta sinf bo'lishi mumkin.
 */
@Entity
@Table(name = "classrooms")
public class Classroom {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String code;

    private String nameUz;

    private Long teacherUserId;

    private String schoolUz;

    private OffsetDateTime createdAt;

    protected Classroom() {
    }

    public Classroom(String code, String nameUz, Long teacherUserId, String schoolUz) {
        this.code = code;
        this.nameUz = nameUz;
        this.teacherUserId = teacherUserId;
        this.schoolUz = schoolUz;
        this.createdAt = OffsetDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public String getNameUz() {
        return nameUz;
    }

    public Long getTeacherUserId() {
        return teacherUserId;
    }

    public String getSchoolUz() {
        return schoolUz;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public boolean ownedBy(Long userId) {
        return teacherUserId.equals(userId);
    }
}
