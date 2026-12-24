"""Transforma um video gerado a partir da gravura no filme em ciclo da carta.

uso: python3 filme.py <carta 0-21> <video.mp4> [primeiro fotograma]
Alinha o video com public/gravuras/NN/chapa.webp, fecha o ciclo e escreve
public/gravuras/NN/filme.mp4. Funciona com videos da carta inteira (9:16) e
so da parte de cima (16:9): o resto fica com a gravura parada.
Precisa de opencv-python, numpy, pillow e ffmpeg.
"""
import os, subprocess, sys
import cv2
import numpy as np
from PIL import Image

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/gravuras")
carta, video = int(sys.argv[1]), sys.argv[2]
pasta = f"{RAIZ}/{carta:02d}"
chapa = np.array(Image.open(pasta + "/chapa.webp").convert("RGB"))[..., ::-1].astype(np.float32)

cap, F = cv2.VideoCapture(video), []
while True:
    ok, f = cap.read()
    if not ok:
        break
    F.append(f)
cinza = lambda a: cv2.cvtColor(a, cv2.COLOR_BGR2GRAY)
sift, bf = cv2.SIFT_create(4000), cv2.BFMatcher()
kp, dp = sift.detectAndCompute(cinza(chapa.astype(np.uint8)), None)


def alinhar(n):
    k, d = sift.detectAndCompute(cinza(F[n]), None)
    m = [a for a, b in bf.knnMatch(d, dp, k=2) if a.distance < 0.75 * b.distance]
    M, dentro = cv2.estimateAffine2D(
        np.float32([k[x.queryIdx].pt for x in m]), np.float32([kp[x.trainIdx].pt for x in m]),
        ransacReprojThreshold=4, maxIters=5000)
    return M, int(dentro.sum())


# A camara tem de estar fixa: compara-se o alinhamento do inicio e do fim.
(M0, _), (M, pontos) = alinhar(0), alinhar(len(F) - 6)
desvio = float(np.abs(M0 - M).max())
print(f"pontos {pontos}, desvio da camara {desvio:.1f} (acima de 8: a camara mexeu, rever)")

# Ciclo: o inicio que mais se parece com o fim.
mini = [cv2.resize(cinza(f), (192, 336)).astype(float) for f in F]
inicio = int(sys.argv[3]) if len(sys.argv) > 3 else min(range(30), key=lambda a: np.abs(mini[a] - mini[-1]).mean())
print("inicio", inicio, "diferenca %.1f" % np.abs(mini[inicio] - mini[-1]).mean())

h, w = F[0].shape[:2]
deitado = w > h
um = np.full((h, w), 255, np.float32)
um[:26] = 0
um[-(60 if deitado else 26):] = 0
um[:, :8] = um[:, -8:] = 0
k = cv2.warpAffine(um, M, (800, 1200))
k = cv2.GaussianBlur(cv2.erode(k, np.ones((13, 13))), (0, 0), 14 if deitado else 5)[..., None] / 255
saida = [cv2.warpAffine(f, M, (800, 1200), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE) * k + chapa * (1 - k)
         for f in F[inicio:]]
if deitado:  # acerta a cor do video com a da gravura, para nao se notar a juncao
    dentro = k[..., 0] > 0.99
    a, b = cv2.GaussianBlur(cv2.warpAffine(F[-1], M, (800, 1200)).astype(np.float32), (0, 0), 6)[dentro], \
        cv2.GaussianBlur(chapa, (0, 0), 6)[dentro]
    A = np.c_[a, np.ones(len(a))]
    X = np.linalg.lstsq(A[::7], b[::7], rcond=None)[0].astype(np.float32)
    saida = [(cv2.warpAffine(f, M, (800, 1200), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
              @ X[:3] + X[3]) * k + chapa * (1 - k) for f in F[inicio:]]
d = 8
fim = [saida[len(saida) - d + j] * (1 - (j + 1) / (d + 1)) + saida[j] * (j + 1) / (d + 1) for j in range(d)]
saida = saida[d:-d] + fim
r = d + 20  # comeca no fim calmo, junto da pose da gravura
saida = saida[-r:] + saida[:-r]

destino = pasta + "/filme.mp4"
p = subprocess.Popen(
    ("ffmpeg -y -loglevel error -f rawvideo -pix_fmt bgr24 -s 800x1200 -r 24 -i - "
     "-vf hqdn3d=1.5:1.5:4:4,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -c:v libx264 -preset medium "
     "-crf 27 -profile:v high -level 4.0 -colorspace bt709 -color_primaries bt709 -color_trc bt709 "
     "-movflags +faststart -g 48").split() + [destino], stdin=subprocess.PIPE)
for f in saida:
    p.stdin.write(np.clip(f, 0, 255).astype(np.uint8).tobytes())
p.stdin.close()
p.wait()
print("escrito", destino, len(saida), "fotogramas", os.path.getsize(destino) // 1024, "KB")
