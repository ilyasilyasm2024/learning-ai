# Kifach pixel mktoub f memory, w kifach l'AI kat9rah.
# Usage (mn dossier dyal projet):
#   pip install numpy pillow torch
#   python scripts/pixel_memory.py
import numpy as np
import torch
from PIL import Image

# 1. Decode: PNG → tableau numpy (H, W, C)
img = np.array(Image.open("public/examples/tiny.png"))
print("shape:", img.shape, "dtype:", img.dtype)
print(img)

# 2. Pixel (x=2, y=1): ster 1, pixel 2
print("img[1, 2]    =", img[1, 2])
print("img[1, 2, 0] =", img[1, 2, 0])

# 3. Memory: bytes kif ma hma
raw = img.tobytes()
print("bytes:", len(raw))
print(raw.hex(" "))
print("strides:", img.strides)

H, W, C = img.shape
y, x, c = 1, 2, 0
i = (y * W + x) * C + c
print("index:", i, "→ raw[i] =", raw[i])

# 4. PyTorch: (H, W, C) uint8 → (1, C, H, W) float32 bin 0 w 1
t = torch.from_numpy(img).permute(2, 0, 1).float() / 255
t = t.unsqueeze(0).contiguous()
print("tensor:", tuple(t.shape), t.dtype, "strides:", t.stride())
print("channel R:\n", t[0, 0])
print("float32 lwel f memory:", t.numpy().tobytes()[:4].hex(" "))

# 5. L'model kay9ra: conv 2×2 kaychouf 2×2 pixels × 3 channels = 12 ra9m
torch.manual_seed(0)
conv = torch.nn.Conv2d(in_channels=3, out_channels=1, kernel_size=2)
out = conv(t)
print("out shape:", tuple(out.shape))
manual = (conv.weight[0] * t[0, :, 0:2, 0:2]).sum() + conv.bias[0]
print("b lyedd == conv?", torch.allclose(manual, out[0, 0, 0, 0]))
