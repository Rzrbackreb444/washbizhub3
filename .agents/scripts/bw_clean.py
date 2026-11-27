from PIL import Image, ImageFilter
import numpy as np
from scipy import ndimage
SRC = {"bst-combo": ".agents/outputs/bw/u2net/bst-combo.png",
       "btt-stack": ".agents/outputs/bw/nobg/btt-stack.png"}
TARGET_H = 1100
for name, path in SRC.items():
    im = Image.open(path).convert("RGBA")
    a = np.array(im); alpha = a[:,:,3]
    solid = alpha > 200
    lab, n = ndimage.label(solid)
    if n == 0: raise SystemExit("no mask")
    sizes = ndimage.sum(solid, lab, range(1, n+1))
    keep = int(np.argmax(sizes)) + 1
    dropped = int(solid.sum() - sizes[keep-1])
    core = (lab == keep)
    core = ndimage.binary_fill_holes(core)
    print(f"{name}: {n} solid regions; dropped {dropped}px of stray remnants")
    a[:,:,3] = np.where(core, 255, 0).astype(np.uint8)
    out = Image.fromarray(a)
    # 1px feather so edges are not aliased
    al = out.getchannel("A").filter(ImageFilter.GaussianBlur(0.8))
    out.putalpha(al)
    b = out.getbbox(); out = out.crop(b)
    w,h = out.size
    out = out.resize((max(1,round(w*TARGET_H/h)), TARGET_H), Image.LANCZOS)
    out.save(f".agents/outputs/bw/final/{name}.png")
    bg = Image.new("RGBA", out.size, (255,255,255,255))
    Image.alpha_composite(bg, out).convert("RGB").save(f".agents/outputs/bw/final/{name}-onwhite.jpg", quality=93)
    print(f"   -> {out.size}")
