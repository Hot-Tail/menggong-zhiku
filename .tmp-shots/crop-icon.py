from PIL import Image
# 图标位置（CSS px，DPR=1 无头）：首页 img top 766.3，内页 764.8；x 找图标注
for name in ('home', 'inner'):
    im = Image.open(f'.tmp-shots/icon-full-{name}.png')
    w, h = im.size
    # 裁页脚区域（y 750-800），全宽
    crop = im.crop((0, 740, w, 800)).resize((w*2, 120), Image.LANCZOS)
    crop.save(f'.tmp-shots/icon-crop-{name}.png')
    print(name, im.size)
