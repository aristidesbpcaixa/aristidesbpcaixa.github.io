"""Faz lobby/fundo.webp a partir da imagem do dono: tira os textos que a página escreve por cima (faixa, DUO, ícones, balão) e alarga os lados para telas compridas. Uso: python3 fundo_lobby.py imagem saida.webp"""
import sys
import cv2,numpy as np
i=cv2.imread(sys.argv[1]);H,W=i.shape[:2]
m=np.zeros((H,W),np.uint8)
def r(a,b,c,d): m[b:d,a:c]=255
r(176,24,468,50)            # DUO
r(998,14,1036,60); r(1040,20,1172,54); r(1200,20,1314,54)
o=cv2.inpaint(i,m,6,cv2.INPAINT_TELEA)
m[:]=0; r(918,344,1222,434); o=cv2.inpaint(o,m,8,cv2.INPAINT_TELEA)
# texto da faixa: cada linha recebe a cor do lado (fundo liso)
for y in range(8,58):
    k=int(481+(y-8)*0.5); e=o[y,k+2:k+5].mean(0); d=o[y,1344-k-6:1344-k-3].mean(0); n=1344-2*k-8
    t=np.linspace(0,1,n)[:,None]; o[y,k+4:k+4+n]=e*(1-t)+d*t
o = o
B=200; m[:]=0; r(16,8,182,130); r(1084,666,1322,738); z=cv2.inpaint(o,m,6,cv2.INPAINT_TELEA); w=cv2.copyMakeBorder(z,0,0,B,B,cv2.BORDER_REFLECT_101); w[:,B:B+W]=o
b=cv2.GaussianBlur(w,(0,0),9); x=np.arange(w.shape[1]); d=np.maximum(np.maximum(B-x,x-(B+W)),0)/B; a=np.clip(d*3,0,1)[None,:,None]; s=(1-.45*np.clip(d,0,1))[None,:,None]
w=((w*(1-a)+b*a)*s).astype(np.uint8)
cv2.imwrite(sys.argv[2],w,[cv2.IMWRITE_WEBP_QUALITY,88])
