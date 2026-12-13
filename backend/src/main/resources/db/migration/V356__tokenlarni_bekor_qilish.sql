-- Parol boshqa kishi (o'qituvchi/admin) tomonidan tiklanganda eski tokenlar yaroqsiz bo'lsin.
ALTER TABLE users ADD COLUMN tokens_valid_after timestamptz;
