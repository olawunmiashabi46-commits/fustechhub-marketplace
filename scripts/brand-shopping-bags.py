from pathlib import Path
from PIL import Image, ImageFilter
import numpy as np
r=Path(__file__).resolve().parents[1];assets=r/'public/assets'
source=assets/'campus-shopping-full-body-unbranded.png'
if not source.exists():Image.open(assets/'campus-shopping-full-body.png').save(source)
im=Image.open(source).convert('RGBA');logo=Image.open(assets/'fustechhub-logo.png').convert('RGBA')
# Inverse perspective mapping preserves the actual official artwork, rather than
# asking a generative model to redraw its symbol. Coordinates follow paper faces.
for quad in [[(178,478),(233,470),(247,545),(184,555)],[(558,463),(661,442),(687,551),(574,573)]]:
 src=[(0,0),(logo.width,0),(logo.width,logo.height),(0,logo.height)]
 A=[];B=[]
 for (x,y),(u,v) in zip(quad,src):
  A.extend([[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]]);B.extend([u,v])
 coeff=np.linalg.solve(np.array(A),np.array(B));layer=logo.transform(im.size,Image.Transform.PERSPECTIVE,coeff,Image.Resampling.BICUBIC)
 # Borrow the paper's local illumination so the artwork follows its shading,
 # without adding a sticker border or changing the original symbol geometry.
 paper=np.asarray(Image.open(source).convert('RGB').filter(ImageFilter.GaussianBlur(2)),dtype=np.float32)
 ink=np.array(layer,dtype=np.float32)
 shade=np.clip(paper.mean(axis=2)/242.0,0.76,1.025)
 ink[:,:,:3]=np.clip(ink[:,:,:3]*shade[:,:,None],0,255)
 layer=Image.fromarray(ink.astype('uint8'),'RGBA')
 im=Image.alpha_composite(im,layer)
im.save(assets/'campus-shopping-full-body.png')
print('Applied original transparent logo to both white bags; kept unbranded master.')
