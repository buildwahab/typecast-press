import * as T from 'three'
import {seed,clamp,color,v,PI,cos,sin,canvas} from './lib'

// Four channels shared between the castings. R is scale and spotting,
// G is cutting marks, B is timber grain and A is fine pitting.
function makeGrain(){
  const rand=seed(117)
  const w=768,n=w*w,buf=new Uint8Array(n*4)
  const field=(sz:number,sz2=sz)=>{
    const m=Float32Array.from({length:sz*sz2},()=>rand()-.5)
    return (u:number,v:number)=>{
      u=(u+8)*sz;v=(v+8)*sz2
      let x=Math.floor(u),y=Math.floor(v)
      let a=u-x,b=v-y
      a=a*a*(3-2*a);b=b*b*(3-2*b)
      x%=sz;y%=sz2
      const i=y*sz,j=((y+1)%sz2)*sz,k=(x+1)%sz
      return (m[i+x]*(1-a)+m[i+k]*a)*(1-b)+(m[j+x]*(1-a)+m[j+k]*a)*b
    }
  }
  const low=field(9),med=field(34),high=field(112),rough=field(270)
  const swirl=field(6,4),streak=field(6,160),fiber=field(25,550)
  const band=new Float32Array(w)
  for(let j=0;j<w;j++)band[j]=rand()-.5
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/w,i=(y*w+x)*4
    const r=rand()-.5,m=low(u,v)+med(u,v)*.57+high(u,v)*.47+rough(u,v)*.43+r*.40
    const t=v+swirl(u,v)*.031+low(u,v)*.007+med(u,v)*.0016
    buf[i]=clamp(.5+m*.61)*255
    buf[i+1]=clamp(.5+r*.47+band[y]*.23+rough(u,v)*.17)*255
    buf[i+2]=clamp(.53+streak(u,t)*.36+fiber(u,t)*.40+Math.sin(t*188.5+sin(u*12.57))*.08+low(u,v)*.23+r*.13)*255
    buf[i+3]=rand()*255
  }
  for(let k=0;k<2600;k++){
    const x=rand()*w,y=rand()*w,l=2+rand()**4*178,a=rand()*PI*2,s=rand()<.6?14:245
    const dx=cos(a),dy=sin(a)
    for(let j=0;j<l;j++){
      const i=(((Math.floor(y+j*dy)+w)%w)*w+(Math.floor(x+j*dx)+w)%w)*4
      buf[i+1]=buf[i+1]*.26+s*.74
    }
  }
  const t=new T.DataTexture(buf,w,w)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
  return t
}

const worldVert=`
attribute vec4 alloy;
attribute vec3 grain;
varying vec4 finish;
varying vec3 coords,worldPos,N;
varying vec4 lpos;
uniform mat4 lightMatrix;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  worldPos=p.xyz; finish=alloy;coords=grain;
  N=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
  lpos=lightMatrix*p;
  gl_Position=projectionMatrix*viewMatrix*p;
}`
const decalVert=`
varying vec2 tex;
varying vec3 worldPos,N;
varying vec4 lpos;
uniform mat4 lightMatrix;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  worldPos=p.xyz;tex=uv;
  N=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
  lpos=lightMatrix*p;
  gl_Position=projectionMatrix*viewMatrix*p;
}`
const baseFrag=`
varying vec3 worldPos,N;
varying vec4 lpos;
uniform vec3 lamp;
uniform sampler2D grainTex;
uniform sampler2D occlusion;
uniform float mapSize;
uniform vec3 ink,primaryInk,secondaryInk;
uniform float inkFront,blue,quiet,passID;
uniform vec3 lampColor;
float sat(float x){return clamp(x,0.,1.);}
const vec2 R=vec2(.618034,.32472);
float illumination(vec3 norm){
  vec3 p=lpos.xyz*.5+.5;
  if(max(abs(p.x-.5),abs(p.y-.5))>.494)return 1.;
  float bias=.00032+.00085*(1.-sat(dot(lamp,norm)));
  if(quiet>.5)return smoothstep(-.00042,.00035,texture2D(occlusion,p.xy).r-p.z+bias);
  float lit=0.;
  vec2 d=vec2(.0,1.);
  for(int i=0;i<9;i++){
    vec2 samplePoint=p.xy+d*(.57+float(i)*.22)/mapSize;
    float z=texture2D(occlusion,samplePoint).r;
    lit+=smoothstep(-.00021,.00016,z-p.z+bias);
    d=mat2(-.73737,.67549,-.67549,-.73737)*d;
  }
  return lit/9.;
}
float lobe(vec3 a, vec3 b, float width){
  return exp2((dot(a,b)-1.)/width);
}
vec3 gallery(vec3 r,float rough){
  float y=r.y;
  vec3 wall=mix(vec3(.095,.065,.055),vec3(.33,.35,.42),smoothstep(-.34,.76,y));
  wall+=vec3(.23,.125,.053)*smoothstep(.027,.33,-y);
  float a=abs(y-.045);
  wall*=.68+.32*smoothstep(.0,.13+rough*.22,a);
  float s=rough*rough;
  vec2 window=r.yz/max(.01,-r.x);
  vec2 edge=abs(window-vec2(.65,.13))-vec2(.85,.51);
  float panels=1.-smoothstep(-.02-rough*.39,.015+rough*.7,max(edge.x,edge.y));
  float slats=smoothstep(.008,.025+rough*.2,abs(fract(window.y*3.+.12)-.5));
  wall+=vec3(.83,.89,1.)*panels*slats*.93;
  wall+=vec3(1.,.89,.63)*lobe(r,lamp,.005+.048*s)*2.8;
  wall+=vec3(1.,.8,.52)*lobe(r,normalize(vec3(.9,.06,.45)),.009+.031*s)*1.42;
  wall+=vec3(.9,.73,.54)*lobe(r,normalize(vec3(.18,.77,.62)),.04+.17*s)*.53;
  float streak=exp2(-pow(abs(r.y-.14)/(.033+.11*rough),2.));
  wall+=vec3(.62,.46,.32)*streak*smoothstep(-.45,.04,r.z);
  wall+=vec3(1.,.901,.712)*lobe(r,normalize(vec3(-.088,.99,.031)),.026+.057*s)*.603;
  return wall;
}
vec3 shapeLight(vec3 col,vec3 n,float metal,float rough,float polish,float amb){
  vec3 V=normalize(cameraPosition-worldPos);
  float nv=sat(dot(n,V)),nl=sat(dot(n,lamp));
  float shadow=illumination(n);
  vec3 r=reflect(-V,n);
  float up=sat(n.y*.5+.5);
  vec3 fill=mix(vec3(.32,.206,.16),vec3(.54,.57,.62),up);
  fill+=vec3(.16,.18,.195)*max(0.,dot(n,vec3(-.76,.41,.5)));
  fill+=vec3(.13,.082,.036)*max(0.,n.z);
  float direct=nl*shadow;
  float diagonal=worldPos.x-.42*worldPos.z-.56*worldPos.y;
  float sunlight=.66+.34*smoothstep(-.77,.13,cos((diagonal-1.)*.598));
  float falloff=1.-smoothstep(4.1,11.4,length(worldPos.xz*vec2(.973,.79)));
  vec3 matte=col*(fill*.926+lampColor*.736*direct*sunlight);
  matte*=.627+.373*falloff;
  float fres=pow(max(0.,1.-nv),3.7);
  vec3 env=gallery(r,rough);
  vec3 specular=env*mix(vec3(.95,.98,1.),col*.96,metal*.91);
  specular*=.85+.15*shadow;
  vec3 painted=matte+specular*(.064+.55*fres)*polish;
  vec3 polished=matte*(.426+.119*rough)+specular*(.948-.319*rough+.28*fres);
  vec3 result=mix(painted,polished,metal)*amb;
  result+=vec3(.149,.129,.087)*pow(1.-nv,2.5)*sat((n.x+n.y)*.729)*polish;
  result+=lampColor*polish*shadow*(.135+.19*metal)*lobe(r,lamp,.002+.075*rough*rough);
  return result;
}
vec3 cyanotype(vec3 c,vec3 n){
  float tone=dot(c,vec3(.21,.62,.17));
  float fres=pow(1.-abs(dot(n,normalize(cameraPosition-worldPos))),2.);
  vec3 b=vec3(.026,.088,.116)+vec3(.11,.25,.29)*tone+vec3(.095,.21,.25)*fres;
  return mix(c,b,blue);
}
`
const worldFrag=baseFrag+`
varying vec4 finish;
varying vec3 coords;
void main(){
  float k=floor(finish.a+.5);
  vec3 base=finish.rgb;
  if(k==10. && blue>.995){
    vec2 st=worldPos.xz;
    vec2 p=abs(fract(st-.5)-.5)/max(fwidth(st),vec2(.0001));
    vec2 p2=abs(fract(st*4.-.5)-.5)/max(fwidth(st*4.),vec2(.0001));
    float grid=1.-min(1.,min(p.x,p.y));
    float fine=1.-min(1.,min(p2.x,p2.y));
    gl_FragColor=vec4(vec3(.032,.102,.127)+vec3(.093,.184,.191)*(grid*.42+fine*.182),1.);
    return;
  }
  vec3 normal=normalize(N);
  vec2 st=coords.xy;
  float bevel=sat(coords.z*2.);
  vec4 pat=texture2D(grainTex,st*.51);
  vec4 fine=texture2D(grainTex,st*1.84+vec2(.23,.76));
  float m=pat.r-.5,f=fine.a-.5,cut=(pat.g-.5),g=fine.r-.5;
  float metal=0.,rough=.68,polish=.55,bump=.015,amb=1.;
  if(k==1.){
    float chips=smoothstep(.8,1.0,pat.r*.6+fine.r*.4+bevel*.39+cut*.24);
    metal=chips*.82;
    base=mix(base,vec3(.54,.369,.17),chips*.76);
    base*=1.+m*.28+g*.19+cut*.15;
    polish=1.69;rough=.371+m*.297;bump=.057;
  }else if(k==2. || k==3. || k==8. || k==9.){
    float copper=k==2.||k==9.?1.:0.;
    float oxide=smoothstep(.17,.51,-m*.76-g*.6+cut*.4)*copper*(1.-bevel);
    base=mix(base,vec3(.12,.215,.17),oxide*.54);
    base*=1.+m*.29+g*.27+cut*.32+f*.12+bevel*.10;
    metal=1.;polish=1.;rough=clamp(.33-m*.32+cut*.24-bevel*.11,.09,.65);
    bump=.039;
    if(k>7.){
      float hit=1.-smoothstep(inkFront-.06,inkFront+.06,worldPos.z);
      hit*=step(1.641,worldPos.y)*step(worldPos.y,1.688);
      float residual=smoothstep(.03,.31,passID)*(1.-hit);
      base=mix(base,primaryInk*(1.+m*.39+cut*.31),residual*.834);
      base=mix(base,ink*(1.+g*.26+cut*.09),hit);
      metal=1.-hit*.97-residual*.526;rough+=.08*hit+.04*residual;
      polish=mix(1.0,.96,hit);
    }
  }else if(k==4.||k==10.){
    float w=texture2D(grainTex,st*vec2(.13,.146)).b;
    float w2=texture2D(grainTex,st*vec2(.21,.295)).b;
    base*=1.+(w-.5)*.93+(w2-.5)*.51+cut*.23+m*.12;
    if(k==10.){
      vec2 u=st*vec2(.042,.18);
      float t=fract(u.y+.293);
      base*=.94+.088*sin(floor(u.y+.293)*11.);
      base*=.32+.68*smoothstep(.0,.007,min(t,1.-t));
      float a=length(max(abs(worldPos.xz-vec2(-.15,-.81))-vec2(5.01,3.85),vec2(0.)));
      amb=.42+.58*smoothstep(0.,1.27,a);
      amb*=.56+.44*smoothstep(.12,.66,cos(worldPos.z*.84-worldPos.x*.383));
      polish=.49;rough=.78;
    }else {polish=.88;rough=.44;}
    bump=.029;
  }else if(k==5.){polish=.38;rough=.88;base*=1.+g*.11+f*.13;bump=.018;}
  else if(k==6.){polish=.35;rough=.92;base*=1.+m*.14+g*.1+f*.18;bump=.048;}
  else if(k==7. || k==11.){
    base=(k==7.?primaryInk:secondaryInk)*(.861+m*.121+g*.147+cut*.12);polish=1.918;rough=.229;bump=.032;
    base+=vec3(.097,.085,.076)*pow(sat(dot(normal,normalize(vec3(0.,.92,.395)))),42.);
  }
  vec3 perturb=vec3(pat.g,fine.r,pat.a)-.5;
  normal=normalize(normal+perturb*bump);
  vec3 lit=shapeLight(base,normal,metal,rough,polish,amb);
  if(k==7. || k==11.){
    float gloss=exp2(-abs(normal.y-.984)*418.)*.223+exp2(-abs(normal.y-.947)*114.)*.053;
    lit+=gloss*vec3(1.,.958,.897)*(.87+cut*.318);
  }
  gl_FragColor=vec4(cyanotype(lit,normal),1.);
}`
const decalFrag=baseFrag+`
varying vec2 tex;
uniform sampler2D image;
uniform float style;
void main(){
  vec4 px=texture2D(image,tex);
  if(px.a < .18)discard;
  vec3 n=normalize(N);
  vec4 pat=texture2D(grainTex,tex*vec2(2.3,1.51));
  float foil=step(.5,style);
  vec3 col=px.rgb;
  if(style>1.5){
    float hit=1.-smoothstep(inkFront-.06,inkFront+.06,worldPos.z);
    hit*=step(1.641,worldPos.y);
    col=mix(col,ink,hit);
    foil=1.-hit;
  }
  col*=1.+(pat.r-.5)*(.014+.27*foil)+(pat.a-.5)*(.06+.13*foil);
  vec3 lit=shapeLight(col,n,foil,.45,.27+.62*foil,1.);
  if(style==0.){
    vec3 factor=vec3(.925,.892,.848)+.105*illumination(n)*sat(dot(n,lamp));
    lit=col*mix(factor,vec3(.948,.934,.914),.63);
  }
  gl_FragColor=vec4(cyanotype(lit,n),px.a);
}`
const finalVert=`varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`
const finalFrag=`
varying vec2 st;
uniform sampler2D beauty;
uniform sampler2D zbuf;
uniform vec2 res;
uniform vec2 clipZ;
uniform float focus,aperture,blue,noise,vig,focal,quiet;
float depth(vec2 p){float z=texture2D(zbuf,p).r;return (clipZ.x*clipZ.y)/(clipZ.y-z*(clipZ.y-clipZ.x));}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 viewPos(vec2 p){float d=depth(p);return vec3((p-.5)*res/focal,-1.)*d;}
void main(){
  vec2 p=st;
  float rng=hash(floor(p*res));
  vec3 pos=viewPos(p);
  float z=-pos.z;
  vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
  float radius=clamp(.42*focal/z,2.5,54.);
  float bokeh=clamp((abs(focus-z)/z-.081)*aperture,0.,9.);
  float angle=rng*6.283;
  vec2 dir=vec2(cos(angle),sin(angle));
  float ao=0.;
  vec3 col=texture2D(beauty,p).rgb;
  if(quiet<.5&&bokeh<1.5&&blue<.5){
    vec2 h=vec2(1./res.x,0.),v=vec2(0.,1./res.y);
    vec3 a=texture2D(beauty,p+h).rgb,b=texture2D(beauty,p-h).rgb;
    vec3 c=texture2D(beauty,p+v).rgb,d=texture2D(beauty,p-v).rgb;
    vec3 grad=abs(a-b)+abs(c-d);
    float diag=dot(grad,vec3(.239,.645,.116));
    col=mix(col,(a+b+c+d)*.25,smoothstep(.14,.67,diag)*.331);
  }
  vec3 blur=col;
  float total=1.;
  for(int i=0;i<14;i++){
    if(quiet>.5&&i>=3)break;
    float t=(float(i)+.63)/14.;
    vec2 spread=dir*(1.21+t*t*radius)/res;
    vec3 v=viewPos(p+spread)-pos;
    float d=length(v);
    ao+=max(0.,dot(n,v)/(d+.0001)-.13)*(.99-smoothstep(.03,.85,d));
    if(bokeh>.35&&quiet<.5){
      vec2 q=p+dir*sqrt(t)*bokeh/res;
      float c=depth(q);
      float weight=step(z-.95,c);
      blur+=texture2D(beauty,q).rgb*weight;
      total+=weight;
    }
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  col=mix(col,blur/total,smoothstep(.32,1.6,bokeh));
  col*=mix(1.-min(.61,max(0.,ao)*mix(.181,.413,quiet)),1.,blue);
  float vign=smoothstep(.08,.68,length((p-.5)*vec2(.94,1.05)));
  vec3 grade=col*vec3(1.063,1.026,.98);
  grade=grade*1.113-.051+vec3(.008,.015,.019);
  grade*=1.-vig*vign*vign;
  grade+=vec3(.082,.048,.012)*smoothstep(.45,.91,grade.r)*(.86-grade.b);
  grade+=vec3(.041,.022,.009)*(1.-smoothstep(.05,.77,length(p-vec2(.67,.98))));
  col=mix(grade,col,blue);
  col+=noise*(rng-.5);
  gl_FragColor=vec4(col,1.);
}
`
function target(w:number,h:number){
  const rt=new T.WebGLRenderTarget(w,h,{depthBuffer:true})
  rt.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType)
  return rt
}
export class Workshop {
  scene=new T.Scene()
  renderer:T.WebGLRenderer
  camera=new T.PerspectiveCamera(36,1,.36,84)
  sun=new T.OrthographicCamera(-9.6,9.6,8.8,-8.8,1,46)
  map=target(1536,1536)
  frame=target(2,2)
  depth=new T.MeshBasicMaterial({colorWrite:false})
  display=new T.Scene()
  passCamera=new T.Camera()
  uniforms={
    lamp:{value:v(6,11,-5).normalize()},lampColor:{value:v(1.03,.95,.83)},lightMatrix:{value:new T.Matrix4()},
    grainTex:{value:makeGrain()},occlusion:{value:this.map.depthTexture},mapSize:{value:this.map.width},
    primaryInk:{value:color(0x191919)},secondaryInk:{value:color(0xbc2014)},
    ink:{value:color(0xac2c15)},inkFront:{value:-6},passID:{value:0},blue:{value:0},quiet:{value:0}
  }
  post={
    beauty:{value:this.frame.texture},zbuf:{value:this.frame.depthTexture},
    res:{value:new T.Vector2(1,1)},clipZ:{value:new T.Vector2(this.camera.near,this.camera.far)},
    focal:{value:1},focus:{value:17},aperture:{value:13},blue:this.uniforms.blue,
    quiet:this.uniforms.quiet,noise:{value:.022},vig:{value:.604}
  }
  metal=new T.ShaderMaterial({uniforms:this.uniforms,vertexShader:worldVert,fragmentShader:worldFrag})
  constructor(el:HTMLElement){
    this.renderer=new T.WebGLRenderer({alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true})
    this.renderer.setClearColor(0x221b16)
    el.appendChild(this.renderer.domElement)
    this.sun.position.copy(this.uniforms.lamp.value).multiplyScalar(24)
    this.sun.lookAt(0,0,0);this.sun.updateMatrixWorld()
    this.uniforms.lightMatrix.value.multiplyMatrices(this.sun.projectionMatrix,this.sun.matrixWorldInverse)
    const fs=new T.ShaderMaterial({uniforms:this.post,vertexShader:finalVert,fragmentShader:finalFrag,depthTest:false,depthWrite:false})
    const quad=new T.Mesh(new T.PlaneGeometry(2,2),fs)
    quad.frustumCulled=false;this.display.add(quad)
    this.camera.layers.enable(1)
  }
  decal(parent:T.Object3D,pic:HTMLCanvasElement,x:number,y:number,z:number,w:number,h:number,tilt=-PI/2,finish=0){
    const image=new T.CanvasTexture(pic)
    image.anisotropy=4
    const mat=new T.ShaderMaterial({uniforms:{...this.uniforms,image:{value:image},style:{value:finish}},vertexShader:decalVert,fragmentShader:decalFrag,transparent:true,depthWrite:false})
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat)
    mesh.position.set(x,y,z);mesh.rotation.x=tilt;mesh.layers.set(1)
    parent.add(mesh)
    return mesh
  }
  size(w:number,h:number,s=1){
    let width=Math.max(1,Math.round(w*s)),height=Math.max(1,Math.round(h*s))
    this.renderer.setSize(width,height,false)
    this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
    this.frame.setSize(width,height)
    this.post.res.value.set(width,height)
    this.post.focal.value=height/(2*Math.tan(this.camera.fov*PI/360))
  }
  render(shadows=true){
    const r=this.renderer
    if(shadows){
      this.scene.overrideMaterial=this.depth
      r.setRenderTarget(this.map);r.render(this.scene,this.sun)
      this.scene.overrideMaterial=null
    }
    r.setRenderTarget(this.frame);r.render(this.scene,this.camera)
    r.setRenderTarget(null);r.render(this.display,this.passCamera)
  }
}
