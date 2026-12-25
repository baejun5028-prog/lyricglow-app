// 모션 아트워크: 앨범 커버 한 장을 화면 전체에서 움직이는 장면으로 만든다.
// 밝기와 위치로 어림한 깊이로 앞뒤를 나눠 카메라가 돌고, 곡마다 물결, 빛줄기, 파동, 비단, 유리 가운데 하나가 얹힌다
const makeMO = () => {
  const cv = document.getElementById('motion'), g = cv.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: false });
  if (!g) return { ok: false, set() {}, draw() {}, size() {} };
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;uniform vec2 r,cam,tilt;uniform float t,s,hit,lv,hk,kind,dim,ring,mixv,gain,haze;uniform sampler2D a,b;uniform vec3 c1,c2;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.55+ns(p*2.03+7.1)*.3+ns(p*4.1+3.7)*.15;}
vec2 mir(vec2 u){return 1.-abs(1.-mod(u,2.));}
vec3 tx(vec2 u,float bias){vec2 m=mir(u);m.y=1.-m.y;return mix(texture2D(b,m,bias).rgb,texture2D(a,m,bias).rgb,mixv);}
vec3 soft(vec2 u,float k){float e=.012*k;return (tx(u,k)+tx(u+vec2(e,e*.4),k)+tx(u+vec2(-e*.4,e),k)+tx(u+vec2(-e,-e*.4),k)+tx(u+vec2(e*.4,-e),k))*.2;}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){
 vec2 p=(gl_FragCoord.xy-.5*r)/r.y;float rad=length(p);
 float roll=sin(t*.11)*.012;p=mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*p;
 vec2 u=p/(s*(1.+hit*.035+hk*.05))+.5+cam;
 float d=lum(tx(u,4.5))*.45+.65*(1.-smoothstep(.05,.62,length(u-.5)));
 u-=(d-.45)*tilt;                                   // 깊이에 따라 다르게 밀린다
 float far=1.-smoothstep(.25,.75,d),shine=0.;vec2 ca=vec2(.0012+hit*.004,0.);vec3 add=vec3(0.);
 if(kind<.5){                                       // 물결: 배경은 액체처럼 흐르고 주인공은 거의 그대로
  vec2 q=vec2(fb(u*3.+vec2(t*.13,-t*.09)),fb(u*3.+vec2(5.2-t*.1,t*.12)));vec2 w=vec2(fb(u*2.6+q*1.8+t*.07),fb(u*2.6-q*1.8+9.-t*.06))-.5;u+=w*(.016+.085*far)*(1.+lv*.6+hit);shine=max(0.,w.x-w.y)*far*.5;
 }else if(kind<1.5){                                // 빛줄기: 그림의 밝은 곳에서 빛이 새어 나온다
  vec2 L=vec2(.5+sin(t*.17)*.38,.78+sin(t*.13)*.12),k=(L-u)*.055;vec2 z=u;float f=1.;for(int i=0;i<12;i++){z+=k;vec3 c=tx(z,3.);add+=c*smoothstep(.42,.95,lum(c))*f;f*=.9;}add*=.11*(.75+lv*.7+hit*1.2);u+=(vec2(ns(u*4.+t*.2),ns(u*4.+9.-t*.2))-.5)*.02*far;
 }else if(kind<2.5){                                // 파동: 비트마다 가운데에서 고리가 퍼진다
  float R=ring*.95,x=rad-R,e=exp(-x*x*90.)*exp(-ring*1.5);vec2 n=normalize(p+1e-4);u+=n*e*sin(x*38.)*.05;ca+=n*e*.012;add+=mix(c1,c2,.5)*e*.28;u+=vec2(sin(u.y*7.+t*.6),cos(u.x*6.-t*.5))*.006*(1.+far*2.);
 }else if(kind<3.5){                                // 비단: 천에 인쇄한 듯 주름이 지나간다
  float f=u.x*5.+sin(u.y*3.1+t*.35)*1.3+t*.55,k=sin(f)+.45*sin(f*2.1+u.y*4.-t*.4),n=cos(f)+.9*cos(f*2.1+u.y*4.-t*.4);u+=vec2(n*.011,k*.007)*(1.+lv*.8+hit)*(.45+far);shine=n*.13*(.5+far*.7);
 }else{                                             // 유리: 세로 골이 진 유리판이 천천히 가로질러 간다
  float c=sin(t*.16)*.75,band=smoothstep(.3,.22,abs(p.x-c+p.y*.25)),g=fract((p.x+p.y*.25)*17.)-.5;u.x+=band*g*(.085+hit*.05);ca.x+=band*.007;shine=band*(pow(abs(g)*2.,6.)*.2-.03);u+=(vec2(ns(u*3.+t*.15),ns(u*3.+4.-t*.15))-.5)*.022*far;
 }
 vec2 o=max(abs(u-.5)-.5,0.);float out1=smoothstep(0.,.34,max(o.x,o.y))*4.6;
 vec3 c;if(out1>.6)c=soft(u,out1);else c=vec3(tx(u+ca,out1).r,tx(u,out1).g,tx(u-ca,out1).b);
 c*=1.-.32*smoothstep(0.,.5,max(o.x,o.y));
 c=mix(vec3(lum(c)),c,1.1+hk*.25);c*=1.+shine*1.5;c+=add;
 float sw=p.x*.9+p.y*.5-(fract(t*.045)*4.-2.);c+=c*exp(-sw*sw*14.)*.42;                      // 가끔 훑고 가는 빛
 vec3 du=vec3(0.);for(int i=0;i<3;i++){float z=float(i),k=5.+z*4.;vec2 w=p*k+vec2(t*(.12+z*.05)+sin(t*.2+z)*.6,-t*(.22+z*.1)),id=floor(w);float n=h1(id+z*17.);vec2 f=fract(w)-.5-(vec2(n,fract(n*37.))-.5)*.7;float a1=step(.8,n)*(.5+.5*sin(t*(.8+n)+n*40.));du+=mix(c1,vec3(1.),.45)*a1*smoothstep(.07+.05*(2.-z),.0,length(f))*(.16+.1*z);}c+=du*(.6+lv*.5+hit*.6);   // 떠다니는 먼지
 if(gain>1.01){vec3 k=c*gain;c=k*(1.+k/9.)/(1.+k*.35);}c+=mix(c1,c2,fb(p*1.4+vec2(t*.05,-t*.04)))*haze*(.4+.6*fb(p*2.1-t*.06))*(1.-lum(c));
 c*=1.+hit*.28+hk*.1;c*=mix(1.05,.66,dim);c*=1.-smoothstep(.45,1.1,rad)*(.45+.2*dim);
 c+=(h1(gl_FragCoord.xy+fract(t)*91.)-.5)*.035;gl_FragColor=vec4(pow(max(c,0.),vec3(1.03)),1.);}`;
  const sh = (k, s) => { const o = g.createShader(k); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(o)); return o; };
  const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.bindAttribLocation(pr, 0, 'p'); g.linkProgram(pr);
  if (!g.getProgramParameter(pr, g.LINK_STATUS)) return { ok: false, set() {}, draw() {}, size() {} };
  g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['r', 'cam', 'tilt', 't', 's', 'hit', 'lv', 'hk', 'kind', 'dim', 'ring', 'mixv', 'gain', 'haze', 'a', 'b', 'c1', 'c2'].map(n => [n, g.getUniformLocation(pr, n)]));
  const flatten = (img, n) => { const c = document.createElement('canvas'), k = Math.min(img.naturalWidth, img.naturalHeight); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: n < 99 }); x.imageSmoothingQuality = 'high'; x.drawImage(img, (img.naturalWidth - k) / 2, (img.naturalHeight - k) / 2, k, k, 0, 0, n, n); return c; };
  const make = () => { const o = g.createTexture(); g.bindTexture(g.TEXTURE_2D, o); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, 1, 1, 0, g.RGB, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0])); return o; };
  const T = [make(), make()]; let cur = 0, mixv = 1, t = 0, last = 0, ring = 9, was = 0, dim = 0, shot = 0, shotT = 0, seed = 0, now3 = { x: 0, y: 0, s: 1.14 }; const lost = { v: false };
  cv.addEventListener('webglcontextlost', () => { if (lost.v) return; lost.v = true; document.body.classList.remove('motion'); setTimeout(reviveMO, 1500); });
  // 카메라: 전체를 보여 주다가 천천히 다가가 화면을 꽉 채우고, 위아래로 훑고, 다시 물러난다
  const SHOTS = [[0, 0, 1.14], [0, .06, 1.86], [0, 0, 1.3], [.02, -.1, 1.9], [0, .02, 1.16], [-.02, .12, 2.05]];
  return {
    ok: true, get lost() { return lost.v; },
    size(lite) { const k = Math.min(1, (lite ? 720 : 1440) / innerWidth) * Math.min(1, devicePixelRatio || 1); cv.width = Math.round(innerWidth * k); cv.height = Math.round(innerHeight * k); g.viewport(0, 0, cv.width, cv.height); },
    set(img, h, same) { // same: 같은 표지를 더 선명한 것으로 바꿀 때
      cur ^= 1; g.bindTexture(g.TEXTURE_2D, T[cur]); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, flatten(img, 1024)); g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); mixv = 0;
      if (!same) { seed = h; shot = 0; shotT = 0; now3 = { x: 0, y: 0, s: 2.3 }; }
    },
    // 두 그림이 같은 표지인지: 작게 줄여 색을 견준다
    alike(a, b) { const px = i => flatten(i, 12).getContext('2d').getImageData(0, 0, 12, 12).data, x = px(a), y = px(b); let e = 0; for (let i = 0; i < x.length; i++) if (i % 4 < 3) e += Math.abs(x[i] - y[i]); return e / 432 < 16; },
    draw(now, o) {
      const dt = Math.min(.1, (now - last) / 1000); last = now; if (lost.v) return;
      t += dt * (o.play ? 1 + o.lv * .9 + o.hk * .5 : .25); mixv = Math.min(1, mixv + dt * 1.6); ring += dt; if (o.hit > .3 && was <= .3 && ring > .35) ring = 0; was = o.hit;
      dim += ((o.dim ? 1 : 0) - dim) * Math.min(1, dt * 1.6); shotT += dt * (o.play ? 1 : 0); if (shotT > 9.5) { shotT = 0; shot++; }
      const S1 = SHOTS[(shot ? shot + (seed >>> 7) % 3 : 0) % SHOTS.length], k = Math.min(1, dt * .42), dr = shotT * .004;
      now3.x += (S1[0] - now3.x) * k; now3.y += (S1[1] - now3.y) * k; now3.s += (S1[2] + dr * 4 - now3.s) * k;
      g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, T[cur]); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, T[cur ^ 1]); g.uniform1i(U.a, 0); g.uniform1i(U.b, 1);
      g.uniform2f(U.r, cv.width, cv.height); g.uniform2f(U.cam, now3.x, now3.y); g.uniform2f(U.tilt, Math.sin(t * .42) * .05, Math.cos(t * .33) * .032);
      for (const [n, v] of [['t', t], ['s', now3.s], ['hit', o.hit], ['lv', o.lv], ['hk', o.hk], ['kind', (seed >>> 5) % 5], ['dim', dim], ['ring', Math.min(ring, 9)], ['mixv', mixv], ['gain', o.gain || 1], ['haze', o.haze || 0]]) g.uniform1f(U[n], v);
      g.uniform3fv(U.c1, o.c[0]); g.uniform3fv(U.c2, o.c[1]); g.drawArrays(g.TRIANGLES, 0, 3); g.activeTexture(g.TEXTURE0);
    },
  };
};
let MO = makeMO(), revived = 0;
// 그래픽이 끊기면(절전, 드라이버 재시작, 다른 게임) 새 화면을 만들어 이어서 움직인다. 계속 끊기면 그림만 깐다
function reviveMO() {
  if (++revived > 6) return; const old = document.getElementById('motion'), cv = old.cloneNode(); old.replaceWith(cv);
  MO = makeMO(); if (!MO.ok) return; dispatchEvent(new Event('motionback')); setTimeout(() => { revived = Math.max(0, revived - 1); }, 600000);
}
