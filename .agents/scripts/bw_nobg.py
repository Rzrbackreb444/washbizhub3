from rembg import remove, new_session
from PIL import Image
import io, os
os.makedirs(".agents/outputs/bw/nobg", exist_ok=True)
sess = new_session("isnet-general-use")
for n in ["bct-washer","bst-combo","bt-dryer","btt-stack"]:
    src = f".agents/outputs/bw/crops/{n}.png"
    img = Image.open(src).convert("RGBA")
    out = remove(img, session=sess,
                 alpha_matting=True,
                 alpha_matting_foreground_threshold=250,
                 alpha_matting_background_threshold=15,
                 alpha_matting_erode_size=8)
    bbox = out.getbbox()          # trim fully-transparent margins
    if bbox: out = out.crop(bbox)
    dst = f".agents/outputs/bw/nobg/{n}.png"
    out.save(dst)
    print(f"{n}: {out.size[0]}x{out.size[1]} -> {dst}")
