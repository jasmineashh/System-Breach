from PIL import Image
from pathlib import Path
from collections import defaultdict, Counter
from functools import lru_cache

# ========================================
# ASSET PATHS
# ========================================

ROOT = Path(__file__).resolve().parent

CHARACTERS = (
    ROOT / "client" / "public" / "assets" / "characters"
)

COLORS_DIR = CHARACTERS / "base" / "colors"

SPRITESHEETS_DIR = CHARACTERS / "spritesheets"

COLORS = [
    "blue",
    "green",
    "orange",
    "pink",
    "purple",
    "red",
    "yellow"
]

# ========================================
# LOAD ORIGINAL CYAN IMAGES
# ========================================

cyan_base = Image.open(
    COLORS_DIR / "astronaut_cyan.png"
).convert("RGBA")

cyan_walk = Image.open(
    SPRITESHEETS_DIR / "astronaut_cyan_walk.png"
).convert("RGBA")

print("Original spritesheet:", cyan_walk.size)

print("\nGenerating walking spritesheets...\n")

# ========================================
# BUILD COLOR MAPPING
# ========================================

def build_color_mapping(source, target):

    if source.size != target.size:
        raise ValueError(
            "Reference images must have matching dimensions"
        )

    samples = defaultdict(Counter)

    for src, dst in zip(
        source.getdata(),
        target.getdata()
    ):

        if src[3] < 240 or dst[3] < 240:
            continue

        samples[src[:3]][dst[:3]] += 1

    mapping = {
        src: counts.most_common(1)[0][0]
        for src, counts in samples.items()
    }

    return mapping


# ========================================
# RECOLOR WALKING SPRITESHEET
# ========================================

def recolor_spritesheet(image, mapping):

    palette = list(mapping.keys())

    @lru_cache(maxsize=None)
    def convert_color(r, g, b):

        original = (r, g, b)

        # Exact reference color match

        if original in mapping:
            return mapping[original]

        # Find closest reference color

        nearest = min(
            palette,
            key=lambda c: (
                (r - c[0]) ** 2
                + (g - c[1]) ** 2
                + (b - c[2]) ** 2
            )
        )

        distance = sum(
            (original[i] - nearest[i]) ** 2
            for i in range(3)
        )

        # Preserve unrelated colors

        if distance > 35 ** 2:
            return original

        replacement = mapping[nearest]

        # Preserve shading differences

        return tuple(
            max(
                0,
                min(
                    255,
                    original[i]
                    + replacement[i]
                    - nearest[i]
                )
            )
            for i in range(3)
        )

    result = image.copy()

    pixels = []

    for r, g, b, a in image.getdata():

        if a == 0:

            pixels.append((r, g, b, a))
            continue

        new_r, new_g, new_b = convert_color(
            r, g, b
        )

        pixels.append(
            (new_r, new_g, new_b, a)
        )

    result.putdata(pixels)

    return result


# ========================================
# GENERATE ALL COLORS
# ========================================

generated = 0

for color in COLORS:

    reference_path = (
        COLORS_DIR / f"astronaut_{color}.png"
    )

    output_path = (
        SPRITESHEETS_DIR
        / f"astronaut_{color}_walk.png"
    )

    try:

        if output_path.exists():
            print(f"[SKIPPED] {output_path.name} already exists")
            continue

        target_base = Image.open(
            reference_path
        ).convert("RGBA")

        mapping = build_color_mapping(
            cyan_base,
            target_base
        )

        if not mapping:
            raise ValueError("No reference colors found")

        colored_walk = recolor_spritesheet(
            cyan_walk,
            mapping
        )

        colored_walk.save(output_path)

        generated += 1

        print(f"[SUCCESS] {output_path.name}")

    except Exception as error:

        print(f"[ERROR] {color}: {error}")


# ========================================
# FINISHED
# ========================================

print("\n========================================")

print(f"Generated {generated} walking spritesheets.")

print("Original cyan spritesheet was not modified.")

print("========================================")