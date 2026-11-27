import pymupdf
doc = pymupdf.open("attached_assets/BLUE_20Mail_20Out.pdf_1786628529086.pdf")
ZOOM = 6
JOBS = {
  0: ("bct-washer", 0.046, 0.443, 0.290, 0.955),
  1: ("bst-combo",  0.060, 0.385, 0.235, 0.955),
  2: ("bt-dryer",   0.046, 0.400, 0.266, 0.905),
  3: ("btt-stack",  0.036, 0.385, 0.251, 0.940),
}
for pno,(name,fx0,fy0,fx1,fy1) in JOBS.items():
    page = doc[pno]; r = page.rect
    clip = pymupdf.Rect(r.x0+fx0*r.width, r.y0+fy0*r.height,
                        r.x0+fx1*r.width, r.y0+fy1*r.height)
    pix = page.get_pixmap(matrix=pymupdf.Matrix(ZOOM,ZOOM), clip=clip)
    out = f".agents/outputs/bw/crops/{name}.png"; pix.save(out)
    print(f"p{pno} {name}: {pix.width}x{pix.height}")
