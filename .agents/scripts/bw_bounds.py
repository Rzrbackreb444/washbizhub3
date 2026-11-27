from PIL import Image
import numpy as np
for n in ["bct-washer","bst-combo"]:
    im = Image.open(f".agents/outputs/bw/crops/{n}.png").convert("L")
    a = np.asarray(im).astype(float)
    h,w = a.shape
    colv = a.std(axis=0); rowv = a.std(axis=1)
    ct, rt = colv.max()*0.18, rowv.max()*0.18
    cols = np.where(colv>ct)[0]; rows = np.where(rowv>rt)[0]
    print(f"{n}: size={w}x{h}  machine cols {cols.min()}..{cols.max()}  rows {rows.min()}..{rows.max()}")
    print(f"   -> as fractions of crop: x {cols.min()/w:.4f}..{cols.max()/w:.4f}  y {rows.min()/h:.4f}..{rows.max()/h:.4f}")
