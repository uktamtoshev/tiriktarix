#!/usr/bin/env bash
#
# Tirik tarix — PWA ikonkalarini emblemadan yasaydi (B38).
#
# NEGA KERAK. manifest.webmanifest 192 va 512 px ikonka, shuningdek «maskable»
# ikonka so'raydi. Maskable ikonkada belgi o'rtadagi 80% «xavfsiz zona»da
# turishi kerak: Android uni doira yoki yumaloq kvadrat qilib qirqadi, chekkasi
# kesilib ketmasin. Shuning uchun emblema 80% ga kichraytirilib, krem fonga
# (#ede2c8) qo'yiladi.
#
# ISHLATISH:  tools/make_pwa_icons.sh
# TALAB: macOS `sips`. Emblema burchaklari shaffof — krem fonga yopishtirish
# uchun python3 + Pillow bo'lsa ishlatiladi; bo'lmasa faqat `sips` bilan
# yon tomonlarga krem qo'shiladi (burchaklar shaffof qolishi mumkin).
#
# Qayta ishga tushirish xavfsiz: natija fayllar ustiga yoziladi.

set -eu

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOGO="$ROOT/frontend/public/logo"
SRC="$LOGO/tirik-tarix-emblem-512.png"
ICON_192="$LOGO/tirik-tarix-icon-192.png"
ICON_MASK="$LOGO/tirik-tarix-icon-512-maskable.png"
CREAM="EDE2C8"

command -v sips >/dev/null || { echo "sips topilmadi (faqat macOS)" >&2; exit 1; }
[ -f "$SRC" ] || { echo "Manba yo'q: $SRC" >&2; exit 1; }

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# 1) 192x192 — oddiy ikonka
sips -z 192 192 "$SRC" --out "$ICON_192" >/dev/null

# 2) maskable 512 — emblema 80% (410 px), atrofi krem
sips -z 410 410 "$SRC" --out "$TMP/small.png" >/dev/null
sips --padToHeightWidth 512 512 --padColor "$CREAM" "$TMP/small.png" --out "$ICON_MASK" >/dev/null

# 3) shaffof burchaklarni kremga to'ldirish (Pillow bo'lsa)
if python3 -c "import PIL" 2>/dev/null; then
  python3 - "$ICON_MASK" "$CREAM" <<'PY'
import sys
from PIL import Image
path, cream = sys.argv[1], sys.argv[2]
fg = Image.open(path).convert("RGBA")
bg = Image.new("RGBA", fg.size, tuple(int(cream[i:i + 2], 16) for i in (0, 2, 4)) + (255,))
bg.alpha_composite(fg)
bg.convert("RGB").save(path, optimize=True)
PY
else
  echo "Ogohlantirish: Pillow yo'q — maskable ikonka burchaklari shaffof qolishi mumkin" >&2
fi

echo "Tayyor:"
sips -g pixelWidth -g pixelHeight "$ICON_192" "$ICON_MASK" | grep -E "png|pixel"
