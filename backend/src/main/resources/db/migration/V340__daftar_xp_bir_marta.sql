-- Xatolar daftari: bitta savol uchun +5 XP umrida faqat BIR marta beriladi.
-- Aks holda «ataylab xato yuborish → daftarda ikki marta to'g'ri javob» tsikli
-- (yopilgan yozuv qayta ochiladi) cheksiz XP berardi. Qayta ochilish bayroqni
-- o'zgartirmaydi.

ALTER TABLE review_items ADD COLUMN xp_paid BOOLEAN NOT NULL DEFAULT FALSE;

-- Allaqachon yopilgan yozuvlar uchun XP berilgan
UPDATE review_items SET xp_paid = TRUE WHERE closed_at IS NOT NULL;
