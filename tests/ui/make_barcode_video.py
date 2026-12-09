"""Draws a real EAN-13 barcode and turns it into a Y4M video that Chrome's fake camera plays.
Used by the UI test to prove the scanner decodes a barcode end to end.
Usage: python3 make_barcode_video.py 5449000000996 out.y4m
"""
import subprocess
import sys
from PIL import Image, ImageDraw

L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"]
G = ["0100111", "0110011", "0011011", "0100001", "0011101", "0111001", "0000101", "0010001", "0001001", "0010111"]
R = ["1110010", "1100110", "1101100", "1000010", "1011100", "1001110", "1010000", "1000100", "1001000", "1110100"]
PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"]


def ean13_bits(code: str) -> str:
    assert len(code) == 13 and code.isdigit()
    first, left, right = int(code[0]), code[1:7], code[7:]
    bits = "101"
    for i, d in enumerate(left):
        bits += (L if PARITY[first][i] == "L" else G)[int(d)]
    bits += "01010"
    for d in right:
        bits += R[int(d)]
    return bits + "101"


def draw(code: str, w=640, h=480) -> Image.Image:
    bits = ean13_bits(code)
    module = 4
    quiet = 12 * module
    bw = len(bits) * module + 2 * quiet
    img = Image.new("RGB", (w, h), "white")
    d = ImageDraw.Draw(img)
    x0 = (w - bw) // 2 + quiet
    for i, b in enumerate(bits):
        if b == "1":
            d.rectangle([x0 + i * module, 140, x0 + (i + 1) * module - 1, 340], fill="black")
    return img


if __name__ == "__main__":
    code, out = sys.argv[1], sys.argv[2]
    png = out + ".png"
    draw(code).save(png)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-i", png, "-t", "4", "-r", "10",
                    "-pix_fmt", "yuv420p", out], check=True)
    print(out)
