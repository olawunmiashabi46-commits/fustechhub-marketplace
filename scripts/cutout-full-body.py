from PIL import Image,ImageDraw,ImageChops
from rembg import remove,new_session
from pathlib import Path
root=Path(__file__).resolve().parents[1]
im=Image.open(root/'branding/campus-shopping-full-body-source.png').convert('RGBA')
a=remove(im,session=new_session('isnet-general-use')).getchannel('A')
# Segmentation confuses white paper bags with the studio backdrop. Restore their
# true photographic pixels using hand-traced silhouettes, not generated colour.
s=4;patch=Image.new('L',(im.width*s,im.height*s),0);d=ImageDraw.Draw(patch)
def poly(points):d.polygon([(round(x*s),round(y*s))for x,y in points],fill=255)
def line(points,w=3):d.line([(round(x*s),round(y*s))for x,y in points],fill=255,width=round(w*s),joint='curve')
poly([(250,406),(291,405),(341,683),(249,698),(244,657)])
poly([(622,411),(739,394),(801,657),(719,696),(628,706)])
poly([(574,421),(591,374),(598,345),(614,327),(644,309),(666,298),(681,295),(692,302),(697,315),(691,330),(675,346),(666,357),(638,361),(619,383),(606,423)])
for pts in [[(628,413),(651,342),(655,336),(661,410)],[(650,405),(658,342),(664,342),(681,405)],[(671,407),(675,343),(679,334),(699,400)],[(208,399),(222,339),(228,334),(239,405)],[(230,407),(229,336),(234,340),(252,405)]]:line(pts,2.8)
a=ImageChops.lighter(a,patch.resize(im.size,Image.Resampling.LANCZOS));im.putalpha(a)
b=a.getbbox();im=im.crop((max(0,b[0]-16),max(0,b[1]-16),min(im.width,b[2]+16),min(im.height,b[3]+16)))
im.save(root/'public/assets/campus-shopping-full-body.png');print(im.size)
