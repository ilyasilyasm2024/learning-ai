# Convolution b lyedd (numpy) w b PyTorch: nafs natija.
# Usage (mn dossier dyal projet):
#   pip install numpy torch
#   python scripts/convolution.py
import numpy as np
import torch
import torch.nn.functional as F

# Tswira 7×7: morba3 byed 3×3 f lwest (1 = byed, 0 = k7el)
img = np.zeros((7, 7))
img[2:5, 2:5] = 1

# Sobel x: kayl9a l'7wash l3moudiya
kernel = np.array([
    [-1, 0, 1],
    [-2, 0, 2],
    [-1, 0, 1],
])


def conv2d(img, kernel):
    """Convolution b lyedd: nmshiw b morba3, ndrbo, njem3o."""
    k = kernel.shape[0]
    out_h = img.shape[0] - k + 1
    out_w = img.shape[1] - k + 1
    out = np.zeros((out_h, out_w))
    for y in range(out_h):
        for x in range(out_w):
            window = img[y:y + k, x:x + k]       # morba3 3×3 mn tswira
            out[y, x] = (window * kernel).sum()  # darb khana b khana, w jam3
    return out


out = conv2d(img, kernel)
print("output b lyedd:", out.shape)
print(out.astype(int))

# Nafs l'7aja b PyTorch: shape (batch, channels, H, W)
t = torch.tensor(img, dtype=torch.float32)[None, None]
w = torch.tensor(kernel, dtype=torch.float32)[None, None]
out_torch = F.conv2d(t, w)
print("PyTorch:", tuple(out_torch.shape))
print("b7al b7al?", np.allclose(out, out_torch[0, 0].numpy()))

# Layer dyal model: 16 kernels, kol wa7ed 3×3×3 (tswira mlwna), les poids kaybdaw random
conv = torch.nn.Conv2d(in_channels=3, out_channels=16, kernel_size=3)
print("poids:", tuple(conv.weight.shape))
rgb = torch.rand(1, 3, 224, 224)
print("feature maps:", tuple(conv(rgb).shape))
