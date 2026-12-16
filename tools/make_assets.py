#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460): cabine de manobra
ferroviária — semáforo, chave de desvio e vagões azul/verde; no GIF a
alavanca vira, o sinal acende verde e o vagão verde entra na via."""
from PIL import Image, ImageDraw, ImageFont
import os
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
W, H = 820, 460
def fonte(tam, negrito=False):
    nomes = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf" if negrito
             else "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
             "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]
    for n in nomes:
        if os.path.exists(n):
            return ImageFont.truetype(n, tam)
    return ImageFont.load_default()
def vagao(d, x, y, cor, nome, versao, ativo):
    d.rounded_rectangle([x, y, x+270, y+104], radius=12, fill=cor)
    d.rectangle([x+16, y+14, x+96, y+40], fill=(236, 229, 211))
    d.text((x+56, y+27), nome, font=fonte(16, True), fill=(34, 34, 34), anchor="mm")
    d.text((x+135, y+64), versao, font=fonte(26, True), fill=(255, 255, 255), anchor="mm")
    d.text((x+135, y+90), "100% do tráfego" if ativo else "via lateral",
           font=fonte(14), fill=(255, 255, 255), anchor="mm")
    for cx in (x+48, x+222):
        d.ellipse([cx-22, y+96, cx+22, y+140], fill=(12, 13, 15), outline=(139, 133, 120), width=6)
def cena(quadro=11):
    img = Image.new("RGB", (W, H), (20, 22, 26)); d = ImageDraw.Draw(img)
    d.text((410, 40), "ARA 769 · Blue-Green Manager", font=fonte(29, True), fill=(236, 229, 211), anchor="mm")
    d.text((410, 72), "dois vagões, uma chave de desvio — troca instantânea, zero downtime",
           font=fonte(15), fill=(168, 162, 148), anchor="mm")
    virado = quadro >= 6
    # semáforo
    d.rounded_rectangle([52, 120, 128, 300], radius=16, fill=(16, 18, 22), outline=(58, 63, 71), width=3)
    d.ellipse([68, 140, 112, 184], fill=(42, 45, 51) if virado else (212, 58, 46))
    d.ellipse([68, 206, 112, 250], fill=(55, 178, 77) if virado else (42, 45, 51))
    d.text((90, 278), "sinal", font=fonte(13), fill=(168, 162, 148), anchor="mm")
    # vagões: o verde avança quando a chave vira
    avanco = max(0, quadro - 5) * 4
    vagao(d, 180, 150, (29, 78, 158), "AZUL", "v1.4.2", not virado)
    vagao(d, 490 - avanco, 150, (32, 97, 63), "VERDE", "v1.5.0", virado)
    # trilho
    for x in range(150, 790, 42):
        d.rectangle([x, 296, x+12, 318], fill=(74, 58, 40))
    d.rectangle([140, 300, 800, 307], fill=(139, 133, 120))
    # alavanca
    import math
    ang = math.radians(-30 + min(quadro, 8) * 8)
    bx, by = 410, 404
    ex, ey = bx + 86 * math.sin(ang), by - 86 * math.cos(ang)
    d.line([bx, by, ex, ey], fill=(139, 133, 120), width=11)
    d.ellipse([ex-17, ey-17, ex+17, ey+17], fill=(212, 58, 46), outline=(122, 29, 22), width=3)
    d.ellipse([bx-14, by-14, bx+14, by+14], fill=(58, 63, 71))
    d.text((410, 434), "health checks verdes → virar a chave → rollback em segundos · 127.0.0.1:7690",
           font=fonte(14), fill=(168, 162, 148), anchor="mm")
    return img
def main():
    os.makedirs(os.path.join(RAIZ, "assets"), exist_ok=True)
    cena().save(os.path.join(RAIZ, "assets", "print.png"))
    quadros = [cena(q) for q in range(12)]
    quadros[0].save(os.path.join(RAIZ, "assets", "demo.gif"), save_all=True,
                    append_images=quadros[1:], duration=200, loop=0)
    print("print.png e demo.gif gerados")
if __name__ == "__main__":
    main()
