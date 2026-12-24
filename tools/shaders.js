// 開發用：以 WebGL 逐像素算出食材、炭火、爐子、木桌的材質與光線
// 遊戲不載入這支；由 tools/bake.py 執行後把結果存成 img/ 裡的圖片
(function (root) {
  const BBQ = root.BBQ;

  const LIB = `
precision highp float;
varying vec2 v;
uniform float d, e, sauce, side, seed, edge;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s/.9375; }
vec3 vor(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.,id=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)); float q=length(g+hash2(i+g)-f); if(q<a){ b=a; a=q; id=hash(i+g+.5); } else if(q<b) b=q; } return vec3(a,b,id); }
float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float cap(vec2 p,vec2 a,vec2 b,float r){ vec2 q=p-a,k=b-a; return length(q-k*clamp(dot(q,k)/dot(k,k),0.,1.))-r; }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float pil(float s,float w,float r){ float x=clamp(-s/w,0.,1.); return r*sqrt(max(x*(2.-x),0.)); }
vec2 rot(vec2 p,float a){ float c=cos(a),s=sin(a); return vec2(c*p.x-s*p.y,s*p.x+c*p.y); }
`;
  // 熟度帶來的顏色變化：生 → 變白 → 金黃 → 深褐 → 焦黑
  const COOK = `
vec3 ramp(vec3 raw,vec3 pale,vec3 gold,vec3 dark,float x){ vec3 c=mix(raw,pale,smoothstep(.08,.5,x)); c=mix(c,gold,smoothstep(.48,.95,x)); c=mix(c,dark,smoothstep(1.12,1.55,x)); return mix(c,vec3(.075,.06,.055),smoothstep(1.42,1.85,x)); }
float loc(vec2 p,float s,float k){ return k+(fbm(p*.12+seed*9.)-.5)*.5*min(k*1.4,1.)+(1.-smoothstep(0.,7.,-s))*.14*min(k,1.); }
float sear(vec2 p){ float q=abs(fract(p.y/12.6+.25)-.5)*12.6; float w=1.7+fbm(p*.22+seed)*1.5; return smoothstep(w+1.2,w-.7,q)*smoothstep(.22,.62,fbm(p*vec2(.06,.16)+seed*3.))*smoothstep(.42,1.02,d); }
float burn(vec2 p){ return smoothstep(.0,.16,fbm(p*.17+seed*5.)-mix(1.02,.3,smoothstep(1.,1.75,d))); }
`;
  const MAIN = `
vec2 M(vec2 p){ return side>.5?vec2(p.x,-p.y):p; }   // 背面＝上下鏡射，光線方向不變
void main(){
  float s=D(M(v)), a=smoothstep(.55,-.55,s);
  if(edge>.5&&edge<1.5) a*=max((1.-smoothstep(1.2,7.,-s))*.9,smoothstep(9.,1.5,-s)*step(0.,v.y)*.85);
  if(a<=0.){ gl_FragColor=vec4(0.); return; }
  float E=.42, h=H(M(v)); vec3 n=normalize(vec3((h-H(M(v+vec2(E,0.))))/E,(h-H(M(v+vec2(0.,E))))/E,1.));
  float g=.3; vec3 c=C(M(v),s,g);
  if(sauce>0.){
    float k=sauce*smoothstep(.12,.42,fbm(v*.1+3.)+.12);
    c=mix(c,c*vec3(.62,.34,.2)+vec3(.13,.035,.0),k*.82); g=mix(g,.92,k);
    vec2 cell=floor(v/8.+seed), q=(fract(v/8.+seed)-.5)*8.; q=rot(q-(hash2(cell)-.5)*4.,hash(cell)*6.3);
    float ses=step(.62,hash(cell+9.))*smoothstep(.35,-.35,length(q*vec2(1.,1.9))-1.55)*k; c=mix(c,vec3(.93,.83,.62),ses); g=mix(g,.35,ses);
  }
  if(edge>1.5){ float k=smoothstep(.12,.42,fbm(v*.1+3.)+.12); vec2 cell=floor(v/8.+seed), q=(fract(v/8.+seed)-.5)*8.; q=rot(q-(hash2(cell)-.5)*4.,hash(cell)*6.3); float ses=step(.62,hash(cell+9.))*smoothstep(.35,-.35,length(q*vec2(1.,1.9))-1.55)*k; c=mix(vec3(.42,.13,.035),vec3(.93,.83,.62),ses); g=mix(.92,.35,ses); a*=max(k*.66,ses); }
  c=pow(max(c,0.),vec3(2.2));
  vec3 L=normalize(vec3(-.5,-.68,.85)); float df=max(dot(n,L),0.), oc=mix(.5,1.,smoothstep(0.,6.,-s));
  vec3 col=c*(vec3(.36,.33,.34)*oc+vec3(1.3,1.14,.93)*df);
  col+=c*vec3(1.5,.55,.16)*pow(1.-n.z,1.4)*.55;
  vec3 hv=normalize(L+vec3(0.,0.,1.)); float sp=pow(max(dot(n,hv),0.),mix(9.,120.,g*g));
  vec3 L2=normalize(vec3(.6,-.35,.8)); float s2=pow(max(dot(n,normalize(L2+vec3(0.,0.,1.))),0.),mix(12.,160.,g*g));
  col+=vec3(1.,.93,.82)*(sp*.75+s2*.28)*g*g;
  col=col/(1.+col*.22); col=pow(col,vec3(1./2.2));
  gl_FragColor=vec4(col*a,a);
}`;

  const BREAD = `
float bread(vec2 p){ p+=(vec2(fbm(p*.07+seed),fbm(p*.07+seed+9.))-.5)*2.6; return smin(box(p-vec2(0.,6.),vec2(24.,21.),5.),box(p-vec2(0.,-13.5),vec2(28.,13.),11.),5.); }
float pores(vec2 p){ vec3 a=vor(p*.42+seed); vec3 b=vor(p*.95+4.); return smoothstep(.34,.08,a.x)*step(.45,a.z)+smoothstep(.3,.05,b.x)*.5*step(.4,b.z); }
vec3 breadC(vec2 p,float s,float k,inout float g){
  float x=loc(p,s,k)+(fbm(p*.45)-.5)*.22*min(k,1.); vec3 c=ramp(vec3(.96,.90,.77),vec3(.95,.84,.62),vec3(.83,.57,.27),vec3(.36,.20,.11),x);
  c*=1.-pores(p)*.2; c=mix(c,vec3(.42,.22,.1),sear(p)*.62); c=mix(c,vec3(.08,.06,.055),burn(p)*.9);
  float cr=1.-smoothstep(2.2,4.2,-s); c=mix(c,mix(vec3(.66,.40,.18),vec3(.3,.16,.08),smoothstep(1.,1.7,k)),cr); g=.12+.18*cr; return c; }
`;

  // 每種食材：D 外形（內負外正）、H 高低起伏、C 顏色與油亮度
  const FOOD = {
    pork: `
vec2 W(vec2 p){ p+=(vec2(fbm(p*.055+seed*7.),fbm(p*.055+seed*7.+20.))-.5)*11.; p.y+=sin(p.x*.085+seed*4.)*2.1; return p; }
float lean(vec2 q){ float b=q.y+(fbm(vec2(q.x*.03,q.y*.05)+seed*3.)-.5)*13.; float l=smoothstep(-10.5,-8.6,b)*smoothstep(-1.6,-3.6,b)+smoothstep(2.6,4.4,b)*smoothstep(12.2,10.2,b); return l*(1.-.75*smoothstep(.6,.68,fbm(vec2(q.x*.09,q.y*.3)+5.))); }
float D(vec2 p){ return box(W(p),vec2(34.,16.8),5.); }
float H(vec2 p){ vec2 q=W(p); float s=D(p), l=lean(q), m=min(d,1.); return pil(s,5.,3.6)+l*fbm(vec2(q.x*.12,q.y*.9))*1.1-l*.5+sin(q.x*.17+seed*5.+fbm(q*.06)*4.)*1.7*m+fbm(q*.42)*1.5*m; }
vec3 C(vec2 p,float s,inout float g){
  vec2 q=W(p); float l=lean(q), x=loc(p,s,d), f=fbm(vec2(q.x*.1,q.y*1.1));
  vec3 a=ramp(vec3(.80,.40,.39)+f*.12,vec3(.80,.64,.56),vec3(.60,.32,.17)+f*.1,vec3(.27,.13,.08),x);
  vec3 b=ramp(vec3(.96,.87,.82),vec3(.93,.84,.73),vec3(.86,.60,.31),vec3(.38,.20,.1),x);
  vec3 c=mix(b,a,l); float y=loc(p,s,e); vec3 u=mix(ramp(vec3(.93,.80,.76),vec3(.88,.76,.65),vec3(.66,.38,.18),vec3(.25,.12,.07),y),vec3(.62,.4,.24),0.);
  c=mix(c,u,(1.-smoothstep(1.,4.6,-s))*.8);
  c=mix(c,vec3(.27,.12,.065),sear(p)*.8); c=mix(c,vec3(.07,.055,.05),burn(p)*.93);
  g=mix(mix(.62,.46,l),mix(.78,.6,l),smoothstep(.4,.9,d))*(1.-.7*burn(p)); return c; }`,

    sausage: `
vec2 W(vec2 p){ p=rot(p,.12); p.y+=2.-p.x*p.x*.0066+3.4; return p; }
float R(vec2 q){ return 11.6+(fbm(vec2(q.x*.06,seed*9.))-.5)*2.4; }
float D(vec2 p){ vec2 q=W(p); float k=cap(q,vec2(-25.5,0.),vec2(25.5,0.),R(q)); float t=min(cap(q,vec2(-36.,0.),vec2(-42.,-2.5),1.9-(abs(q.x)-36.)*.12),cap(q,vec2(36.,0.),vec2(42.,-2.),1.9-(abs(q.x)-36.)*.12)); return smin(k,t,3.); }
float slit(vec2 q){ float s=0.; for(int i=0;i<4;i++){ vec2 o=rot(q-vec2(-18.+12.*float(i),-1.),-.95); s=max(s,smoothstep(1.,.0,length(o*vec2(.135,.62)))); } return s*smoothstep(.45,.85,d); }
float H(vec2 p){ vec2 q=W(p); float s=D(p), r=11.6, t=clamp(1.+s/r,0.,1.); float z=smoothstep(.8,1.3,d); return r*sqrt(max(1.-t*t,0.))-slit(q)*2.2+(fbm(q*vec2(.16,.5))-.5)*(.5+2.4*z)+fbm(q*.6)*.5*z; }
vec3 C(vec2 p,float s,inout float g){
  vec2 q=W(p); float x=loc(p,s,d); vec3 o=vor(q*.24+seed+fbm(q*.2)*.6); float f=smoothstep(.42,.2,o.x)*step(.35,o.z)+smoothstep(.62,.72,fbm(q*.38+8.))*.7;
  vec3 c=ramp(vec3(.78,.36,.33),vec3(.74,.36,.29),vec3(.63,.21,.11),vec3(.27,.1,.065),x);
  c=mix(c,ramp(vec3(.93,.72,.66),vec3(.88,.62,.5),vec3(.78,.38,.2),vec3(.34,.15,.09),x),clamp(f,0.,1.)*.62);
  c=mix(c,ramp(vec3(.8),vec3(.86,.62,.5),vec3(.80,.48,.29),vec3(.4,.2,.12),x)*(.75+.5*fbm(q*.7)),slit(q)*.85);
  float y=loc(p,s,e); c=mix(c,ramp(c,vec3(.72,.35,.27),vec3(.5,.16,.08),vec3(.17,.07,.05),y),smoothstep(-2.,9.,q.y)*.75);
  c=mix(c,vec3(.24,.08,.05),sear(p)*.62); c=mix(c,vec3(.065,.05,.045),burn(p)*.92);
  c=mix(c,vec3(.7,.46,.36),smoothstep(35.,37.,abs(q.x))*.7); g=.86*(1.-.65*burn(p))*(1.-slit(q)*.6); return c; }`,

    pepper: `
float stem(vec2 p){ return cap(p,vec2(0.,-22.),vec2(4.5,-33.5),2.7-(p.y+30.)*.09); }
float body(vec2 p){ p+=(vec2(fbm(p*.05+seed*7.),fbm(p*.05+seed*7.+9.))-.5)*5.; float w=27.5-smoothstep(-6.,28.,p.y)*4.5; float b=box(p-vec2(0.,1.),vec2(w,26.),15.); b+=smoothstep(8.,0.,abs(p.x))*smoothstep(-14.,-27.,p.y)*4.+(1.-abs(sin(p.x*.175+1.57)))*smoothstep(16.,28.,p.y)*3.4; return b; }
float D(vec2 p){ return min(body(p),stem(p)); }
float lob(vec2 p){ float u=p.x/(28.*sqrt(max(1.-p.y*p.y/1500.,.12)))+(fbm(p*.04+seed)-.5)*.12; return pow(abs(cos(u*4.2)),.55); }
float H(vec2 p){ float s=body(p); float w=smoothstep(.7,1.4,d); if(side<.5) return max(pil(s,15.,10.)+lob(p)*4.6*smoothstep(0.,9.,-s)+(fbm(p*.12+seed)-.5)*2.6+(fbm(p*.34+seed)-.5)*(.3+3.6*w),pil(stem(p),3.,3.)+4.);
  float in_=smoothstep(3.,9.,-s); return max(pil(s,3.,3.)+in_*(-5.+lob(p)*-2.4)+(fbm(p*.3)-.5)*(1.4+2.*w),pil(stem(p),3.,3.)); }
vec3 C(vec2 p,float s,inout float g){
  float b=body(p), x=loc(p,b,d), n=fbm(p*vec2(.12,.05)+seed*4.); vec3 c;
  if(side<.5){ c=ramp(vec3(.21,.42,.13)+n*vec3(.08,.12,.05),vec3(.30,.47,.15),vec3(.45,.47,.17),vec3(.23,.2,.09),x); g=.9; }
  else { float in_=smoothstep(3.,8.,-b); c=mix(vec3(.36,.52,.18),vec3(.68,.77,.46)+n*.08,in_); c=mix(c,vec3(.88,.9,.72),in_*smoothstep(.12,.0,lob(p))*.8); c=ramp(c,c*vec3(1.,.97,.8),c*vec3(.92,.76,.5),c*vec3(.45,.36,.28),x);
    vec2 q=p-vec2(0.,-13.); vec3 o=vor(p*.26+seed); float sd=smoothstep(.3,.2,o.x)*smoothstep(10.,6.,length(q*vec2(.9,1.3))); c=mix(c,vec3(.94,.88,.66)*mix(1.,.6,smoothstep(.8,1.5,d)),sd); g=.4; }
  float y=loc(p,b,e); c=mix(c,ramp(c,c,vec3(.42,.42,.15),vec3(.15,.13,.07),y),(1.-smoothstep(1.,5.,-b))*.75);
  float bl=smoothstep(.58,.7,fbm(p*.2+seed*2.))*smoothstep(.6,1.05,d); c=mix(c,vec3(.17,.14,.07),max(bl*.75,sear(p)*.72)); c=mix(c,vec3(.065,.055,.05),burn(p)*.93);
  if(stem(p)<b){ c=ramp(vec3(.42,.55,.25),vec3(.42,.5,.24),vec3(.44,.4,.2),vec3(.2,.16,.1),d); g=.35; }
  g*=1.-.6*max(bl,burn(p)); return c; }`,

    mushroom: `
float D(vec2 p){ float a=atan(p.y,p.x); return length(p*vec2(.96,1.03))-(27.4+(fbm(vec2(cos(a),sin(a))*1.8+seed*5.)-.5)*4.); }
float star(vec2 p){ float s=0.; for(int i=0;i<3;i++){ vec2 q=rot(p,float(i)*1.0472+.25+seed); s=max(s,smoothstep(1.,.55,length(q*vec2(.056,.36+abs(q.x)*.012)))); } return s; }
float H(vec2 p){ float s=D(p), r=length(p), a=atan(p.y,p.x); if(side<.5) return pil(s,24.,13.)-star(p)*2.6+(fbm(p*.34+seed)-.5)*2.4;
  float gl=sin(a*84.+fbm(p*.2)*2.5)*.42*smoothstep(8.,11.,r); return pil(s,4.,4.)+smoothstep(4.,8.,-s)*-2.4+gl+pil(r-7.6,3.,4.5)+(fbm(p*.5)-.5)*.8; }
vec3 C(vec2 p,float s,inout float g){
  float x=loc(p,s,d), r=length(p); vec3 c;
  if(side<.5){ vec3 o=vor(p*.17+seed); float f=smoothstep(.12,.0,o.y-o.x)*smoothstep(10.,24.,r); c=ramp(vec3(.47,.31,.19),vec3(.43,.27,.16),vec3(.36,.2,.1),vec3(.17,.1,.07),x); c=mix(c,c*1.5+.05,smoothstep(16.,27.,r)*.5); c=mix(c,vec3(.72,.56,.4)*mix(1.,.62,smoothstep(.5,1.2,d)),f*.45); c*=.8+.45*fbm(p*.3+seed);
    c=mix(c,ramp(vec3(.95,.88,.74),vec3(.92,.8,.6),vec3(.80,.56,.3),vec3(.33,.2,.12),x),star(p)); g=.34+.3*smoothstep(.4,.9,d); }
  else { float a=atan(p.y,p.x), gl=.5+.5*sin(a*84.+fbm(p*.2)*2.5); c=ramp(vec3(.90,.82,.68),vec3(.88,.75,.55),vec3(.74,.5,.27),vec3(.32,.19,.11),x)*(.74+.3*gl); c=mix(c,vec3(.45,.29,.17)*mix(1.,.6,smoothstep(.6,1.4,d)),1.-smoothstep(1.5,4.5,-s)); float st=smoothstep(8.2,7.2,r); c=mix(c,ramp(vec3(.92,.85,.72),vec3(.88,.76,.58),vec3(.76,.54,.3),vec3(.3,.18,.11),x)*(.8+.35*fbm(p*.8)),st); g=.22+.25*smoothstep(.5,1.,d); }
  c=mix(c,ramp(c,c,c*.72,vec3(.12,.08,.06),loc(p,s,e)),(1.-smoothstep(1.,5.,-s))*.8);
  c=mix(c,vec3(.15,.08,.05),sear(p)*.55); c=mix(c,vec3(.06,.05,.045),burn(p)*.92); g*=1.-.6*burn(p); return c; }`,

    toast: BREAD + `
float D(vec2 p){ return bread(p); }
float H(vec2 p){ float s=D(p); return pil(s,4.,4.6)-smoothstep(2.,5.,-s)*1.3-pores(p)*1.1+(fbm(p*.6)-.5)*1.1; }
vec3 C(vec2 p,float s,inout float g){ vec3 c=breadC(p,s,d,g); return mix(c,c*mix(1.,.45,smoothstep(.9,1.7,e)),1.-smoothstep(1.,4.,-s)); }`,

    corn: `
vec2 W(vec2 p){ return rot(p,.12); }
float D(vec2 p){ p=W(p); float r=15.6-smoothstep(4.,34.,p.x)*2.6; return smin(box(p,vec2(32.,r),7.),box(p,vec2(35.,8.),4.),3.); }
vec4 ker(vec2 p){ float r=16.2-smoothstep(4.,34.,p.x)*2.6, th=asin(clamp(p.y/r,-.98,.98))*3.2; float row=floor(th); vec2 f=vec2(p.x/5.7+.5*mod(row,2.)+(hash(vec2(row,3.+seed))-.5)*.3,fract(th)); vec2 id=vec2(floor(f.x),row); f=vec2(fract(f.x),f.y)-.5; float m=smoothstep(.02,.36,.56-length(f*vec2(1.02,1.06)+vec2(0.,(hash(id+2.)-.5)*.1))); return vec4(m,hash(id+seed),f); }
float H(vec2 p){ float s=D(p); vec2 q=W(p); vec4 k=ker(q); float t=clamp(q.y/16.,-1.,1.); return 13.*sqrt(max(1.-t*t,0.))+k.x*3.*(1.-.35*smoothstep(1.,1.6,d))+(fbm(p*.5)-.5)*.7; }
vec3 C(vec2 p,float s,inout float g){
  vec2 q=W(p); vec4 k=ker(q); float x=loc(p,s,d); vec3 c=ramp(vec3(.95,.84,.47),vec3(.95,.79,.33),vec3(.91,.63,.13),vec3(.5,.28,.09),x)*(.88+.2*k.y);
  c=mix(c*vec3(.7,.55,.38),c,smoothstep(.0,.6,k.x)); float br=smoothstep(.0,.25,(d-.52)*.95-k.y*.72+(fbm(p*.2+seed)-.5)*.5)*smoothstep(.35,.9,k.x);
  c=mix(c,mix(vec3(.50,.25,.07),vec3(.13,.075,.05),smoothstep(.75,1.4,d-k.y*.3)),br*.88);
  c=mix(c,ramp(c,c,vec3(.6,.33,.08),vec3(.13,.08,.05),loc(p,s,e)),smoothstep(5.,15.,q.y)*.75);
  float en=smoothstep(31.5,33.,abs(q.x)); c=mix(c,vec3(.90,.84,.62)*mix(1.,.5,smoothstep(.9,1.6,d)),en); c=mix(c,vec3(.065,.055,.05),burn(p)*.9); g=mix(.72,.2,en)*(1.-.6*max(br*.6,burn(p))); return c; }`,

    shrimp: `
const vec2 O=vec2(1.5,2.5); const float A0=-2.75, A1=1.45, RR=17.6;
float wd(float u){ return mix(11.4,5.2,smoothstep(0.,1.05,u))+.6*sin(u*3.1); }
vec3 arc(vec2 p){ vec2 q=p-O; float a=atan(q.y,q.x), r=length(q), u=(a-A0)/(A1-A0); float w=wd(clamp(u,0.,1.)); float s=abs(r-RR)-w; if(u<0.||u>1.){ float h=length((q-RR*vec2(cos(A0),sin(A0)))*vec2(1.,.88))-wd(0.), t=length(q-RR*vec2(cos(A1),sin(A1)))-wd(1.); if(h<t){ s=h; u=0.; } else { s=t; u=1.; } } return vec3(s,u,r-RR); }
float tail(vec2 p){ vec2 q=p-O-RR*vec2(cos(A1),sin(A1)); q=rot(q,-2.75); float s=9.; for(int i=0;i<3;i++){ vec2 k=rot(q,(float(i)-1.)*.5)-vec2(9.5,0.); s=min(s,(length(k*vec2(.48,1.12))-4.6)); } return s; }
float head(vec2 p){ vec2 q=p-O-RR*vec2(cos(A0),sin(A0)); return cap(q,vec2(-3.,-1.),vec2(-13.,5.),3.4+(q.x+3.)*.22); }
float legs(vec2 p){ vec3 k=arc(p); vec2 q=p-O; float a=atan(q.y,q.x), u=(a-A0)/(A1-A0), r=length(q), w=wd(clamp(u,0.,1.)); if(u<.08||u>.78) return 9.; float f=abs(fract(u*9.+(RR-r)*.02)-.5)/9.*(A1-A0)*r; return max(f-.75,max(abs(r-(RR-w-1.5))-4.2,0.)-.3); }
float ant(vec2 p){ vec2 q=p-O-RR*vec2(cos(A0),sin(A0))-vec2(-11.,4.); float a=abs(q.x+1.5+sin(q.y*.13)*4.)-.55, b=abs(q.x-3.-q.y*.32+sin(q.y*.2)*1.5)-.5; return max(min(a,b),max(-q.y,q.y-(26.))); }
float D(vec2 p){ return min(min(min(arc(p).x,tail(p)),min(head(p),legs(p))),ant(p)); }
float H(vec2 p){ vec3 k=arc(p); float w=wd(k.y), h=0.; if(k.x<0.){ float t=clamp(1.+k.x/w,0.,1.); h=w*.95*sqrt(max(1.-t*t,0.))+4.; if(k.y>.2) h+=fract(k.y*7.6)*2.; } h=max(h,pil(tail(p),2.5,2.4)+2.); h=max(h,pil(head(p),3.5,4.)+3.5); h=max(h,pil(legs(p),.8,1.2)); return h+(fbm(p*.5+seed)-.5)*1.1; }
vec3 C(vec2 p,float s,inout float g){
  vec3 k=arc(p); float x=loc(p,s,d), f=fract(k.y*7.6), sg=k.y>.2?1.:0.; vec3 raw=mix(vec3(.60,.66,.64),vec3(.36,.43,.45),smoothstep(.55,1.,f)*sg*.85+fbm(p*.35+seed)*.35);
  vec3 gold=mix(vec3(.97,.74,.57),vec3(.91,.38,.17),smoothstep(.25,.95,f)*sg+(1.-sg)*.75); gold=mix(gold,vec3(.88,.33,.14),smoothstep(2.,8.,k.z)*.6);
  vec3 c=ramp(raw,mix(raw,gold,.6)+.08,gold,vec3(.42,.16,.08),x*1.12); if(k.x>0.){ c=ramp(vec3(.45,.5,.52),vec3(.72,.45,.36),vec3(.87,.34,.15),vec3(.33,.12,.07),x*1.12); }
  c=mix(c,c*.55,smoothstep(.1,.0,f)*sg*step(k.x,0.)); vec2 q=p-O-RR*vec2(cos(A0),sin(A0)); float ey=smoothstep(2.6,1.9,length(q-vec2(-5.5,3.8)));
  c=mix(c,vec3(.24,.09,.05),sear(p)*.5); c=mix(c,vec3(.07,.055,.05),burn(p)*.9); c=mix(c,vec3(.03),ey); g=mix(.74,.95,ey)*(1.-.6*burn(p)); return c; }`,

    jiaobai: `
vec2 W(vec2 p){ p=rot(p,.13); p.y+=sin(p.x*.05)*1.6; return p; }
float hw(float x){ return mix(5.6,12.6,smoothstep(36.,-14.,x))-smoothstep(-20.,-36.,x)*3.; }
float D(vec2 p){ vec2 q=W(p); float a=abs(q.y)-hw(q.x), b=abs(q.x)-37., h=max(8.-abs(a-b),0.)/8.; return max(a,b)+h*h*2.; }
float sh(vec2 q){ return smoothstep(17.,19.,q.x+abs(q.y)*.9+sin(q.y*1.1)*1.2); }
float H(vec2 p){ vec2 q=W(p); float w=hw(q.x), t=clamp(q.y/w,-1.,1.); return w*.72*sqrt(max(1.-t*t,0.))+sh(q)*1.4+(fbm(vec2(q.x*.04,q.y*.5)+seed)-.5)*(1.+sh(q)*1.6)+(fbm(p*.4+seed)-.5)*1.8*smoothstep(.6,1.2,d); }
vec3 C(vec2 p,float s,inout float g){
  vec2 q=W(p); float x=loc(p,s,d), f=fbm(vec2(q.x*.035,q.y*.55)+seed); vec3 c=ramp(vec3(.95,.94,.85),vec3(.94,.90,.72),vec3(.87,.68,.36),vec3(.4,.25,.12),x)*(.90+.16*f);
  vec3 k=ramp(vec3(.58,.70,.36),vec3(.6,.67,.35),vec3(.6,.54,.24),vec3(.28,.2,.1),x)*(.75+.5*fbm(vec2(q.x*.05,q.y*1.6))); c=mix(c,k,sh(q));
  c=mix(c,ramp(c,c,vec3(.7,.47,.2),vec3(.18,.11,.07),loc(p,s,e)),(1.-smoothstep(1.,5.,-s))*.75);
  c=mix(c,vec3(.32,.16,.07),sear(p)*.82); c=mix(c,vec3(.07,.055,.05),burn(p)*.93); g=mix(.5,.3,sh(q))*(1.-.6*burn(p)); return c; }`,

    wing: `
vec2 W(vec2 p){ return p+(vec2(fbm(p*.06+seed*5.),fbm(p*.06+seed*5.+9.))-.5)*7.; }
float D(vec2 p){ vec2 q=W(p); float a=cap(q,vec2(-24.,10.),vec2(-5.,-9.),10.8+(q.y+4.)*.16), b=cap(q,vec2(-3.,-9.),vec2(21.,5.),9.2-max(q.x-4.,0.)*.1), t=cap(q,vec2(23.,5.),vec2(33.,-9.),4.3-max(-q.y,0.)*.12); return smin(smin(a,b,8.),t,5.); }
float H(vec2 p){ vec2 q=W(p); float s=D(p); vec3 o=vor(p*.42+seed); float cr=smoothstep(.55,1.1,d); return pil(s,10.5,10.)+smoothstep(.5,.0,o.x)*.45-smoothstep(3.,.0,abs(q.x+4.+q.y*.1))*smoothstep(-16.,-2.,q.y)*2.4+(fbm(p*.2+seed)-.5)*2.+fbm(p*.55)*1.5*cr; }
vec3 C(vec2 p,float s,inout float g){
  vec2 q=W(p); float x=loc(p,s,d)+(fbm(p*.3+4.)-.5)*.3*min(d,1.); vec3 o=vor(p*.42+seed); vec3 raw=mix(vec3(.94,.77,.67),vec3(.93,.83,.62),smoothstep(.35,.7,fbm(p*.08+seed*3.))); raw=mix(raw,vec3(.84,.55,.5),smoothstep(.55,.8,fbm(p*.1+12.))*.45);
  vec3 c=ramp(raw,vec3(.92,.79,.60),vec3(.77,.43,.14),vec3(.32,.14,.065),x); c*=1.-smoothstep(.2,.0,o.x)*.07;
  c=mix(c,ramp(raw,vec3(.88,.72,.5),vec3(.6,.3,.09),vec3(.17,.08,.05),loc(p,s,e)),(1.-smoothstep(1.,6.,-s))*.8);
  c=mix(c,vec3(.33,.13,.05),sear(p)*.72); c=mix(c,vec3(.07,.055,.05),burn(p)*.93); g=mix(.5,.8,smoothstep(.45,.95,d))*(1.-.65*burn(p)); return c; }`,

    marsh: `
vec2 W(vec2 p){ return rot(p,.5); }
float one(vec2 q,float x){ q.x-=x; q+=(vec2(fbm(q*.12+x),fbm(q*.12+x+5.))-.5)*2.6; return box(q,vec2(9.8,13.8),5.4); }
float mm(vec2 q){ return min(one(q,-19.5),min(one(q,.5),one(q,20.5))); }
float D(vec2 p){ vec2 q=W(p); return min(mm(q),cap(q,vec2(-40.,0.),vec2(42.,0.),1.35)); }
float H(vec2 p){ vec2 q=W(p); float m=mm(q); float z=smoothstep(.6,1.2,d); return max(pil(m,8.,9.)+(fbm(p*.4+seed)-.5)*(.9+2.2*z)+(m<0.?2.:0.),pil(abs(q.y)-1.35,1.4,1.5)); }
vec3 C(vec2 p,float s,inout float g){
  vec2 q=W(p); float m=mm(q); if(m>.2){ g=.25; return mix(vec3(.80,.62,.38),vec3(.62,.44,.24),fbm(vec2(q.x*.1,q.y*2.))); }
  float x=d+(fbm(p*.1+seed*6.)-.5)*1.*min(d,1.)+(fbm(p*.4)-.5)*.2*min(d,1.); vec3 raw=abs(q.x-.5)<10.?vec3(.96,.86,.85):vec3(.97,.955,.93);
  vec3 c=ramp(raw,vec3(.96,.91,.82),vec3(.83,.55,.25),vec3(.33,.17,.09),x); c=mix(c,vec3(.075,.06,.055),burn(p)*.95);
  c=mix(c,ramp(raw,vec3(.94,.86,.72),vec3(.68,.4,.16),vec3(.16,.1,.07),e),smoothstep(3.,13.,q.y)*.7); g=.1+.3*smoothstep(.6,1.,x); return c; }`,

    sandwich: BREAD + `
float up(vec2 p){ return bread((p-vec2(-2.,-3.))/.93)*.93; }
float lo(vec2 p){ return bread((p-vec2(3.,4.5))/.93)*.93; }
float le(vec2 p){ float a=atan(p.y,p.x); return bread((p-vec2(1.,1.5))/1.02)+sin(a*17.+seed)*1.5+sin(a*31.)*.8-1.; }
float me(vec2 p){ return bread((p-vec2(1.5,2.2))/.98)+(fbm(p*.12)-.5)*5.-.4; }
float D(vec2 p){ return min(min(up(p),lo(p)),min(le(p),me(p))); }
float H(vec2 p){ float s=up(p); if(s<0.) return 13.+pil(s,4.,4.6)-smoothstep(2.,5.,-s)*1.2-pores(p)*1.1+(fbm(p*.6)-.5); s=me(p); if(s<0.) return 8.+pil(s,2.5,2.6)+fbm(p*.4)*1.6; s=le(p); if(s<0.) return 5.+pil(s,2.,2.)+fbm(p*.5)*2.; return pil(lo(p),3.,4.); }
vec3 C(vec2 p,float s,inout float g){ float u=up(p); if(u<0.) return breadC(p,u,d,g);
  float sd=mix(.42,1.,smoothstep(0.,3.4,u)); if(me(p)<0.){ g=.75; return ramp(vec3(.8,.45,.42),vec3(.78,.6,.5),vec3(.6,.32,.16),vec3(.26,.12,.07),e+(fbm(p*.25)-.5)*.4)*sd*(1.-.35*sauce); }
  if(le(p)<0.){ g=.5; return mix(vec3(.36,.56,.2),vec3(.62,.75,.36),fbm(p*.3))*sd; } g=.12; return vec3(.72,.46,.22)*sd; }`,
  };

  // ---- 場景材質：座標單位都是版面的邏輯像素 ----
  const SCENE = {
    // 炭火：碎炭、灰、縫裡的火光。u = (寬, 高, 時間, 火力)
    coal: `
uniform vec4 u;
vec3 glow(float x){ return vec3(smoothstep(.04,.7,x)*1.25,smoothstep(.36,1.35,x)*.56,smoothstep(1.,2.,x)*.3); }
void main(){
  vec2 p=v; float t=u.z, f=u.w; vec2 c=(p/u.xy-.5); float mid=1.05-dot(c*vec2(1.3,1.05),c*vec2(1.3,1.05))*1.7;
  vec2 q=rot(p,.5)/38.+(vec2(fbm(p*.03),fbm(p*.03+9.))-.5)*.9; vec3 k=vor(q); float b=k.y-k.x, E=.035;
  vec3 kx=vor(q+vec2(E,0.)), ky=vor(q+vec2(0.,E)); float dome=smoothstep(.0,.42,b), dx=smoothstep(.0,.42,kx.y-kx.x), dy=smoothstep(.0,.42,ky.y-ky.x);
  vec2 rp=rot(p,k.z*6.); float ru=fbm(rp*vec2(.13,.36)), rx=fbm(rot(p+vec2(1.3,0.),k.z*6.)*vec2(.13,.36)), ry=fbm(rot(p+vec2(0.,1.3),k.z*6.)*vec2(.13,.36));
  vec3 n=normalize(vec3((dome-dx)*7.+(ru-rx)*5.,(dome-dy)*7.+(ru-ry)*5.,1.)); n=normalize(n+vec3(hash2(vec2(k.z*91.,3.))-.5,0.)*.8);
  float df=max(dot(n,normalize(vec3(-.5,-.7,.8))),0.);
  float br=.78+(vn(p*.028+vec2(t*.9,k.z*20.))-.35)*.9; float heat=clamp((f-.1)*mid*br*(.6+.6*k.z),0.,1.6);
  vec3 col=mix(vec3(.012,.011,.011),vec3(.062,.055,.053),ru)*(.35+df*1.5); float ash=smoothstep(.34,.70,fbm(p*.10+k.z*17.)+.12*heat)*smoothstep(.1,.45,b); col=mix(col,vec3(.33,.30,.285)*(.2+df*.9),ash*(.45+.5*min(f,1.)));
  float cr=smoothstep(.26,.0,b), hot=smoothstep(.50,.86,fbm(rp*vec2(.05,.12)+k.z*11.+vec2(0.,t*.12))+.2*heat); float g=heat*(cr*.80*(.55+.6*fbm(p*.05+20.))+hot*.62*(1.-ash*.8)+.03);
  col+=glow(g); col+=vec3(.30,.062,.008)*heat*.16*(.5+dome*.5);
  float ov=smoothstep(1.02,1.3,f); if(ov>0.){ vec2 w=vec2(p.x*.05+(fbm(vec2(p.x*.03,p.y*.03+t*2.))-.5)*1.5,p.y*.022+t*2.1); float fl=smoothstep(.52,.9,fbm(w)*(.6+.5*mid))*ov; col+=glow(fl*1.7)*.9; }
  col=col/(1.+col*.3); gl_FragColor=vec4(pow(col,vec3(1./2.2)),1.); }`,

    // 珪藻土炭爐的外框與內壁。u = (寬, 高, 內框, 火光)
    konro: `
uniform vec4 u;
float hh(vec2 p,float o,float i){ vec3 k=vor(p*.33); float st=smoothstep(-4.6,-5.4,o); return pil(o,3.,3.4)+(fbm(p*.7)*.55+fbm(p*.12)*1.2-smoothstep(.26,.1,k.x)*step(.62,k.z)*.9)*st-smoothstep(-2.,3.,-i-2.)*7.; }
void main(){
  vec2 p=v-u.xy*.5; float o=box(p,u.xy*.5,13.), i=box(p,u.xy*.5-u.z,7.); float a=smoothstep(.5,-.5,o)*smoothstep(-3.6,-2.8,i); if(a<=0.){ gl_FragColor=vec4(0.); return; }
  float E=.5; float h=hh(p,o,i); vec3 n=normalize(vec3((h-hh(p+vec2(E,0.),box(p+vec2(E,0.),u.xy*.5,13.),box(p+vec2(E,0.),u.xy*.5-u.z,7.)))/E,(h-hh(p+vec2(0.,E),box(p+vec2(0.,E),u.xy*.5,13.),box(p+vec2(0.,E),u.xy*.5-u.z,7.)))/E,1.2));
  vec3 c=mix(vec3(.80,.70,.57),vec3(.90,.82,.70),fbm(p*.06))*(.9+.16*fbm(p*.9)); float band=smoothstep(-4.4,-3.6,o);
  float so=smoothstep(9.,.0,i)*smoothstep(.25,.7,fbm(p*.07+2.)+.12); c=mix(c,vec3(.27,.21,.18),so*.62); c*=1.-smoothstep(.24,.1,vor(p*.33).x)*step(.62,vor(p*.33).z)*.3; c=mix(c,vec3(.23,.22,.22)*(.85+.3*fbm(p*.12)),band);
  c=pow(c,vec3(2.2)); float df=max(dot(n,normalize(vec3(-.5,-.68,.85))),0.); vec3 col=c*(vec3(.3,.28,.31)+vec3(1.12,.96,.78)*df); float sp=pow(max(dot(n,normalize(vec3(-.25,-.34,1.))),0.),40.); col+=sp*band*.35;
  col+=c*vec3(2.4,.8,.2)*smoothstep(7.,-2.5,i)*u.w*.9; col+=vec3(.9,.25,.05)*smoothstep(1.,-3.,i)*u.w*.22; gl_FragColor=vec4(pow(col/(1.+col*.2),vec3(1./2.2))*a,a); }`,

    // 不鏽鋼烤網。u = (寬, 高, 橫條數, 火光)
    grate: `
uniform vec4 u;
void main(){
  float gy=u.y/u.z, fy=(fract(v.y/gy)-.5)*gy, gx=u.x/8., fx=(fract(v.x/gx)-.5)*gx, r=1.55, r2=1.15; float in_=smoothstep(.0,1.5,min(min(v.x,u.x-v.x)+3.,min(v.y,u.y-v.y)+3.));
  float ah=smoothstep(r+.35,r-.35,abs(fy)), av=smoothstep(r2+.35,r2-.35,abs(fx)); float t=ah>.02?fy/r:fx/r2; t=clamp(t,-1.,1.); float z=sqrt(1.-t*t); float so=fbm(v*vec2(.05,.12)+7.);
  vec3 c=mix(vec3(.30,.285,.275),vec3(.11,.095,.09),smoothstep(.38,.68,so)); float df=max(dot(ah>.02?vec3(0.,t,z):vec3(t,0.,z),normalize(vec3(-.5,-.68,.85))),0.);
  vec2 m=v/u.xy-.5; float warm=u.w*(1.-dot(m,m)*1.7); vec3 col=c*(.32+df*1.25)+vec3(1.,.96,.88)*pow(df,26.)*.8*(1.-smoothstep(.45,.7,so)*.7); col+=vec3(1.,.36,.08)*(1.-z)*warm*.85;
  float a=max(ah,av*.92)*in_; float sh=max(smoothstep(r+2.4,r,abs(fy-1.7)),smoothstep(r2+2.2,r2,abs(fx-1.4)))*in_*.42; gl_FragColor=vec4(pow(col,vec3(1./2.2))*a,a+sh*(1.-a)); }`,

    // 木桌：越遠木板越窄。u = (寬, 高, 夜色, 爐火中心 y)
    wood: `
uniform vec4 u;
void main(){
  float yy=v.y, k=pow(clamp(yy/u.y,0.,1.),.8)*u.y; float sc=mix(.62,1.,clamp(yy/240.,0.,1.)); float pw=62., id=floor(k/pw), fy=fract(k/pw); float ox=hash(vec2(id,4.))*400.; vec2 q=vec2((v.x-u.x*.5)/sc+ox,k);
  float wob=fbm(vec2(q.x*.006,q.y*.028)+id*7.)*9.; float ring=fbm(vec2(q.x*.0045+id*3.,q.y*.11+wob)); float fine=fbm(vec2(q.x*.022,q.y*1.5)+id); float line=.5+.5*sin((q.y*.42+wob*3.1)+fine*2.);
  vec3 c=mix(vec3(.36,.245,.165),vec3(.56,.405,.285),ring); c*=.80+.26*fine; c*=1.-.17*pow(line,3.); c*=.90+.22*hash(vec2(id,9.));
  vec2 kn=vec2(fract(q.x/330.)-.5,(fy-.5)*.19); float ks=length(kn*vec2(9.,26.)); if(hash(vec2(id,floor(q.x/330.)))>.45) c=mix(c,vec3(.20,.11,.07)*(.8+.5*sin(ks*26.)),smoothstep(.55,.1,ks)*.8);
  float gap=min(fy,1.-fy)*pw; c*=mix(.22,1.,smoothstep(.2,1.5,gap)); c+=vec3(.10,.08,.06)*smoothstep(3.2,1.6,gap)*smoothstep(1.2,1.8,gap);
  c=pow(c,vec3(2.2)); vec3 col=c*1.25; gl_FragColor=vec4(pow(col,vec3(1./2.2)),1.); }`,

    // 煙：u.x 種子
    smoke: `
uniform vec4 u;
void main(){ vec2 p=v; float r=length(p); vec2 w=p*2.1+u.x*9.; float n=fbm(w+vec2(fbm(w*1.3+3.),fbm(w*1.3+8.))*1.9); float a=smoothstep(1.,.0,r+(n-.5)*.5)*smoothstep(.1,.95,n)*1.2; gl_FragColor=vec4(vec3(1.)*a,a); }`,

    // 火苗：u.x 時間
    flame: `
uniform vec4 u;
void main(){ vec2 p=v; p.x+=(fbm(vec2(p.y*1.6+u.x*3.2,u.x))-.5)*.75*(1.-p.y)*.6; float h=(1.-p.y)*.5; float w=.62*sqrt(max(h*(1.05-h),0.))*(1.-h*.72); float n=fbm(vec2(p.x*3.,p.y*1.8+u.x*4.)); float f=smoothstep(.0,.42,w*2.9-abs(p.x)-n*.42*h*1.7); vec3 c=mix(vec3(.95,.26,.04),vec3(1.,.72,.24),smoothstep(.25,.8,f)); c=mix(c,vec3(1.,.95,.7),smoothstep(.7,1.,f)*(1.-h)); float a=f*smoothstep(1.,.65,h)*smoothstep(.0,.08,h); gl_FragColor=vec4(c*a,a*.55); }`,

  };

  const VERT = 'attribute vec2 a; varying vec2 v; uniform vec4 view; void main(){ v=view.xy+vec2(a.x,1.-a.y)*view.zw; gl_Position=vec4(a*2.-1.,0.,1.); }';
  const cv = document.createElement('canvas');
  let gl = null, buf, progs = {}, MAX = 2048;

  function start() {
    gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'default' });
    if (!gl) return false;
    const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    if (!hp || hp.precision < 20) { gl = null; return false; }
    MAX = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE));
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.BLEND);
    progs = {};
    return true;
  }
  function program(name) {
    if (progs[name] !== undefined) return progs[name];
    const src = FOOD[name] ? LIB + COOK + FOOD[name] + MAIN : LIB + SCENE[name];
    const make = (type, s) => { const h = gl.createShader(type); gl.shaderSource(h, s); gl.compileShader(h); return h; };
    const p = gl.createProgram(), vs = make(gl.VERTEX_SHADER, VERT), fs = make(gl.FRAGMENT_SHADER, src);
    gl.attachShader(p, vs); gl.attachShader(p, fs); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      if (!gl.isContextLost()) console.warn('shader ' + name, gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(p));
      return (progs[name] = null);
    }
    const loc = {}; for (const n of ['view', 'd', 'e', 'sauce', 'side', 'seed', 'edge', 'u']) loc[n] = gl.getUniformLocation(p, n);
    return (progs[name] = { p, loc });
  }

  // 算一張圖並交給 use(來源畫布, sx, sy, sw, sh)；view = 左上角與寬高（邏輯座標）
  function render(name, w, h, view, uni, use) {
    if (!gl || gl.isContextLost()) return false;
    const g = program(name); if (!g) return false;
    w = Math.max(1, Math.min(MAX, Math.round(w))); h = Math.max(1, Math.min(MAX, Math.round(h)));
    if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
    gl.viewport(0, 0, w, h); gl.useProgram(g.p); gl.uniform4fv(g.loc.view, view);
    for (const k in uni) if (g.loc[k]) { if (k === 'u') gl.uniform4fv(g.loc.u, uni.u); else gl.uniform1f(g.loc[k], uni[k]); }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    use(cv, 0, cv.height - h, w, h);
    return true;
  }

  // 直接產生一張獨立的畫布
  function bake(name, w, h, view, uni, ss) {
    ss = ss || 1;
    const k = document.createElement('canvas'); k.width = Math.ceil(w); k.height = Math.ceil(h);
    const c = k.getContext('2d'); c.imageSmoothingQuality = 'high';
    return render(name, w * ss, h * ss, view, uni, (s, x, y, a, b) => c.drawImage(s, x, y, a, b, 0, 0, k.width, k.height)) ? k : null;
  }

  // 食材貼圖，涵蓋 ±46 的範圍
  function food(type, px, o) {
    return bake(type, px, px, [-46, -46, 92, 92], { d: o.d, e: o.e == null ? o.d : o.e, sauce: type === 'sandwich' ? 0 : o.sauce || 0, side: o.side || 0, seed: .4, edge: o.edge || 0 }, 2);
  }

  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); progs = {}; });
  cv.addEventListener('webglcontextrestored', () => { start(); if (BBQ.real.onrestore) BBQ.real.onrestore(); });

  BBQ.real = { ok: false, bake, render, food, warm(list) { for (const n of list) if (gl && !gl.isContextLost()) program(n); }, onrestore: null };
  try { BBQ.real.ok = start(); } catch (e) { BBQ.real.ok = false; }
})(window);
