from rembg import remove, new_session
from PIL import Image
import os
os.makedirs(".agents/outputs/bw/u2net", exist_ok=True)
os.makedirs(".agents/outputs/bw/onwhite", exist_ok=True)
names = ["bct-washer","bst-combo","bt-dryer","btt-stack"]

def onwhite(im, path):
    bg = Image.new("RGBA", im.size, (255,255,255,255))
    Image.alpha_composite(bg, im).convert("RGB").save(path)

# preview existing isnet results honestly (on white, like the real card)
for n in names:
    im = Image.open(f".agents/outputs/bw/nobg/{n}.png").convert("RGBA")
    onwhite(im, f".agents/outputs/bw/onwhite/isnet-{n}.jpg")
print("isnet previews done", flush=True)

sess = new_session("u2net")
for n in names:
    img = Image.open(f".agents/outputs/bw/crops/{n}.png").convert("RGBA")
    out = remove(img, session=sess, alpha_matting=False)
    b = out.getbbox()
    if b: out = out.crop(b)
    out.save(f".agents/outputs/bw/u2net/{n}.png")
    onwhite(out, f".agents/outputs/bw/onwhite/u2net-{n}.jpg")
    print(f"u2net {n}: {out.size}", flush=True)
print("ALLDONE", flush=True)
