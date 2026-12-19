from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1200, 630
art = Image.open("src/assets/art/star-rhone.jpg").convert("RGB")

# cover crop
s = max(W / art.width, H / art.height)
art = art.resize((round(art.width * s), round(art.height * s)), Image.LANCZOS)
x = (art.width - W) // 2
y = int((art.height - H) * 0.1)
bg = art.crop((x, y, x + W, y + H)).filter(ImageFilter.GaussianBlur(1.2))

canvas = Image.new("RGB", (W, H), (7, 10, 20))
canvas.paste(bg, (0, 0))

# darken + left-side gradient for legibility
shade = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(shade)
for i in range(W):
    a = int(150 * max(0, 1 - i / (W * 0.75)))
    d.line([(i, 0), (i, H)], fill=(5, 8, 16, a))
d.rectangle([0, 0, W, H], fill=(5, 8, 16, 40))
canvas = Image.alpha_composite(canvas.convert("RGBA"), shade).convert("RGB")

draw = ImageDraw.Draw(canvas)
font_path = r"C:\Windows\Fonts\NotoSerifSC-VF.ttf"

def serif(size, weight=300):
    f = ImageFont.truetype(font_path, size)
    try:
        f.set_variation_by_axes([weight])
    except Exception:
        pass
    return f

gold = (232, 194, 122)
paper = (239, 233, 221)
muted = (170, 172, 182)

draw.text((80, 92), "M U H U A ' S   R O O M", font=serif(20, 400), fill=gold)
draw.text((80, 210), "木花花", font=serif(132, 300), fill=paper)
draw.line([(84, 392), (250, 392)], fill=(232, 194, 122), width=1)
draw.text((80, 430), "在代码与星光之间，做一个温柔的技术人。", font=serif(36, 300), fill=(214, 208, 196))
draw.text((80, 500), "Agent · 前端 · 机器人", font=serif(24, 400), fill=muted)

canvas.save("public/og.jpg", quality=90, optimize=True)
print("public/og.jpg", canvas.size)
