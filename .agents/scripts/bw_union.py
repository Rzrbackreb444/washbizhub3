from rembg import remove, new_session
from PIL import Image, ImageFilter
import numpy as np
from scipy import ndimage
import os
os.makedirs(".agents/outputs/bw/union", exist_ok=True)
s1 = new_session("isnet-general-use"); s2 = new_session("u2net")
for n in ["bct-washer","bt-dryer"]:
    img = Image.open(f".agents/outputs/bw/crops/{n}.png").convert("RGBA")
    a1 = np.array(remove(img, session=s1, alpha_matting=False))[:,:,3]
    a2 = np.array(remove(img, session=s2, alpha_matting=False))[:,:,3]
    union = np.maximum(a1, a2)
    m = union > 110
    m = ndimage.binary_closing(m, structure=np.ones((9,9)))
    m = ndimage.binary_fill_holes(m)
    lab,n_ = ndimage.label(m)
    if n_:
        sizes = ndimage.sum(m,lab,range(1,n_+1))
        m = (lab == int(np.argmax(sizes))+1)
    cov1 = (a1>110).sum(); cov2=(a2>110).sum()
    print(f"{n}: isnet={cov1} u2net={cov2} union_kept={int(m.sum())}")
    out = np.array(img); out[:,:,3] = np.where(m,255,0).astype(np.uint8)
    o = Image.fromarray(out)
    o.putalpha(o.getchannel("A").filter(ImageFilter.GaussianBlur(0.8)))
    o = o.crop(o.getbbox())
    w,h = o.size; o = o.resize((max(1,round(w*1100/h)),1100), Image.LANCZOS)
    o.save(f".agents/outputs/bw/union/{n}.png")
    bg = Image.new("RGBA", o.size, (255,255,255,255))
    Image.alpha_composite(bg,o).convert("RGB").save(f".agents/outputs/bw/union/{n}-onwhite.jpg", quality=93)
    print(f"   -> {o.size}")
