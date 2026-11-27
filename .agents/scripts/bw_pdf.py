import fitz, os
src = "attached_assets/BLUE_20Mail_20Out.pdf_1786628529086.pdf"
doc = fitz.open(src)
print(f"pages={doc.page_count} meta={doc.metadata.get('title')!r}")
os.makedirs(".agents/outputs/bw/pages", exist_ok=True)
os.makedirs(".agents/outputs/bw/embedded", exist_ok=True)
for i, page in enumerate(doc):
    print(f"\n--- page {i} rect={page.rect} ---")
    pix = page.get_pixmap(matrix=fitz.Matrix(2,2))
    pix.save(f".agents/outputs/bw/pages/page{i}.png")
    imgs = page.get_images(full=True)
    print(f"embedded images: {len(imgs)}")
    for j, im in enumerate(imgs):
        xref = im[0]
        try:
            d = doc.extract_image(xref)
        except Exception as e:
            print(f"  x{xref}: FAIL {e}"); continue
        w,h,ext = d["width"], d["height"], d["ext"]
        out = f".agents/outputs/bw/embedded/p{i}_x{xref}_{w}x{h}.{ext}"
        open(out,"wb").write(d["image"])
        print(f"  x{xref}: {w}x{h} {ext} smask={im[1]} -> {out}")
