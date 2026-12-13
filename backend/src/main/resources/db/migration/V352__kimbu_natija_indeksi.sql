-- «Kim bu?» (B47): «Bugun N% topdi» — bugungi kimbu:{slug} natijalarini sanash.
-- Hozir quiz_results da faqat (profile_id, created_at) indeksi bor — scope bo'yicha sanash butun jadvalni o'qirdi.
CREATE INDEX IF NOT EXISTS idx_quiz_results_scope_created ON quiz_results (scope, created_at);
