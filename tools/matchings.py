"""Check all 2,027,025 perfect matchings per orientation on a CUDA device."""
import json
import math
from pathlib import Path
import subprocess
import numpy as np
from accelerator import GPU

rng=np.random.default_rng(2301)
fruits=[]
while len(fruits)<40:
    t=int(len(fruits)>=16)
    r=.046 if not t else .033
    x,y=rng.uniform(-.94,.94,size=2)
    if .18<math.hypot(x,y)<.94 and all(math.hypot(x-p["x"],y-p["y"])>r+p["r"] for p in fruits):
        fruits.append(dict(x=x,y=y,r=r,t=t))
data={"berries":fruits,"people":8,"tolerance":1}
node="""const T=require('./web/core.js'),m=T.solve(JSON.parse(require('node:fs').readFileSync(0,'utf8')))
process.stdout.write(JSON.stringify(m.series))"""
runs=json.loads(subprocess.check_output(["node","-e",node],
                cwd=Path(__file__).resolve().parents[1],input=json.dumps(data).encode()))
pitch=math.pi/8
def counts(angle):
    row=[0]*32
    for f in fruits:
        a=(math.atan2(f["x"],-f["y"])-math.radians(angle))%math.tau
        wedge=int(a/pitch)
        delta=min(a-wedge*pitch,(wedge+1)*pitch-a)-math.radians(1)
        if delta>0 and math.sin(delta)*math.hypot(f["x"],f["y"])>f["r"]:
            row[2*wedge+f["t"]]+=1
    return row

matrix=np.array([counts(run["angle"]) for run in runs],dtype=np.int32)
gpu=GPU()
try:
    print(gpu.device)
    moved=40-gpu.evaluate(matrix)
finally:
    gpu.close()
n=len(runs)
print(n,"windows",2027025*n,"matching evaluations, minimum moves",int(moved.min()))
assert np.array_equal(moved,[s["moved"] for s in runs])
print("All window optima match")
