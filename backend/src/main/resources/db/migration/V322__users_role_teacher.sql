-- users.role cheklovi faqat USER va ADMIN ni o'tkazardi (V37). V320 da
-- TEACHER roli paydo bo'ldi, lekin cheklov yangilanmagan edi — panelda
-- «Сделать учителем» bosilganda baza rad etardi. Tuzatish.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
    CHECK (role IN ('USER', 'TEACHER', 'ADMIN'));
