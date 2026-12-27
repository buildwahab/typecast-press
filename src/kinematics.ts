import {PI,sin,cos,sqrt,clamp} from './lib'
// Coordinates in workshop units. X runs across the chase, Z points to the operator.
// The paper hinge passes through exactly the type-height plane.
export const HINGE=-3.19, SHAFT=4.76, FACE=1.68
export const PAPER_W=5.40, PAPER_H=3.60
export const HOME=-2.629, END=2.22, ROLLER_R=.305
export const ARM=1.03, GAP=SHAFT-HINGE, OPEN=53*PI/180
const lo=-OPEN/2, hi=lo-(PI-OPEN)
function reach(a:number){return Math.hypot(GAP-ARM*cos(a),ARM*sin(a))}
export const ROD=(reach(hi)+reach(lo))*.5
export const THROW=(reach(hi)-reach(lo))*.5
export const FROM=Math.atan2(-ARM*sin(lo),GAP-ARM*cos(lo))
export const MEET=Math.atan2(ARM*sin(hi),ARM*cos(hi)-GAP)
// Intersect the link circle centred on the crank pin with the rocker circle.
// The lower intersection gives the uninterrupted assembly branch.
export function linkage(a:number){
  const cx=GAP+THROW*cos(a),cy=THROW*sin(a),d=sqrt(cx*cx+cy*cy)
  const b=Math.atan2(cy,cx)-Math.acos(clamp((d*d+ARM*ARM-ROD*ROD)/(2*ARM*d),-1,1))
  const qx=ARM*cos(b),qy=ARM*sin(b)
  return {rocker:b,crank:a,platen:b-lo-OPEN,bar:Math.atan2(cy-qy,cx-qx),
    pinX:cx+HINGE,pinY:cy+FACE,barX:qx+HINGE,barY:qy+FACE}
}
