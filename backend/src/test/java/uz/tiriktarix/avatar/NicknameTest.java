package uz.tiriktarix.avatar;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

import org.junit.jupiter.api.Test;

/** Taxallus tekshiruvi: reytingga haqiqiy ism, maxsus belgi yoki rol nomi tushmasin. */
class NicknameTest {

    @Test
    void ordinaryNicknamesAreAccepted() {
        assertNull(AvatarService.nicknameProblem("tarix_fan", "Ali", "Valiyev"));
        assertNull(AvatarService.nicknameProblem("Temur 07", "Ali", "Valiyev"));
        assertNull(AvatarService.nicknameProblem("хранитель", "Ali", "Valiyev"));
    }

    @Test
    void lengthIsTwoToTwenty() {
        assertNotNull(AvatarService.nicknameProblem("a", "Ali", "Valiyev"));
        assertNotNull(AvatarService.nicknameProblem("a".repeat(21), "Ali", "Valiyev"));
    }

    @Test
    void specialAndInvisibleCharactersAreRejected() {
        assertNotNull(AvatarService.nicknameProblem("ali<script>", "Ali", "Valiyev"));
        assertNotNull(AvatarService.nicknameProblem("ali​vali", "Ali", "Valiyev"));
        assertNotNull(AvatarService.nicknameProblem("ali@home", "Ali", "Valiyev"));
    }

    @Test
    void realNameIsRejectedCaseInsensitively() {
        assertNotNull(AvatarService.nicknameProblem("ALI", "Ali", "Valiyev"));
        assertNotNull(AvatarService.nicknameProblem("valiyev", "Ali", "Valiyev"));
        assertNotNull(AvatarService.nicknameProblem("Ali Valiyev", "Ali", "Valiyev"));
        // Ismi noma'lum (o'zi ro'yxatdan o'tgan) bolada bu tekshiruv o'tkazib yuboriladi
        assertNull(AvatarService.nicknameProblem("ali_01", null, null));
    }

    @Test
    void reservedRoleNamesAreRejected() {
        assertNotNull(AvatarService.nicknameProblem("O'qituvchi", "Ali", "Valiyev"));
        assertNotNull(AvatarService.nicknameProblem("admin_1", "Ali", "Valiyev"));
        assertNotNull(AvatarService.nicknameProblem("Учитель", "Ali", "Valiyev"));
    }
}
