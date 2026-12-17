from pathlib import Path
from PIL import Image,ImageDraw
import base64,shutil
r=Path(__file__).resolve().parents[1];assets=r/'public/assets';original=r/'branding/official-logo-original.jpeg'
if not original.exists():shutil.copyfile(assets/'fustechhub-logo.jpeg',original)
im=Image.open(original).convert('RGBA');size=im.size;scale=4
mask=Image.new('L',(size[0]*scale,size[1]*scale),0);ImageDraw.Draw(mask).ellipse((212*scale,240*scale,1042*scale,1072*scale),fill=255);mask=mask.resize(size,Image.Resampling.LANCZOS);im.putalpha(mask);im=im.crop((210,238,1044,1074));px=im.load()
for y in range(im.height):
 for x in range(im.width):
  rr,gg,bb,aa=px[x,y]
  if aa and bb<85 and rr<65 and gg<65:px[x,y]=(rr,gg,bb,round(aa*max(0,min(1,(bb-35)/50))))
im.save(assets/'fustechhub-logo.png')
# Compatibility aliases now contain only the official circle with transparency.
encoded=base64.b64encode((assets/'fustechhub-logo.png').read_bytes()).decode()
for p in assets.glob('wumi-*.svg'):
 wide='logo' in p.name
 width=900 if wide else 256
 text='<text x="275" y="155" font-family="Arial,sans-serif" font-weight="700" font-size="66" fill="'+('#ffffff' if 'white' in p.name else '#edf2fb')+'">FUSTECHHub</text>' if wide else ''
 p.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} 256"><image href="data:image/png;base64,{encoded}" width="256" height="256" preserveAspectRatio="xMidYMid meet"/>{text}</svg>')
im.save(assets/'wumi-logo-royal-transparent.png')
hero=assets/'campus-shopping-hero.png'
if hero.exists():
 h=Image.open(hero);h.crop((int(h.width*.36),0,h.width,h.height)).save(assets/'campus-shopping-hero.webp',quality=88)
print('Transparent official logo:',im.size,im.mode,'corners alpha:',[im.getpixel(p)[3] for p in [(0,0),(im.width-1,0),(0,im.height-1),(im.width-1,im.height-1)]])
