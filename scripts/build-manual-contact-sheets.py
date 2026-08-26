"""Build visual QA contact sheets for every rendered manual page."""

from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "tmp" / "manual-pdf-qa"
OUTPUT = ROOT / "tmp" / "manual-contact-sheets"
OUTPUT.mkdir(parents=True, exist_ok=True)

THUMB_WIDTH = 230
THUMB_HEIGHT = 325
COLUMNS = 6
ROWS = 4
PAGES_PER_SHEET = COLUMNS * ROWS
LABEL_HEIGHT = 26

for manual_dir in sorted(path for path in SOURCE.iterdir() if path.is_dir()):
    pages = sorted(manual_dir.glob("page-*.png"))
    for batch_index in range(0, len(pages), PAGES_PER_SHEET):
        batch = pages[batch_index : batch_index + PAGES_PER_SHEET]
        sheet = Image.new(
            "RGB",
            (COLUMNS * THUMB_WIDTH, ROWS * (THUMB_HEIGHT + LABEL_HEIGHT)),
            "white",
        )
        draw = ImageDraw.Draw(sheet)
        for index, page_path in enumerate(batch):
            page = Image.open(page_path).convert("RGB")
            page.thumbnail((THUMB_WIDTH - 10, THUMB_HEIGHT - 10))
            column = index % COLUMNS
            row = index // COLUMNS
            x = column * THUMB_WIDTH + (THUMB_WIDTH - page.width) // 2
            y = row * (THUMB_HEIGHT + LABEL_HEIGHT) + LABEL_HEIGHT
            sheet.paste(page, (x, y))
            draw.text(
                (column * THUMB_WIDTH + 8, row * (THUMB_HEIGHT + LABEL_HEIGHT) + 6),
                page_path.stem,
                fill="#23352f",
            )
        destination = OUTPUT / f"{manual_dir.name}-{batch_index // PAGES_PER_SHEET + 1}.jpg"
        sheet.save(destination, quality=88)
        print(destination)
