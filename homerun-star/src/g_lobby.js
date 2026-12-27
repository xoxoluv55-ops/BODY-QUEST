/* ───────── 10-1. 라이브 로비 ─────────
   시안에서 누끼로 분리한 레이어(배경 / 몸 / 묶은 머리 / 빛 / 입자)를 WebGL로 각각 변형.
   모든 주기 운동은 10초의 정수배 주파수라 반복 지점이 보이지 않음. 얼굴은 통째로만 움직이고 눈꺼풀만 따로 변형 */
const Lobby = {
  W: 1672, H: 941, LOOP: 10, t: 0, px: 0, py: 0, tx: 0, ty: 0, blink: 0, next: 2.4, seq: [], ok: false,
  async init() {
    const L = n => new Promise((res, rej) => { const i = new Image(); i.onload = () => { const t = new THREE.Texture(i); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = MOB; t.magFilter = THREE.LinearFilter; t.minFilter = MOB ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.needsUpdate = true; res(t); }; i.onerror = rej; i.src = ART[n]; });
    const [bg, body, hair, map] = await Promise.all(['bg', 'body', 'hair', 'map'].map(L)), U = this.u = { p: { value: 0 }, t: { value: 0 }, map: { value: map }, blink: { value: 0 }, amp: { value: REDUCED ? .15 : 1 }, breath: { value: 0 } };
    const S = this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(0, 1, 0, -1, -10, 10);
    const VS = 'varying vec2 q;uniform vec4 box;void main(){q=box.xy+vec2(uv.x,1.-uv.y)*box.zw;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', G = 'precision highp float;varying vec2 q;uniform float p,t,blink,amp,breath;uniform sampler2D tex,map;uniform vec4 box;\n#define S(a,b,x) smoothstep(a,b,x)\nvec3 M(vec2 a){return texture2D(map,vec2(a.x/1672.,1.-a.y/941.)).rgb;}vec4 T(vec2 a){vec2 v=(a-box.xy)/box.zw;return texture2D(tex,vec2(v.x,1.-v.y)' + (MOB ? ',-.6' : '') + ');}\nvec2 head(vec2 a){float r=.0016*sin(p+.4);vec2 c=a-vec2(1120.,480.);return vec2(.9*sin(p+1.)-c.y*r,-1.7*breath+.5*sin(2.*p)+c.x*r);}\n';
    const layer = (tex, b, z, fs, blend) => { const g = new THREE.PlaneGeometry(b[2], b[3]).translate(b[0] + b[2] / 2, -b[1] - b[3] / 2, 0), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, tex: { value: tex }, box: { value: new THREE.Vector4(...b) } }, vertexShader: VS, fragmentShader: G + fs, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: blend ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor })); m.renderOrder = z; m.userData.k = z === 0 ? 2 : z === 4 ? 4 : 1; m.frustumCulled = false; const o = new THREE.Group(); o.add(m); S.add(o); return o; };
    // 배경: 전광판, 조명탑, 하늘, 관중석 반짝임
    this.bg = layer(bg, [0, 0, 1672, 941], 0, `float h(vec2 a){return fract(sin(dot(a,vec2(12.98,78.23)))*43758.5);}
      void main(){vec2 a=q;float sky=S(330.,60.,a.y)*S(1150.,1300.,a.x);a+=sky*amp*vec2(3.*sin(p+a.y*.02),1.2*sin(2.*p+a.x*.012));vec3 c=T(a).rgb;
      vec2 j=(q-vec2(682.,275.));j=vec2(j.x*.98-j.y*.2,j.y-j.x*.36);float J=S(100.,88.,abs(j.x))*S(74.,64.,abs(j.y));float sw=exp(-pow((j.x+j.y*.5-170.*sin(p))/26.,2.));c*=1.+J*(.16*sin(2.*p)+.07*sin(7.*p)+.5*sw);c+=J*vec3(.03,.05,.12)*(.5+.5*sin(3.*p+j.y*.12));c*=1.-J*.05*step(.5,fract(q.y*.25));
      float sg=S(150.,140.,abs(q.x-735.))*S(34.,26.,abs(q.y-150.-(q.x-735.)*.42));c*=1.+sg*.22*sin(4.*p+q.x*.03);
      float fl=exp(-length((q-vec2(1622.,346.))*vec2(1.,1.6))/70.);c+=fl*vec3(.30,.27,.22)*(.5+.5*sin(2.*p+1.))*.6;float f2=exp(-length(q-vec2(560.,20.))/130.);c+=f2*vec3(.42,.36,.28)*(.35+.25*sin(p*3.)+.1*sin(8.*p));
      float cr=S(570.,620.,q.y)*S(1330.,1400.,q.x)+S(380.,430.,q.y)*S(650.,700.,q.x)*S(860.,800.,q.x);vec2 g=floor(q/5.);float r=h(g);float tw=pow(max(0.,sin(p*(1.+floor(r*5.))+r*60.)),24.)*step(.93,h(g+7.));vec2 e=fract(q/5.)-.5;c+=cr*tw*exp(-dot(e,e)*14.)*vec3(1.,.94,.8)*.9;
      gl_FragColor=vec4(c,1.);}`);
    // 몸: 호흡, 소매·옷깃, 방망이, 앞머리, 눈꺼풀, 역광
    this.body = layer(body, [560, 0, 1112, 941], 2, `
      float R(vec2 a,vec2 c,vec2 r){vec2 d=(a-c)/r;return exp(-dot(d,d));}
      vec4 eye(vec2 a,vec4 o,vec2 c,float ang,float w,float u,float l,vec3 lid){float s=sin(ang),k=cos(ang);vec2 d=a-c;vec2 e=vec2(d.x*k+d.y*s,-(-d.x*s+d.y*k));float n=e.x/w;if(abs(n)>1.||blink<.01)return o;float g=1.-n*n,up=u*pow(g,.62),lo=-l*g,ed=mix(up,lo,blink);float in1=S(up+1.5,up-1.,e.y)*S(ed-1.4,ed+1.,e.y)*S(1.,.9,abs(n));
        vec2 b=vec2(e.x,up+(e.y-ed));vec2 back=c+vec2(b.x*k+b.y*s,b.x*s-b.y*k);float ls=S(7.5,3.,e.y-ed);vec3 sk=lid*(1.-.16*S(up*.2,up,e.y))*(1.-.10*n*n);vec3 lash=T(back).rgb;return vec4(mix(o.rgb,mix(sk,min(lash,sk),ls),in1),o.a);}
      void main(){vec2 a=q;float hd=1.-S(400.,560.,q.y+max(0.,abs(q.x-1080.)-170.)*.9);float ch=R(q,vec2(1080.,600.),vec2(330.,270.))*(1.-hd);vec2 d=head(q)*hd;
        d+=ch*vec2((q.x-1090.)/300.*1.5*breath,-2.6*breath);
        float sl=R(q,vec2(800.,640.),vec2(95.,120.));d+=amp*sl*vec2(2.3*sin(2.*p-q.y*.035)+1.1*sin(5.*p+q.x*.05),1.7*sin(3.*p+q.x*.04));
        float co=R(q,vec2(1225.,430.),vec2(60.,110.));d+=amp*co*vec2(1.2*sin(3.*p-q.y*.04),.8*sin(4.*p+q.x*.05));float sd=R(q,vec2(1368.,640.),vec2(34.,130.));d+=amp*sd*vec2(1.7*sin(4.*p-q.y*.05),.4*sin(3.*p));
        vec2 v=vec2(-.49,.87);float bt=S(-20.,250.,dot(q-vec2(1000.,590.),v))*S(1120.,1030.,q.x+max(0.,q.y-800.)*.5);d+=bt*vec2(1.5*sin(p+.6)+.5*sin(3.*p),-2.2*sin(3.*p-.9)*.7+1.1*sin(p));
        vec3 m=M(q-d);float gu=.62+.38*sin(p-.5)+.18*sin(3.*p+1.);d+=amp*gu*m.r*vec2(3.2*sin(3.*p-q.x*.02+q.y*.035)+1.9*sin(7.*p+q.y*.06),4.6*sin(2.*p+q.x*.026)+2.2*sin(5.*p-q.x*.045+q.y*.03));
        a=q-d;vec4 c=T(a);if(c.a>.9){c=eye(a,c,vec2(959.5,307.),.14,33.,19.5,12.5,vec3(.50,.355,.325));c=eye(a,c,vec2(1098.,286.),-.37,43.,23.,12.5,vec3(.60,.425,.385));}
        m=M(a);float L=S(1300.,900.,a.x);vec3 rc=mix(vec3(.62,.72,1.),vec3(1.,.80,.52),L);float w=.30+.17*sin(p+a.y*.004)+.10*sin(3.*p-a.x*.006);c.rgb+=rc*m.g*w*c.a*.75;
        vec2 bv=vec2(-.908,.419);vec2 b=a-vec2(905.,800.);float al=dot(b,bv),ac=dot(b,vec2(.419,.908));float ib=S(-10.,30.,al)*S(72.,48.,abs(ac-10.));float g=exp(-pow((al-(-120.+640.*fract(p/6.28318*1.+.35)))/22.,2.));c.rgb+=ib*c.a*g*vec3(1.,.9,.72)*.55*S(.15,.6,max(c.r,c.g));
        gl_FragColor=c;}`);
    // 묶은 머리: 끝으로 갈수록 크게, 굵은 머리 다발과 잔머리가 서로 다른 속도로
    this.hair = layer(hair, [1200, 100, 400, 540], 3, `void main(){float r=length(q-vec2(1238.,238.));float w=pow(S(14.,350.,r),1.12);vec3 m=M(q);float gu=.66+.34*sin(p-.5)+.16*sin(3.*p+1.);vec2 d=head(q)*(1.-.4*w);
        d+=amp*gu*w*(vec2(.36,.93)*(9.*sin(2.*p-r*.011)+4.*sin(5.*p-r*.019+.7))+vec2(.93,-.36)*(3.2*sin(3.*p-r*.014)));
        d+=amp*gu*w*m.b*(vec2(.2,.98)*(6.*sin(4.*p+q.x*.024-q.y*.017)+2.6*sin(9.*p+q.y*.035))+vec2(.98,-.2)*(4.*sin(3.*p-q.y*.026+1.3)));
        vec2 a=q-d;vec4 c=T(a);m=M(a);c.rgb+=mix(vec3(.75,.78,1.),vec3(1.,.78,.5),.7)*m.g*c.a*(.22+.16*sin(2.*p-r*.012))*.8;if(a.x<1201.||a.y<101.||a.x>1599.||a.y>639.)c=vec4(0.);gl_FragColor=c;}`);
    // 빛줄기: 캐릭터 위에 얹는 독립 레이어
    this.ray = layer(bg, [0, 0, 1672, 941], 4, `void main(){vec2 d=q-vec2(545.,-60.);float a=atan(d.x,d.y),r=length(d);float n=.5+.22*sin(a*19.+sin(p)*.9)+.16*sin(a*41.-sin(p+1.)*1.3)+.12*sin(a*73.+sin(2.*p));n=pow(clamp(n,0.,1.),2.6);float f=exp(-r/620.)*S(0.,120.,r);gl_FragColor=vec4(vec3(1.,.88,.70)*n*f*(.30+.08*sin(2.*p)),0.);}`, true);
    // 입자: 멀리 있는 먼지, 가까운 금빛 조각
    const pts = (N, z, big) => { const g = new THREE.BufferGeometry(), a = new Float32Array(N * 3), b = new Float32Array(N * 4); for (let i = 0; i < N; i++) { a.set([rnd(-60, 1732), rnd(-40, 980), 0], i * 3); b.set([Math.random(), big ? rnd(12, 30) : Math.random() ** 3 * 9 + 2.2, rnd(.5, 1), rnd(6.283)], i * 4); } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('k', new THREE.BufferAttribute(b, 4)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...U, sc: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: `attribute vec4 k;uniform float t,p,sc;varying vec2 v;varying float r;void main(){float sp=${big ? '62.' : '20.'}*k.z;float x=mod(position.x+60.+t*sp,1792.)-60.;float y=mod(position.y+40.+t*sp*(k.x-.62)*.5,1020.)-40.;y+=14.*sin(t*(.5+k.x)+k.w)+5.*sin(t*1.7+k.w*2.);v=vec2(.35+.65*pow(.5+.5*sin(t*(1.+k.x*2.)+k.w),2.),k.y);v.x*=smoothstep(120.,230.,length((vec2(x,y)-vec2(1040.,330.))*vec2(1.,.85)));r=k.w+t*(.6+k.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(x,-y,0.,1.);gl_PointSize=k.y*sc;}`,
      fragmentShader: big ? 'varying vec2 v;varying float r;void main(){vec2 c=gl_PointCoord-.5;float s=sin(r),k=cos(r);c=vec2(c.x*k-c.y*s,(c.x*s+c.y*k)/(.25+.75*abs(cos(r*1.7))));float d=abs(c.x)*1.5+abs(c.y)*2.3;float a=smoothstep(.55,.12,d);gl_FragColor=vec4(vec3(1.,.80,.50)*a*v.x*.62,0.);}' : 'varying vec2 v;varying float r;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.);gl_FragColor=vec4(vec3(1.,.86,.62)*a*v.x*.85,0.);}' })); m.renderOrder = z; m.frustumCulled = false; const o = new THREE.Group(); o.add(m); S.add(o); return o; };
    const lite = Math.min(innerWidth, innerHeight) < 560; this.dust = pts(lite ? 55 : 110, 1, false); this.fleck = pts(lite ? 9 : 16, 5, true); this.ok = true;
    addEventListener('pointermove', e => { this.tx = e.clientX / innerWidth * 2 - 1; this.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true }); addEventListener('pointerleave', () => { this.tx = this.ty = 0; });
  },
  /* 화면 비율별 배치: 가로는 꽉 채우고 인물은 오른쪽, 세로는 인물을 위쪽에 */
  fit() { const w = innerWidth, h = innerHeight, port = w < h || w < 760 && h > 560; let s, x, y = 0; if (port) { s = Math.max(w / 1672, Math.min(w / 740, h * .6 / 941)); x = clamp(1085 - w / s / 2, 0, 1672 - w / s); } else { s = Math.max(w / 1672, h / 941); x = (1672 - w / s) * .72; y = (941 - h / s) * .12; } const c = this.cam; c.left = x; c.right = x + w / s; c.top = -y; c.bottom = -y - h / s; c.updateProjectionMatrix(); this.s = s; },
  update(dt) {
    this.t += dt; const t = this.t, p = (t % this.LOOP) / this.LOOP * Math.PI * 2, u = this.u, A = u.amp.value; u.t.value = t; u.p.value = p; u.breath.value = A * (.5 - .5 * Math.cos(3 * p + .35 * Math.sin(3 * p)));
    // 눈 깜빡임: 불규칙한 간격, 가끔 두 번 연속
    if ((this.next -= dt) < 0) { this.seq = Math.random() < .2 ? [0, .27] : [0]; this.bt = 0; this.next = rnd(2.2, 5.8); } if (this.seq.length) { this.bt += dt; let b = 0; for (const s of this.seq) { const k = this.bt - s; if (k > 0 && k < .2) b = Math.max(b, k < .07 ? smooth(k / .07) : k < .095 ? 1 : 1 - smooth((k - .095) / .105)); } this.blink = b; if (this.bt > .55) this.seq = []; } u.blink.value = this.blink;
    const e = 1 - Math.exp(-dt * 2.2); this.px += (this.tx - this.px) * e; this.py += (this.ty - this.py) * e; const X = (this.px + .35 * Math.sin(p)) * A, Y = (this.py + .3 * Math.sin(p + 1.3)) * A;
    const put = (o, k, z) => { o.scale.set(z, z, 1); o.position.set(1050 * (1 - z) - X * k, -430 * (1 - z) + Y * k * .55, 0); }, d = .003 * Math.sin(p) * A; put(this.bg, 4, 1.03 + d); put(this.dust, 9, 1.03); put(this.body, 10, 1.038 + d * 1.8); put(this.hair, 11, 1.038 + d * 1.8); put(this.ray, 6, 1.05); put(this.fleck, 30, 1.05);
    this.fit(); const sc = this.s * renderer.getPixelRatio(); this.dust.children[0].material.uniforms.sc.value = this.fleck.children[0].material.uniforms.sc.value = sc;
  },
  /* 휴대폰은 한 프레임 걸러 그림 (느린 움직임이라 티가 나지 않음) */
  render(dt) { if (MOB) { if (this.odd = !this.odd) { this.hd = dt; return; } dt += this.hd || 0; } this.update(dt); MOB ? Fast.draw(this.scene, this.cam, dt, .6) : renderer.render(this.scene, this.cam); }
};
