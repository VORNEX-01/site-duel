from PIL import Image
from pathlib import Path
p=Path('F:/projects/site-duel/docs/screenshots')
frames=[]
for name in ['duel-frame-1.png','weigh-in-desktop.png','duel-frame-3.png']:
 im=Image.open(p/name).convert('RGB').resize((960,600))
 frames.append(im.convert('P',palette=Image.Palette.ADAPTIVE))
frames[0].save(p/'duel.gif',save_all=True,append_images=frames[1:],duration=[1400,900,1800],loop=0,optimize=True)
print('GIF created', (p/'duel.gif').stat().st_size)
