from PIL import Image
import numpy as np
from scipy import ndimage

SRC = {"bst-combo": ".agents/outputs/bw/u2net/bst-combo.png",
       "btt-stack": ".agents/outputs/bw/nobg/btt-stack.png"}
TARGET_H = 1100
for name, path in SRC.items():
    im = Image.open(path).convert("RGBA")
    a = np.array(im)
    alpha = a[:,:,3]
    mask = alpha > 24
    lab, n = ndimage.label(mask)
    if n > 1:
        sizes = ndimage.sum(mask, lab, range(1, n+1))
        keep = int(np.argmax(sizes)) + 1
        drop = (lab != keep) & mask
        a[:,:,3] = np.where(lab == keep, alpha, 0)
        print(f"{name}: {n} regions, dropped {int(drop.sum())}px of detached props")
    else:
        print(f"{name}: single region, nothing to drop")
    out = Image.fromarray(a)
    b = out.getbbox()
    if b: out = out.crop(b)
    w,h = out.size
    nw = max(1, round(w * TARGET_H / h))
    out = out.resize((nw, TARGET_H), Image.LANCZOS)
    dst = f".agents/outputs/bw/final/{name}.png"
    import os; os.makedirs(".agents/outputs/bw/final", exist_ok=True)
    out.save(dst)
    bg = Image.new("RGBA", out.size, (255,255,255,255))
    Image.alpha_composite(bg, out).convert("RGB").save(f".agents/outputs/bw/final/{name}-onwhite.jpg", quality=92)
    print(f"   -> {dst} {out.size}")
