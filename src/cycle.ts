import {clamp,lerp,PI,TAU,ramp,smooth} from './lib'
import {FROM,MEET,HOME,END} from './kinematics'
import type {Recipe} from './type'
export type Stage='set'|'ink'|'pull'|'register'|'spot'|'strike'|'deliver'|'done'
export const LABELS:Record<Stage,string>={set:'Set type',ink:'Ink the form',pull:'Pull the press',register:'Register',spot:'Roll spot ink',strike:'Second pull',deliver:'Lift proof',done:'Proof ready'}
export const ROLL_TIME=2.22
export const TOUCH=1.19
export const HOLD=.365
export const TURN=TOUCH+HOLD+1.24
export const REGISTER=2.55
export const LIFT=1.74
export interface Segment{stage:Stage;start:number;end:number}
export function timeline(n:number,duo:boolean){
  const period=clamp(8.38/Math.max(1,n),.48,.925)
  const at=.22
  const segments:Segment[]=[]
  let run=0
  function add(stage:Stage,duration:number){
    const start=run;run+=duration
    segments.push({stage,start,end:run})
    return start
  }
  const start=add('set',at+(n+.67)*period+.281)
  const ink=add('ink',ROLL_TIME)
  const pull=add('pull',TURN)
  const register=duo?add('register',REGISTER):Infinity
  const spot=duo?add('spot',ROLL_TIME):Infinity
  const strike=duo?add('strike',TURN):Infinity
  const deliver=add('deliver',LIFT)
  const end=add('done',0)
  return {n,duo,period,at,start,ink,pull,register,spot,strike,deliver,end,segments}
}
export type Timeline=ReturnType<typeof timeline>
export function inking(dt:number){
  const out=ramp(dt,.142,1.16)
  const back=ramp(dt,1.286,2.13)
  return {z:lerp(HOME,END,out-back),front:lerp(HOME,END,out)}
}
export function cycle(line:Timeline,t:number){
  t=clamp(t,0,line.end)
  // HTML range values can lose the last few decimal places. Snap near a
  // boundary so an end-of-rail scrub and automatic playback agree.
  const boundary=line.segments.find(a=>Math.abs(a.start-t)<1e-6)
  if(boundary)t=boundary.start
  const active=line.segments.find(a=>t<a.end)??line.segments.at(-1)!
  const change=line.duo?ramp(t,line.register+1.096,line.register+2.135):0
  const second=change>.5
  const roll=inking(t-(second?line.spot:line.ink))
  const dt=t-(second?line.strike:line.pull)
  const hit=ramp(dt,0,TOUCH),retract=ramp(dt,TOUCH+HOLD,TURN)
  let crank=lerp(FROM,MEET,hit)
  if(retract)crank=lerp(MEET,FROM-TAU,retract)
  const force=ramp(dt,TOUCH-.234,TOUCH+.08)*(1-ramp(dt,TOUCH+HOLD-.064,TOUCH+HOLD+.242))
  const first=t>=line.pull+TOUCH
  const passes=t>=line.strike+TOUCH?2:first?1:0
  const lift=clamp((t-line.deliver)/LIFT)
  const count=clamp(Math.floor((t-line.at)/line.period+.139),0,line.n)
  return {t,active,stage:active.stage,progress:line.end?t/line.end:0,count,passes,crank,force,roll,change,second,lift}
}
export type Pose=ReturnType<typeof cycle>
