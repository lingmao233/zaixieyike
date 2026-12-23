"""Optional rebuild of the offline surface kernel. Requires pip install ziglang==0.14.1."""
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parents[1] / "zaixieyike" / "renderer"
symbols = """
paint splat depth mixing stain mixR mixG mixB velX velY foam gloss stretchX
stretchY sink cut cellIndexHi jointHi shineSideHi state loose dirtyBlock source
inside base pixels downsample cells tessellate grainLut grain fields fracture packFields
coat stainR stainG stainB
""".split()
for name, flags in [("surface.wasm", []), ("surface-simd.wasm", ["-msimd128"])]:
    subprocess.run([
        sys.executable, "-m", "ziglang", "cc", "-target", "wasm32-freestanding",
        "-O3", "-ffast-math", "-fno-builtin", "-nostdlib", "-Wl,--no-entry", *flags,
        *(f"-Wl,--export={symbol}" for symbol in symbols),
        "-s", "-o", name, "surface.c"
    ], cwd=root, check=True)
    print(name, (root / name).stat().st_size, "bytes")
