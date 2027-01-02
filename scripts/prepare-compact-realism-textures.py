from PIL import Image
from pathlib import Path
import shutil
source=Path('blender-assets/textures');out=Path('blender-assets/compact-realism-textures');out.mkdir(exist_ok=True)
for p in source.glob('*.jpg'):
 im=Image.open(p).convert('RGB');im.thumbnail((512,512),Image.Resampling.LANCZOS);im.save(out/p.name,quality=84,optimize=True)
shutil.copy2(source/'sources.json',out/'sources.json')
