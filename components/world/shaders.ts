/** The drawing programs of the phone on Home. Plain WebGL 2. Colours are screen colours (sRGB); places in the page are CSS pixels, y down; the phone is in millimetres. */
import { CAMERAS, CORNER, PHONE, PLATEAU } from "./body";

const n = (v: number) => (Number.isInteger(v) ? `${v}.` : String(v));
const HEAD = `#version 300 es
precision highp float;
`;

/** what the programs know about the page, and the shapes they share */
const PAGE = `
uniform vec2 uRes; uniform float uDpr, uT;
vec2 page(){ return vec2(gl_FragCoord.x, uRes.y*uDpr - gl_FragCoord.y)/uDpr; }
`;
const SHAPES = `
float box(vec2 p, vec2 h, float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float eased(vec2 p, vec2 h, float a, float k){ // a rectangle whose corners ease into its sides over the length a
    vec2 q=abs(p)-h+a; if(min(q.x,q.y)<=0.) return max(q.x,q.y)-a;
    float l=pow(pow(q.x,k)+pow(q.y,k),1./k); vec2 g=pow(q/l,vec2(k-1.)); return (l-a)/length(g); }
`;
/** the waves of the page's water; ./engine has the same ones for what floats on them */
const WAVES = `
uniform float uWave; uniform vec4 uSea; // the water's height, the swell where the pour lands: its middle, height and reach
float wave(float x, float k){ return uWave*(sin(x*.0115/uWave*8.+uT*1.15+k*2.1)*.62+sin(x*.0061/uWave*8.-uT*.8+k)*.55); }
float sea(float x, float k){ float g=(x-uSea.y)/max(uSea.w,1.); return uSea.x+wave(x,k)-uSea.z*exp(-g*g)*(1.+.07*sin(x*.021-uT*5.)); }
`;
const LEAVES = `
uniform sampler2D uLeaves; uniform float uDay;
float leaves(vec2 p){ // sunlight through leaves: a near branch, sharper, and a far one, softer
    vec2 q=p/900.; float s=sin(uT*.35)*.012;
    q=mat2(.94,.34,-.34,.94)*q*vec2(1.,1.25); float a=texture(uLeaves,q*.50+vec2(uT*.0035+s,s*.6)).r, b=texture(uLeaves,q*.33+vec2(-uT*.0022,.37+s)).g;
    float edge=smoothstep(.05,.75,p.x/uRes.x+.25*p.y/uRes.y); return smoothstep(.30,1.05,a*.62+b*.70)*mix(.35,1.,edge);
}
`;
/** how far the evening has come at a place in the page: it leaves the phone, uneven and soft, and goes again from below, like a morning */
const DUSK = `
uniform vec4 uPhone; uniform vec2 uDusk; // the phone's middle and half size; how far the night has spread, how far the morning has risen
float dusk(vec2 p, float grain){
    vec2 q=(p-uPhone.xy)*vec2(1.,.82); float far=length(q)/length(uRes)*1.25, m=smoothstep(-1.05,.12,uDusk.x*2.15-1.05-far+grain*.34*uDusk.x)*smoothstep(0.,.06,uDusk.x);
    float rise=smoothstep(-.30,.34,(1.-p.y/uRes.y)-uDusk.y*1.75+.36+grain*.10); return m*mix(1.,rise,smoothstep(0.,.02,uDusk.y)); }
`;

export const QUAD_V = `${HEAD}in vec2 aP; void main(){ gl_Position=vec4(aP,0.,1.); }`;

/** the page behind the phone: its own colour, then the light of the app that is open */
export const BACK_F = `${HEAD}${PAGE}${SHAPES}${WAVES}${LEAVES}${DUSK}
uniform vec3 uPage, uTint, uMorning; uniform vec4 uGlow; uniform float uTinted, uWhite, uFlood, uDeep, uSpot;
out vec4 o;
float spread(vec2 p, float k){ float far=length(max(abs(p-uPhone.xy)-uPhone.zw*.6,0.))/length(uRes)*1.5; return smoothstep(-.35,.12,k*1.5-.35-far); }
void main(){
    vec2 p=page(), u=p/uRes; vec3 c=uPage; float mist=texture(uLeaves,p/uRes.y*.17+vec2(uT*.0012,.1)).g;
    c+=uSpot*(1.-smoothstep(0.,.75,length((p-uPhone.xy)/uRes.y)));
    if(uTinted>0.){ vec3 t=uTint*(1.03-.11*u.y); t+=(1.-t)*.10*(1.-smoothstep(0.,.8,length((p-uPhone.xy)/uRes.y))); c=mix(c,t,spread(p,uTinted)); }
    if(uDay>0.){
        vec3 sun=mix(vec3(.984,.980,.938),vec3(.957,.948,.892),smoothstep(-.1,1.15,u.y+.12*u.x));
        sun*=mix(vec3(1.),vec3(.858,.872,.796),leaves(p)); c=mix(c,sun,spread(p,uDay));
    }
    if(uWhite>0.) c=mix(c,uMorning,uWhite);
    if(uDusk.x>0.){
        float m=dusk(p,mist-.5), b=texture(uLeaves,p/uRes.y*.13+vec2(.4,uT*.0009)).g;
        vec3 night=mix(vec3(.018,.016,.040),vec3(.035,.026,.075),1.-u.y); night+=vec3(.115,.040,.155)*mist*b*1.5; night+=vec3(.05,.045,.13)*(1.-smoothstep(.0,.85,length((p-uPhone.xy)/uRes.y)));
        // from day to night by way of rose and violet, as the light really goes
        vec3 e=mix(c,c*vec3(1.,.80,.72)+vec3(.02,-.01,.02),smoothstep(0.,.30,m)); e=mix(e,vec3(.47,.31,.47),smoothstep(.16,.55,m)); e=mix(e,vec3(.13,.09,.24),smoothstep(.42,.80,m)); c=mix(e,night,smoothstep(.66,1.,m));
    }
    if(uFlood>0.){
        float back=smoothstep(.9,-.9,sea(p.x,1.7)-uWave*1.35-p.y), front=smoothstep(.9,-.9,sea(p.x,0.)-p.y);
        vec3 w=mix(vec3(.424,.776,1.),vec3(.078,.573,.941),front);
        vec3 deep=mix(vec3(.02,.20,.40),vec3(.004,.006,.010),smoothstep(.45,1.,uDeep)); w=mix(w,deep*(1.25-u.y*.7),smoothstep(0.,.75,uDeep));
        float ray=sin(p.x*.011+p.y*.0045+uT*.25)*.5+sin(p.x*.0063+p.y*.003-uT*.17)*.5; w+=front*vec3(.10,.17,.20)*smoothstep(.1,1.,ray)*exp(-max(p.y-uSea.x,0.)/uRes.y*2.4)*(1.-smoothstep(.5,1.,uDeep));
        c=mix(c,w,max(back,front)*step(.0001,uFlood));
    }
    if(uGlow.a>0.){ float d=max(box(p-uPhone.xy,uPhone.zw,30.),0.)/uRes.y; c+=uGlow.rgb*uGlow.a*(exp(-d*d*9.)*.16+exp(-d*2.6)*.10); }
    c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
    o=vec4(c,1.);
}`;

/** one letter of the large words that stand behind the phone */
export const WORD_V = `${HEAD}uniform vec2 uRes; uniform vec4 uAt, uCut; uniform vec2 uSpin; in vec2 aP; out vec2 vU;
void main(){ vec2 q=aP*uAt.zw; q=vec2(q.x*uSpin.x-q.y*uSpin.y,q.x*uSpin.y+q.y*uSpin.x)+uAt.xy; vU=mix(uCut.xy,uCut.zw,aP*.5+.5); gl_Position=vec4(q.x/uRes.x*2.-1.,1.-q.y/uRes.y*2.,0.,1.); }`;
export const WORD_F = `${HEAD}${PAGE}${WAVES}${LEAVES}
uniform sampler2D uWord; uniform vec4 uInk; uniform float uLine, uFlood; in vec2 vU; out vec4 o;
void main(){ vec2 p=page(); float a=texture(uWord,vU).a*uInk.a*smoothstep(.5,-.5,p.y-uLine); if(a<.002) discard; vec3 c=uInk.rgb;
    if(uDay>0.) c=mix(c,c*vec3(.72,.78,.70),leaves(p)*uDay*.7);
    if(uFlood>0.) c=mix(c,c*vec3(.7,.85,1.),smoothstep(-1.,1.,p.y-sea(p.x,0.)));
    o=vec4(c,a); }`;

/** soft shadow of a thin plate (the phone, a card) on the wall behind it, worked out exactly */
export const SHADE_V = `${HEAD}uniform mat4 uVP; uniform vec4 uAt; in vec2 aP; out vec3 vW; void main(){ vW=vec3(uAt.xy+aP*uAt.w,uAt.z); gl_Position=uVP*vec4(vW,1.); }`;
export const SHADE_F = `${HEAD}
uniform mat3 uTurn; uniform vec3 uC, uL, uTint; uniform vec2 uH; uniform float uR, uBlur, uA; in vec3 vW; out vec4 o;
float box(vec2 p, vec2 h, float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){ vec3 a=(vW-uC)*uTurn, d=uL*uTurn; float z=abs(d.z)<.16?(d.z<0.?-.16:.16):d.z; vec2 q=a.xy-d.xy*(a.z/z);
    float s=box(q,uH,uR), k=1.-smoothstep(-uBlur,uBlur,s); o=vec4(uTint,k*k*(3.-2.*k)*uA); }`;

export const BODY_V = `${HEAD}
uniform mat4 uVP, uM; uniform mat3 uTurn; in vec3 aP, aN; in float aK; out vec3 vL, vN, vW, vM; flat out int vK;
void main(){ vL=aP; vM=aN; vN=uTurn*aN; vec4 w=uM*vec4(aP,1.); vW=w.xyz; vK=int(aK+.5); gl_Position=uVP*w; }`;

const BODY = `const vec2 BODY=vec2(${n(PHONE.w / 2)},${n(PHONE.h / 2)}), LIT=vec2(${n(PHONE.screen.w / 2)},${n(PHONE.screen.h / 2)});
const float EDGE=${n(PHONE.edge)}, CA=${n(CORNER.a)}, CN=${n(CORNER.n)};
const vec4 PLATE=vec4(${[PLATEAU.cx, PLATEAU.cy, PLATEAU.w / 2, PLATEAU.h / 2].map(n).join(",")}); const float PA=${n(PLATEAU.a)};
const vec2 CAM[3]=vec2[3](${CAMERAS.map(([x, y]) => `vec2(${n(+x.toFixed(3))},${n(+y.toFixed(3))})`).join(",")});
`;

/** the lamps around the phone, as its metal and glass see them */
const STUDIO = `
uniform vec3 uKey, uSky, uGround;
float lamp(vec3 d, vec3 c, vec3 x, vec3 y, vec2 h, float b){ float k=dot(d,c); if(k<=0.02) return 0.; vec2 q=abs(vec2(dot(d,x),dot(d,y))/k); vec2 e=1.-smoothstep(h-b,h+b,q); return e.x*e.y; }
vec3 studio(vec3 d, float r){
    vec3 c=mix(uGround,uSky,smoothstep(-.55-r,.65+r,d.y));
    vec3 a=normalize(vec3(-.55,.62,.56)), ax=normalize(cross(vec3(0,1,0),a)); c+=uKey*lamp(d,a,ax,cross(a,ax),vec2(.52,.30),.06+r)*1.05;
    vec3 b=normalize(vec3(.93,.12,.34)), bx=normalize(cross(vec3(0,1,0),b)); c+=uKey*lamp(d,b,bx,cross(b,bx),vec2(.12,1.5),.05+r)*.95;
    vec3 e=normalize(vec3(-.96,-.05,-.12)), ex=normalize(cross(vec3(0,1,0),e)); c+=uKey*lamp(d,e,ex,cross(e,ex),vec2(.15,1.4),.06+r)*.8;
    vec3 f=normalize(vec3(.35,.25,-.9)), fx=normalize(cross(vec3(0,1,0),f)); c+=uKey*lamp(d,f,fx,cross(f,fx),vec2(.5,.5),.12+r)*.6;
    return c;
}`;

/** the home screens: the wallpaper, the icons of every app on their pages, the dock, and an app growing out of its icon. Measured in points, 402 x 874. */
const GLASS = `
uniform sampler2D uIcons, uLabels, uStatus, uA, uB, uUi, uNum, uVid;
uniform vec4 uGrid; uniform vec4 uSet; uniform vec4 uPages; // first icon's corner and the steps between them; icon size, rows, how many, places on the dock; page, pages, height of the dots, icon that was opened
uniform vec4 uHot, uIcon; uniform vec2 uVidSize; uniform vec3 uPaper; uniform float uDim, uReady, uKind, uOpen, uPush, uAmount, uTap, uZoom, uSlot, uSide, uLift, uNightly, uSeaIn, uWaveIn;
const vec2 PT=vec2(402.,874.);
vec4 cover(sampler2D t, vec2 u, float is, float want){ vec2 k=is>want?vec2(want/is,1.):vec2(1.,is/want); return texture(t,(u-.5)*k+.5); }
vec3 wall(vec2 g){ // hills of light, one behind the other; the near ones move more when a page is turned. The sky is pale only where dark words stand in it, above the icons.
    vec2 u=g/PT; float pale=uZoom*smoothstep(110.,165.,uGrid.y); vec3 a=mix(mix(vec3(.33,.45,.95),vec3(.56,.68,1.),pale),vec3(.07,.12,.40),uNightly), b=mix(vec3(.13,.22,.80),vec3(.025,.035,.17),uNightly); vec3 c=mix(a,mix(a,b,.42),smoothstep(0.,.55,u.y));
    vec2 s=(u-vec2(.80-uPages.x*.10,.10))*vec2(1.,2.17); c+=vec3(.30,.26,.16)*exp(-dot(s,s)*3.2)*(1.-.55*uNightly)*mix(.45,1.,pale);
    for(int i=0;i<5;i++){ float f=float(i), x=u.x+uPages.x*(.05+.055*f), y=.235+.142*f+.050*sin(x*(3.3-.28*f)+f*2.15+.4)+.022*sin(x*6.6+f*4.1); float d=u.y-y, e=fwidth(u.y)*1.2; vec3 h=mix(mix(a,b,.24+.17*f),b*(.92-.10*f),smoothstep(0.,.30,d)); h+=(1.-uNightly*.6)*vec3(.17,.16,.12)*exp(-max(d,0.)*42.)*(1.-.13*f); c=mix(c,h,smoothstep(-e,e,d)); }
    return c; }
vec3 icon(float id, vec2 q){ vec2 cell=vec2(mod(id,8.),floor(id/8.)); vec2 n=vec2(textureSize(uIcons,0)); n=vec2(8.,n.y/n.x*8.); return textureGrad(uIcons,(cell+clamp(q,.006,.994))/n,dFdx(q)/n,dFdy(q)/n).rgb; }
void place(inout vec3 c, vec2 g, vec2 at, float id, float named, float gone){ // one icon and its name
    float s=uSet.x, lw=max(length(dFdx(g)),length(dFdy(g))); vec2 m=at+s*.5, q=g-m; if(abs(q.x)>s*.78||q.y<-s*.75||q.y>s*1.05) return;
    float hot=uHot.x==id?uHot.y:0., down=uHot.x==id?uHot.z:0.; float k=1.+.075*hot-.085*down; vec2 w=q/k+vec2(0.,1.6*hot);
    float d=eased(w,vec2(s*.5),s*.37,3.1), e=fwidth(g.x)*.8; vec2 w2=w-vec2(0.,s*(.055+.05*hot));
    c*=1.-(.20+.10*hot)*(1.-gone)*(1.-smoothstep(-s*.06,s*(.13+.08*hot),eased(w2,vec2(s*.5),s*.37,3.1)));
    vec3 i=icon(id,w/s+.5); i+=(1.-i)*(.10*hot+.16*hot*smoothstep(.5,-.5,w.y/s+w.x/s*.4)); i*=1.-.16*down; i+=vec3(.20)*(1.-smoothstep(0.,1.3,abs(d+.5)))*smoothstep(.1,-.6,w.y/s);
    c=mix(c,i,smoothstep(e,-e,d)*(1.-gone));
    if(named>0.){ vec2 l=(g-vec2(m.x,at.y+s+13.5))/vec2(146.,21.3)+.5; if(l.x>0.&&l.x<1.&&l.y>0.&&l.y<1.){ vec2 n=vec2(textureSize(uLabels,0)); n=vec2(4.,floor(n.y/n.x*4.*384./56.+.5)); vec2 t=(vec2(mod(id,4.),floor(id/4.))+l)/n; float lod=clamp(log2(2.63*lw),0.,4.); float a=textureLod(uLabels,t,lod).a; float sh=textureLod(uLabels,t-vec2(0.,.0014),lod).a; c*=1.-.22*sh*named; c=mix(c,vec3(1.),a*named*(.94+.06*hot)); } } }
vec3 home(vec2 g){
    vec3 c=wall(g); float dock=uSet.w, wide=uPages.x*PT.x; float gx=g.x+wide, pg=floor(gx/PT.x); vec2 l=vec2(gx-pg*PT.x,g.y);
    vec2 cr=floor((l-uGrid.xy+vec2(uGrid.z-uSet.x,uGrid.w*.16)*.5)/uGrid.zw);
    if(pg>=0.&&pg<uPages.y&&cr.x>=0.&&cr.x<4.&&cr.y>=0.&&cr.y<uSet.y){ float at=pg*uSet.y*4.+cr.y*4.+cr.x, id=at+dock; vec2 k=uGrid.xy+cr*uGrid.zw;
        if(at<uSet.z) place(c,l,k,id,1.,uPages.w==id?uLift:0.);
        else if(at==uSet.z&&uSlot>0.){ float s=uSet.x; vec2 q=l-k-s*.5; float d=eased(q,vec2(s*.5-1.),s*.37,3.1), a=atan(q.y,q.x), dash=smoothstep(-.12,.12,sin(a*14.+uT*.9)), e=fwidth(g.x); c=mix(c,vec3(1.),uSlot*.17*smoothstep(e,-e,d)); c=mix(c,vec3(1.),uSlot*smoothstep(1.2+e,1.2-e,abs(d+.6))*dash); float pl=min(max(abs(q.x)-s*.17,abs(q.y)-1.5),max(abs(q.y)-s*.17,abs(q.x)-1.5)); c=mix(c,vec3(1.),uSlot*smoothstep(e,-e,pl)); } }
    if(uPages.z>0.) for(float i=0.;i<uPages.y;i++){ vec2 q=g-vec2(PT.x*.5+(i-(uPages.y-1.)*.5)*15.,uPages.z); float near=1.-min(abs(uPages.x-i),1.); c=mix(c,vec3(1.),smoothstep(3.6,2.6,length(q))*mix(.38,1.,near)); }
    if(dock>0.){ vec2 q=g-vec2(201.,802.); float d=eased(q,vec2(187.,50.),40.,3.); float e=fwidth(g.x); vec3 f=mix(wall(vec2(g.x,g.y*.35+470.)),vec3(1.),.20); c=mix(c,f,smoothstep(e,-e,d)*.92); c+=.22*(1.-smoothstep(0.,1.4,abs(d+.7)))*smoothstep(20.,-50.,q.y);
        for(float i=0.;i<dock;i++) place(c,g,vec2(uGrid.x+uGrid.z*i,802.-uSet.x*.5),i,0.,uPages.w==i?uLift:0.); }
    return c; }
vec3 film(vec2 u){ // whole, clear of the cut-out at the top; on its side for a wide film. As we go in, it settles to the shape of the window
    vec2 s=uSide>.5?vec2(u.y,1.-u.x):u; float sh=uSide>.5?PT.y/PT.x:PT.x/PT.y, is=uVidSize.x/uVidSize.y, wn=uRes.x/uRes.y; vec2 w=page()/uRes;
    vec2 k1=is>sh?vec2(1.,is/sh):vec2(sh/is,1.), k2=is>wn?vec2(wn/is,1.):vec2(1.,is/wn);
    vec2 t=mix((s-.5)*k1+.5,(w-.5)*k2+.5,smoothstep(0.,1.,uZoom)), e=fwidth(t)*.7, b=smoothstep(-e,e,t)*smoothstep(-e,e,1.-t); vec3 c=texture(uVid,t).rgb*b.x*b.y; if(b.x*b.y<1.&&uZoom<.98){ float side=clamp(uSide>.5?t.y:t.x,-.4,1.4); vec2 n=clamp(t,.03,.97); vec3 g=vec3(0.); float all=0.; for(int i=0;i<9;i++){ float at=.06+.11*float(i), w=exp(-(at-side)*(at-side)*16.); g+=w*texture(uVid,uSide>.5?vec2(n.x,at):vec2(at,n.y)).rgb; all+=w; } g/=all; float far=max(max(-t.x,t.x-1.),max(-t.y,t.y-1.)); c+=(1.-b.x*b.y)*g*(.52*exp(-max(far,0.)*4.)); } return c; }
vec3 tubig(vec2 u){ // Tubig: the water of the app will be the water of the page
    vec2 p=page(); vec3 c=vec3(1.); float back=smoothstep(-.9,.9,p.y-(uSeaIn-uWaveIn*1.35+wave(p.x,1.7)*uWaveIn/uWave)), front=smoothstep(-.9,.9,p.y-(uSeaIn+wave(p.x,0.)*uWaveIn/uWave));
    c=mix(c,vec3(.424,.776,1.),back); c=mix(c,vec3(.078,.573,.941),front);
    vec2 t=u; if(u.x>.36&&u.x<.645&&u.y>.690&&u.y<.815) t=vec2(.5025,.7525)+(u-vec2(.5025,.7525))*(1.+.05*uTap); // the tile under the finger gives a little
    vec4 k=texture(uUi,t); c=mix(c,k.rgb,k.a);
    float y=(u.y*852.-469.)/130.; // the amounts roll like the numbers of a meter
    if(y>0.&&y<1.){ float m=floor(uAmount), f=smoothstep(0.,1.,uAmount-m); vec4 a=texture(uNum,vec2(u.x,(m+y+f)/5.)); c=mix(c,a.rgb,a.a*smoothstep(0.,.10,y)*smoothstep(1.,.90,y)*front); }
    return c; }
vec3 glass(vec2 u){ // u: 0 to 1 across the screen, y down
    vec2 w=page()/uRes.x*vec2(1.,PT.x/PT.y); u=uKind>1.5&&uKind<2.5?u:mix(u,w,uZoom); // close up, the page itself is the screen
    vec2 g=u*PT; float e=uOpen; vec3 c=vec3(0.);
    if(e<1.){ vec2 mid=PT*vec2(.5,.52); c=home(mid+(g-mid)*(1.+.075*e))*(1.-.34*e); if(g.y<62.){ vec4 t=texture(uStatus,g/vec2(402.,62.)); c=mix(c,vec3(1.),t.a*(1.-uZoom)*(1.-smoothstep(0.,.5,e))); } c=mix(c,uPaper,uDim); }
    if(e>0.){
        vec4 r=mix(uIcon,vec4(0.,0.,PT),e); vec2 h=r.zw*.5, q=g-r.xy-h; float d=eased(q,h,mix(uIcon.z*.37,60.,e)*mix(1.,.12,smoothstep(.9,1.,e)),3.1), aa=fwidth(g.x)*.8; vec2 a=(g-r.xy)/r.z; vec2 v=vec2(a.x,min(a.y*PT.x/PT.y,1.)); // the app keeps its shape and shows from its top
        vec3 app;
        if(uKind>1.5&&uKind<2.5) app=film(v); else if(uKind>.5&&uKind<1.5) app=tubig(v);
        else { app=texture(uA,v).rgb; if(uPush>0.){ float cut=1.-uPush; app=v.x<cut?texture(uA,vec2(v.x+uPush*.28,v.y)).rgb*(1.-.25*uPush):texture(uB,vec2(v.x-cut,v.y)).rgb; } }
        app=mix(icon(uPages.w,vec2(a.x,.5+(a.y-.5*r.w/r.z))),app,smoothstep(.10,.50,e)*uReady);
        c=mix(c,app,smoothstep(aa,-aa,d));
    }
    return c; }
`;

/** the phone: satin metal, glass, cameras, and the screen with whatever is open on it */
export const BODY_F = `${HEAD}${PAGE}${SHAPES}${WAVES}${BODY}${STUDIO}${GLASS}
in vec3 vL, vN, vW, vM; flat in int vK; out vec4 o;
uniform mat3 uTurn; uniform vec3 uCam, uMetal, uRim; uniform float uLit;
float grain(vec2 p){ return fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453); }
vec3 plain(vec3 c){ return mix(vec3(dot(c,vec3(.3,.55,.15))),c,.22); } // black metal keeps its own colour whatever stands round it
vec3 satin(vec3 nn, vec3 r, float rough, float nv){ // bead-blasted black metal: the light that sinks in is little, the light that slides off its fine grain draws the shape
    vec3 soft=plain(studio(nn,.62)*.55+studio(r,rough+.30)*.45), sheen=plain(studio(r,rough)); return uMetal*(.16+soft*.80)+vec3(.34,.342,.352)*pow(sheen,vec3(2.4))*.52+uRim*pow(1.-nv,2.6)*smoothstep(-.35,.55,nn.y*.6-nn.x*.5+.2); }
void main(){
    vec3 m=normalize(vN), v=normalize(uCam-vW), r=reflect(-v,m); float nv=max(dot(m,v),0.), F=.04+.96*pow(1.-nv,5.); vec3 c, lv=v*uTurn, ll=normalize(vec3(-.45,.62,.66))*uTurn; // seen from the phone itself
    vec2 p=vL.xy; float px=length(fwidth(p));
    if(vK==1){
        float d=eased(p,BODY,CA,CN), lit=d+EDGE; vec2 u=vec2(p.x/(LIT.x*2.)+.5,.5-p.y/(LIT.y*2.));
        c=vec3(.010,.010,.013); float in1=max(smoothstep(px*.7,-px*.7,lit),step(.5,uZoom)); if(in1>0.) c=mix(c,glass(u)*uLit,in1);
        vec2 i=p-vec2(0.,BODY.y-7.99); float hole=eased(i,vec2(7.83,3.035),3.035,2.); vec2 ln=i-vec2(4.75,0.); float eye=length(ln);
        vec3 dark=vec3(.004)+vec3(.018,.024,.055)*smoothstep(1.35,.2,eye)+vec3(.16,.20,.36)*smoothstep(.42,.05,length(ln-vec2(-.35,.42)))*.7; c=mix(c,dark,smoothstep(px*.6,-px*.6,hole)*(1.-smoothstep(.02,.30,uZoom)));
        c+=min(F,.5)*studio(r,.02)*(1.-smoothstep(0.,.35,uZoom))*.8;
    } else if(vK==0||vK==6){
        float rough=.17; c=satin(m,r,rough,nv); float fromTop=BODY.y-p.y;
        if(vK==0){
            float across=abs(p.x), side=step(BODY.x-4.,across), ends=1.-side;
            float band=min(mix(9.,min(abs(fromTop-16.6),abs(fromTop-133.4)),side),mix(9.,abs(across-16.5),ends)); c*=mix(1.,.80,smoothstep(.62+px,.62-px,band)); // the lines of the antennas
            float z=vL.z; vec2 s=vec2(z,p.y); // the slots the buttons sit in
            if(side>.5){ float g=9.; if(p.x<0.) g=min(eased(s-vec2(0.,BODY.y-34.28),vec2(1.33,3.45),1.33,2.),min(eased(s-vec2(0.,BODY.y-48.43),vec2(1.33,5.6),1.33,2.),eased(s-vec2(0.,BODY.y-62.63),vec2(1.33,5.6),1.33,2.))); else g=min(eased(s-vec2(0.,BODY.y-55.53),vec2(1.33,8.85),1.33,2.),eased(s-vec2(0.,BODY.y-98.4),vec2(1.515,8.55),1.515,2.)); c*=1.-.72*smoothstep(.20+px,.05,abs(g-.06)); }
            else if(p.y<0.){ vec2 q=vec2(p.x,z); float port=eased(q,vec2(4.5,1.57),1.57,2.); c=mix(c,vec3(.02),smoothstep(px,-px,port)); c*=1.-.35*smoothstep(.4,0.,abs(port)); float t=9.; for(int k=0;k<5;k++) t=min(t,length(vec2(abs(q.x)-(11.51+2.255*float(k)),q.y))-.765); c=mix(c,vec3(.015),smoothstep(px,-px,t)); float sc=length(vec2(abs(q.x)-6.92,q.y))-.75; c=mix(c,c*.55,smoothstep(px,-px,sc)); }
        }
        if(vK==6) c*=1.03;
    } else if(vK==2||vK==3||vK==7||vK==8){
        // the light falls in from the side: the plate and the cameras throw soft shadows on what lies below them
        vec2 to=-ll.xy/max(abs(ll.z),.35); float plate=eased(p-PLATE.xy,PLATE.zw,PA,3.), g=(grain(p*8.)-.5)*smoothstep(.40,.10,px); c=satin(m,r,.17,nv)*(1.+g*.16);
        if(vK==2){
            vec2 gp=p-vec2(0.,-22.75); float pane=eased(gp,vec2(32.12,48.45),15.6,3.1);
            if(pane<0.) c=satin(m,r,.24,nv)*vec3(1.05,1.05,1.07)*(1.+g*.05)+vec3(.004); // the glass panel, set flush, a little finer than the metal round it
            c*=1.-.45*smoothstep(.13+px*.6,.02,abs(pane)); c+=.05*smoothstep(.26+px,.05,abs(pane+.24))*smoothstep(-.1,.9,-dot(normalize(gp+1e-3),normalize(ll.xy+1e-3)));
            float s1=eased(p-to*2.0-PLATE.xy,PLATE.zw,PA,3.); c*=1.-.30*(1.-smoothstep(-1.6,3.4,s1))*smoothstep(0.,3.,plate);
        } else if(vK==7){
            float s1=eased(p-to*1.6-PLATE.xy,PLATE.zw,PA,3.); c*=1.-.32*(1.-smoothstep(-1.2,2.4,s1))*smoothstep(.2,2.,plate);
            float strip=smoothstep(1.05+px,1.05-px,plate), line1=smoothstep(.62+px,.62-px,abs(BODY.y-p.y-16.6))*step(PLATE.z,abs(p.x)); // the line of the antenna comes over the edge and runs once round the plate
            c=mix(c,vec3(.075,.076,.080)*(.55+.75*studio(m,.6).r),max(strip,line1)*.92);
        } else if(vK==8) c+=vec3(.10)*studio(r,.10);
        else {
            for(int i=0;i<3;i++){ vec2 q=p-CAM[i]; float a=length(q)-8.29, s=length(q-to*1.5)-8.29; c*=1.-(.50*exp(-max(a,0.)/.55)+.40*(1.-smoothstep(-1.2,2.6,s))*step(0.,a)); }
            vec2 q=vec2(BODY.x-58.03,0.); float a1=length(p-vec2(q.x,BODY.y-13.82))-3.45, a2=length(p-vec2(q.x,BODY.y-34.16))-3.45, a3=length(p-vec2(q.x,BODY.y-23.99))-.575;
            c*=1.-.55*smoothstep(.16+px,.02,min(abs(a1),abs(a2)));
            if(a1<0.){ vec2 f=(p-vec2(q.x,BODY.y-13.82)); float d=length(f); vec3 lampc=mix(vec3(.86,.86,.88),vec3(.60,.60,.63),smoothstep(.5,3.3,d)); lampc=mix(lampc,vec3(.80,.74,.62),smoothstep(1.2,.3,d)*.7); lampc*=.86+.14*sin(d*11.)*smoothstep(3.3,1.4,d)*smoothstep(.3,.1,px); lampc*=.78+.30*dot(f/3.45,-normalize(ll.xy+1e-4)); c=mix(c,lampc*(.42+.55*studio(m,.6))+F*studio(r,.02),smoothstep(0.,-px,a1)); }
            c=mix(c,vec3(.006)+F*.5*studio(r,.02),smoothstep(0.,-px,a2)); c=mix(c,vec3(.008),smoothstep(0.,-px,a3)); c+=.06*smoothstep(.10+px,.02,abs(a3-.05))*smoothstep(0.,1.,dot(normalize(p-vec2(q.x,BODY.y-23.99)),-normalize(ll.xy+1e-4)));
        }
    } else if(vK==4){ c=satin(m,r,.13,nv)*1.04; }
    else {
        // a camera: black glass, the barrel going down in steps, and a coated lens at the bottom
        vec2 k=CAM[0]; for(int i=1;i<3;i++) if(length(p-CAM[i])<length(p-k)) k=CAM[i]; vec2 q=p-k, dn=lv.xy/max(abs(lv.z),.30); // how the depths slide under each other as we look from the side
        float d0=length(q); vec2 q1=q-dn*1.1, q2=q-dn*2.4, q3=q-dn*3.6; float d1=length(q1), d2=length(q2), d3=length(q3);
        float open=k==CAM[2]?4.35:k==CAM[1]?4.75:5.0, core=k==CAM[2]?2.55:k==CAM[1]?2.25:1.85; vec2 lit=normalize(ll.xy+1e-4); c=vec3(.008,.008,.010); // the black ring under the glass, then the well: widest on the first camera
        float far=dot(q1/max(d1,.01),-lit); vec3 well=mix(vec3(.022,.021,.032),vec3(.118,.114,.160),smoothstep(-.7,1.,far)*smoothstep(.8,open,d1)); c=mix(c,well,smoothstep(open+px,open-px,d1)); c*=1.-.55*smoothstep(.20,.0,abs(d1-open)); c+=vec3(.05,.05,.065)*smoothstep(.12+px,.0,abs(d2-core*1.42))*smoothstep(-.2,1.,far);
        c=mix(c,vec3(.016,.015,.022),smoothstep(core*1.22+px,core*1.22-px,d2));
        float in3=smoothstep(core+px,core-px,d3); vec3 blue=vec3(.10,.13,.40), violet=vec3(.30,.15,.46); vec2 h=q3/core; vec3 lens=vec3(.014,.013,.030)+mix(blue,violet,smoothstep(-.8,.8,h.x))*pow(max(1.-length(h),0.),.6)*.42; vec2 hl=h-lit*.46; lens+=vec3(.70,.74,.95)*exp(-dot(hl,hl)*14.)*.75; hl=h+lit*.44; lens+=vec3(.46,.40,.62)*smoothstep(.34,.10,length(hl*vec2(1.,1.5)))*.40; c=mix(c,lens,in3); c+=vec3(.12,.12,.16)*smoothstep(.10+px,.0,abs(d3-core))*(.3+.7*max(far,0.));
        c+=vec3(.16)*smoothstep(.10+px,.0,abs(d0-6.95))*(.25+.75*smoothstep(-.3,1.,dot(q/max(d0,.01),lit)));
        vec3 rr=normalize(r+(uTurn*vec3(q*.012,0.))); c+=(.035+F)*studio(rr,.015)*.70;
    }
    o=vec4(c,1.);
}`;

/** cards and windows that come out of the screen: 0 a card lit by the day, 1 a window with its own picture */
export const CARD_V = `${HEAD}uniform mat4 uVP, uM; uniform vec2 uH; in vec2 aP; out vec2 vU; void main(){ vU=aP; gl_Position=uVP*uM*vec4(aP*uH,0.,1.); }`;
export const CARD_F = `${HEAD}${PAGE}${SHAPES}${LEAVES}
uniform sampler2D uCards; uniform vec4 uCut; uniform vec3 uFrom; uniform vec2 uH; uniform float uA, uFace, uRound, uIn; in vec2 vU; out vec4 o;
void main(){ vec2 q=vU*uH; float d=eased(q,uH,uRound,2.6), aa=fwidth(d); vec2 t=vU*vec2(.5,-.5)+.5; t=clamp(t,vec2(.003),vec2(.997));
    vec3 c=texture(uCards,uCut.xy+t*uCut.zw).rgb; c=mix(uFrom,c,uIn); c*=mix(vec3(1.),vec3(.84,.80,.70),leaves(page()+140.)*.75*uDay); c*=uFace;
    o=vec4(c,smoothstep(aa*.5,-aa*.5,d)*uA); }`;

/** round and four-pointed lights: far stars, bubbles, and the stars of the constellation. A star goes out where the morning has reached it. */
export const DOT_V = `${HEAD}uniform vec2 uRes; uniform float uDpr, uFade; uniform vec3 uTone; in vec4 aD; in vec3 aC; out vec4 vC; flat out float vS;
void main(){ vec2 p=aD.xy; vC=vec4(uTone,aC.x*uFade); vS=aC.y; gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.); gl_PointSize=aD.z*uDpr; }`;
export const DOT_F = `${HEAD}${PAGE}${DUSK}in vec4 vC; flat in float vS; out vec4 o;
void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q), a, m=1.;
    if(vS<.5) a=exp(-r*r*5.)*(1.-smoothstep(.8,1.,r)); // a far star
    else if(vS<1.5) a=(1.-smoothstep(.86,1.,r))*(.35+.65*smoothstep(.35,1.,r))+.8*(1.-smoothstep(.10,.22,length(q-vec2(-.34,-.38)))); // a bubble, with its glint
    else { vec2 w=abs(q); float e=1.-smoothstep(.55,1.,r); a=(1.-smoothstep(.052,.075,r))+exp(-r*r*62.)*.75+exp(-r*5.2)*.34*e+(exp(-w.y*95.)*exp(-w.x*5.5)+exp(-w.x*95.)*exp(-w.y*5.5))*.30*e; } // a star of the constellation
    if(vS<.5||vS>1.5) m=smoothstep(.55,.98,dusk(page(),0.));
    o=vec4(vC.rgb,1.)*clamp(a,0.,1.)*vC.a*m; }`;
export const LINE_V = `${HEAD}uniform vec2 uRes; in vec4 aS; in vec3 aE; out vec2 vU; out float vA;
void main(){ vec2 a=aS.xy, b=aS.zw, d=normalize(b-a+1e-4), k=vec2(-d.y,d.x); vec2 p=mix(a,b,aE.x)+k*aE.y*14.; vU=vec2(aE.x,aE.y); vA=aE.z; gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.); }`;
export const LINE_F = `${HEAD}${PAGE}${DUSK}uniform float uFade; in vec2 vU; in float vA; out vec4 o; void main(){ float y=abs(vU.y)*14.; float a=(1.-smoothstep(.25,.95,y))*.52+exp(-y*.55)*.10; o=vec4(1.,.90,.68,1.)*a*vA*uFade*smoothstep(.55,.98,dusk(page(),0.)); }`;

/**
 * The water in front of everything. It first swells over the edge of the glass, runs down the frame in streams of their own width and speed, drips,
 * lands, and lifts the sea. It is one shape (a distance to its skin), so streams melt into each other; the skin bends and tints what is behind it.
 */
export const WET_F = `${HEAD}${PAGE}${SHAPES}${WAVES}
uniform sampler2D uScene; uniform vec4 uGlassAt; uniform vec2 uTilt; uniform vec4 uRun; uniform float uDeep, uSwell, uLevelIn, uBeads, uSmall; out vec4 o; // the screen: middle, half size; its lean; streams: how far the heads and the tails have fallen, their width
float melt(float a, float b, float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float hash(float i){ return fract(sin(i*91.7+3.1)*43758.5453); }
float water(vec2 p){
    float d=sea(p.x,0.)-p.y; vec2 q=p-uGlassAt.xy; vec2 l=vec2(q.x*uTilt.x+q.y*uTilt.y,-q.x*uTilt.y+q.y*uTilt.x);
    if(uSwell>0.){ // what is in the phone grows heavy at its foot, bulges over the edge and hangs there
        float down=smoothstep(uLevelIn-10.,uGlassAt.y+uGlassAt.w*.9,p.y), grow=uRun.w*(.10+down*down*1.15*uSwell)*(1.+.10*sin(p.y*.017-uT*1.6)); float s=box(l,uGlassAt.zw+grow,uGlassAt.z*.30+max(grow,0.)), top=uLevelIn+wave(p.x,0.)*.8-p.y; d=melt(d,max(s,top),34.); }
    float w=uGlassAt.z*1.35; if(uRun.x>0.&&abs(p.x-uGlassAt.x)<w+90.&&p.y>uGlassAt.y){
        for(int i=0;i<7;i++){ float f=float(i), h=hash(f), a=(f-3.+(hash(f+13.)-.5)*.75)/3.3, low=.5+.5*a*sign(uTilt.y+.0001), late=h*.16+(1.-low)*.26; vec2 lip=uGlassAt.xy+vec2(a*uGlassAt.z*uTilt.x-uGlassAt.w*uTilt.y,a*uGlassAt.z*uTilt.y+uGlassAt.w*uTilt.x); // the lower corner runs first, and runs fullest
            float t1=max(uRun.x-late,0.), t2=max(uRun.y-low*.22-h*.05,0.), head=lip.y+t1*t1*uRes.y*1.5, tail=lip.y-40.+t2*t2*uRes.y*1.7; if(head<=lip.y+1.||tail>=uRes.y+60.) continue;
            float y=p.y, fall=clamp((y-lip.y)/uRes.y,0.,1.), wd=uRun.z*(.30+.55*h+.75*low*low)*mix(1.9,.62,smoothstep(0.,.16,fall))*(1.+.16*sin(y*.016-uT*7.5+f*2.3)+.08*sin(y*.041-uT*11.+f*5.)); wd+=uRun.z*.50*exp(-pow((y-head+16.)/24.,2.)); wd*=smoothstep(-20.,70.,y-tail);
            float cx=lip.x+sin(y*.009-uT*1.7+f*1.9)*4.*smoothstep(0.,.3,fall)-a*fall*20.; wd*=mix(.45,1.,smoothstep(-20.,190.,y-tail)); float s=length(vec2(p.x-cx,max(y-head+wd,0.)*.86))-wd; s=max(s,tail-y); d=melt(d,s,30.); } // each stream ends in a round, heavy drop
        if(uRun.x>.22&&uRun.y<.75) for(int i=0;i<10;i++){ float f=float(i)+20., h=hash(f), k=fract(uT*(.62+.35*hash(f+7.))+h), out1=hash(f+3.)*2.-1.; vec2 at=vec2(uGlassAt.x-uGlassAt.w*uTilt.y+out1*w*(.75+k*.55),uGlassAt.y+uGlassAt.w*.96+(k*k-.10*k*(1.-abs(out1)))*uRes.y*.8); float rr=uRun.z*(.14+.26*hash(f+5.))*smoothstep(0.,.10,k); d=melt(d,length((p-at)*vec2(1.,.78))-rr,12.); }
    }
    if(uBeads>0.){ for(int i=0;i<11;i++){ float f=float(i)+50.; vec2 at=vec2(hash(f)*2.-1.,hash(f+9.)*2.-1.)*(uGlassAt.zw+6.); at.y+=fract(uT*.02*hash(f+2.)+hash(f+4.))*46.; float rr=(3.4+7.5*hash(f+1.)*hash(f+6.))*uSmall; d=min(d,(length((l-at)*vec2(1.,.86+.1*hash(f)))-rr*uBeads)); } }
    return d; }
void main(){
    vec2 p=page(); float d=water(p); vec2 uv=vec2(p.x,uRes.y-p.y)/uRes; if(d>1.2){ o=texture(uScene,uv); return; }
    vec2 g=vec2(dFdx(d),-dFdy(d))*uDpr; g/=max(length(g),1e-3); float deepIn=smoothstep(0.,26.,-d), edge=1.-deepIn; float bend=edge*edge; vec3 m=normalize(vec3(g*bend*1.35,1.));
    float under=p.y-sea(p.x,0.); float open=smoothstep(8.,60.,under); // far under the surface there is no skin left to bend the light
    vec2 off=-g*bend*mix(9.,20.,step(0.,p.y-sea(p.x,0.)-4.))+vec2(sin(p.y*.03+uT*1.3),cos(p.x*.026+uT*1.1))*2.2*open; vec3 c=texture(uScene,uv+vec2(off.x,-off.y)/uRes).rgb;
    float clear=1.-smoothstep(.35,.95,uDeep), come=uRun.x>0.?1.:smoothstep(0.,.45,uSwell); vec3 thin=vec3(.30,.70,.99), full=vec3(.078,.573,.941); float thick=smoothstep(0.,13.,-d), a=mix(.58,mix(.90,.74,open),thick)*clear; c=mix(c,mix(thin,full,thick),a);
    vec3 L=normalize(vec3(-.52,-.62,.60)); float sp=pow(max(dot(m,normalize(L+vec3(0.,0.,1.))),0.),70.)*bend; float rim=max(dot(g,L.xy),0.);
    c+=clear*(vec3(1.)*sp*1.1+vec3(.75,.92,1.)*smoothstep(7.,1.5,abs(-d-5.))*rim*.55); c*=1.-clear*.26*smoothstep(9.,0.,-d)*max(-dot(g,L.xy),0.);
    c+=clear*vec3(.55,.85,1.)*.35*smoothstep(3.4,1.,abs(under-2.))*step(-8.,under); // the bright line where air meets water
    o=vec4(mix(texture(uScene,uv).rgb,c,smoothstep(.8,-.8,d)*max(come,step(0.,under))),1.); }`;
