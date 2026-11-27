from rembg import remove, new_session
from PIL import Image
import os
os.makedirs(".agents/outputs/bw/nobg", exist_ok=True)
sess = new_session("isnet-general-use")
for n in ["bct-washer","bst-combo","bt-dryer","btt-stack"]:
    img = Image.open(f".agents/outputs/bw/crops/{n}.png").convert("RGBA")
    out = remove(img, session=sess, alpha_matting=False)
    bbox = out.getbbox()
    if bbox: out = out.crop(bbox)
    out.save(f".agents/outputs/bw/nobg/{n}.png")
    print(f"{n}: {out.size[0]}x{out.size[1]}", flush=True)
print("ALLDONE", flush=True)
