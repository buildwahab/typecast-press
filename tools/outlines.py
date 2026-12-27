"""Optional, reproducible extraction of normalized Latin outlines for the type case.
Reads the OFL-licensed WOFF files installed by npm. Requires fontTools.
The resulting JSON is included so Node builds do not require Python.
"""
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from fontTools.pens.boundsPen import BoundsPen
from pathlib import Path
import json, math
ROOT=Path(__file__).resolve().parent.parent
FACES=[('anton',400),('bodoni-moda',900),('bevan',400)]
CHARACTERS="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&!?.,'-+:/"
class Outline(BasePen):
    def __init__(self, glyphset, cap, mid):
        super().__init__(glyphset)
        self.cap=cap
        self.mid=mid
        self.data=[]
    def encode(self,cmd,*points):
        self.data.append(cmd)
        for x,y in points:
            self.data.extend([round((x-self.mid)*1000/self.cap),round(y*1000/self.cap-500)])
    def _moveTo(self,p):self.encode(0,p)
    def _lineTo(self,p):self.encode(1,p)
    def _qCurveToOne(self,p,q):self.encode(2,p,q)
    def _curveToOne(self,p,q,r):self.encode(3,p,q,r)
    def _closePath(self):self.data.append(4)
def extract(face,weight):
    folder=ROOT/'node_modules'/'@fontsource'/face/'files'
    font=TTFont(folder/f'{face}-latin-{weight}-normal.woff')
    glyphs=font.getGlyphSet()
    data={}
    cap=font['OS/2'].sCapHeight
    for char in CHARACTERS:
        glyph=glyphs[font.getBestCmap()[ord(char)]]
        pen=BoundsPen(glyphs)
        glyph.draw(pen)
        left,low,right,high=pen.bounds
        outlines=Outline(glyphs,cap,(left+right)/2)
        glyph.draw(outlines)
        data[char]={"w":round((right-left)/cap,4),"t":round(high/cap-.5,4),"b":round(low/cap-.5,4),"p":outlines.data}
    data['♥']={"w":1.06,"t":.49,"b":-.51,"p":[0,0,306,3,135,624,530,489,530,206,3,530,-90,173,-298,0,-510,3,-173,-298,-530,-90,-530,206,3,-530,489,-135,624,0,306,4]}
    points=[]
    for i in range(10):
        r=520 if i%2==0 else 218
        points.extend([0 if not i else 1,round(r*math.sin(math.pi*i/5)),round(r*math.cos(math.pi*i/5))])
    data['★']={"w":.99,"t":.52,"b":-.425,"p":points+[4]}
    return data
if __name__=='__main__':
    out=ROOT/'src'/'outlines.json'
    out.write_text(json.dumps([extract(*x) for x in FACES],separators=(',',':'),ensure_ascii=False))
    print(out.name,out.stat().st_size,'bytes')

