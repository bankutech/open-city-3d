"""Original fictional civic building, public-facing architectural exterior only."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from realism_kit import Scene
s=Scene('police-station--360--480','Central Police Station | Civic front',1414)
mat=s.material;box=s.box;beam=s.beam
stone=mat('Limestone facade',(.55,.50,.43),tex='brushed_concrete')
brick=mat('Dark civic masonry',(.29,.16,.10),tex='brick_wall_001')
blue=mat('Municipal blue steel fascia',(.025,.09,.19),.42,.25)
dark=mat('Charcoal steel',(.05,.06,.07),.4,.4)
glass=mat('Daylight facade glazing',(.12,.24,.30),.23,.3)
clear=mat('Public lobby glazing',(.24,.34,.36),.15,.12,a=.30)
white=mat('Civic lettering',(.92,.89,.82),.4,.05,.16)
wood=mat('Interior timber',(.39,.22,.10),tex='wood_floor')
green=mat('Garden planting',(.12,.28,.08),.7)
light=mat('Lobby illumination',(.9,.78,.54),.25,.1,1.2)
box('Raised masonry foundation',stone,0,0,.18,56,34,.36)
# Two human-scale civic blocks anchor a glazed double-height public hall.
for x in (-18,18):
    box('Civic office wing',brick,x,2,5.72,18.6,28,10.72)
    box('Office stone roof cap',stone,x,2,11.18,19,28.5,.48)
    for f in range(3):
        z=2.50+f*3.05
        for j in range(4):
            xx=x-6.75+j*4.50
            for side in (-1,1):
                y=2+side*14.06
                box('Deep civic window',glass,xx,y,z,3.45,.14,2.24)
                box('Stone window sill',stone,xx,y+side*.18,z-1.22,3.65,.42,.20)
                for dx in (-1.82,1.82):box('Stone surrounding jamb',stone,xx+dx,y+side*.12,z,.24,.31,2.50)
                box('Civic window central mullion',dark,xx+.44,y+side*.12,z,.06,.20,2.24)
        for side in (-1,1):
            for y in (-8,-2,4,10):
                box('Side office vision glass',glass,x+side*9.34,y,z,.14,4,2.2)
                box('Side stone reveal',stone,x+side*9.47,y-2.13,z,.32,.24,2.5)
for x in (-7.5,7.5):box('Main public reception stone pier',stone,x,-13.8,5.6,1.0,5.2,10.35)
box('Reception hall floor',stone,0,-6.5,.55,15.6,19,.18)
box('Reception hall roof',blue,0,-10.0,10.9,16.6,13.4,.66)
box('Central lobby clerestory beacon',glass,0,-5,11.60,12,3,.8)
for x in (-6,-3,0,3,6):
    box('Transparent public hall front',clear,x,-16.35,5.10,2.85,.035,8.9)
    box('Curtain wall steel stanchion',dark,x-1.46,-16.45,5.10,.14,.26,9.0)
for z in (1.1,4.2,7.4,9.7):box('Curtain wall horizontal frame',dark,0,-16.49,z,15.5,.25,.15)
box('Public entrance sign band',blue,0,-16.75,10.22,16.2,.27,.81)
for x in (-1.4,1.4):
    box('Public lobby door',clear,x,-16.67,2.32,2.75,.04,3.5)
    for dx in (-1.35,1.35):box('Public entry frame',dark,x+dx,-16.79,2.32,.11,.18,3.6)
box('Public reception canopy',stone,0,-16.35,4.42,11.0,1.25,.32)
for x in (-4,0,4):box('Lobby downlight',light,x,-16.66,4.23,.26,.38,.03)
box('Visible public reception counter',wood,0,-10,1.21,5.6,1,1.20)
for x in (-5.8,5.8):
    box('Public bench',wood,x,-13.1,.90,2.65,.76,.30)
    box('Bench frame',dark,x,-13.1,.67,2.65,.64,.15)
for x in (-13,13):
    box('Civic planted stone bench',stone,x,-15.6,.65,6.2,1.5,.60)
    for j in range(9):s.sphere('Civic planter foliage',green,(x-2.4+j*.60,-15.6,1.12),.34)
s.sign('CENTRAL POLICE STATION',(0,-16.91,10.22),.63,white)
s.sign('PUBLIC RECEPTION',(0,-16.68,5.0),.44,white)
s.export('014_central_police_station_realism_v2',[
'https://www.hok.com/projects/view/ottawa-police-service-building/',
'https://www.hok.com/projects/view/village-of-oswego-police-headquarters-and-training-facility/',
'https://perkinswill.com/project/newark-civic-center/',
'https://rexgu9911.github.io/shanghai-city-guide/'], 'Original fictional civic entrance, limestone and brick, visible reception', (45,-65,33),(12,-43,1.8))
