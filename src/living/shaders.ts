/* Uma gravura viva: a digitalização de 1909 é "impressa" por cores e, a
   seguir, ou dá lugar ao seu filme ou mexe só na luz, na água e no vento. */

export const VERT = `#version 300 es
in vec2 q;
uniform vec4 uRect;      // x y w h, em unidades da carta
uniform vec3 uCam;       // centro x, centro y, escala
uniform vec2 uView;      // tela em píxeis
uniform vec2 uMid;       // centro da zona visível, em píxeis
out vec2 vP;
void main(){
  vec2 p = uRect.xy + q*uRect.zw;
  vP = p;
  vec2 s = uMid + (p-uCam.xy)*uCam.z;
  gl_Position = vec4(s.x/uView.x*2.-1., 1.-s.y/uView.y*2., 0., 1.);
}`;

export const FRAG = `#version 300 es
precision highp float;
in vec2 vP;
uniform sampler2D uTex, uMap, uFilm;
uniform int uMode;       // 0 gravura  1 papel
uniform float uT, uInk, uMix, uFlash, uBoil;
uniform vec4 uSpin;      // centro, raio e ângulo da roda
uniform vec3 uWind;      // força, velocidade, vertical
uniform vec4 uFlow;      // dx, dy, velocidade, ondulação
uniform vec4 uLight;     // força, velocidade, tremor, calor
out vec4 o;

float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }

vec3 paper(vec2 p){
  float g = n(p*.9)*.5 + n(p*.23)*.3 + n(p*.03)*.2;
  return vec3(.918,.862,.757)*(.955+.075*g);
}
/* litografia: primeiro o traço, depois o amarelo, o azul e o vermelho */
vec3 printed(vec3 c, vec2 p){
  if(uInk>=1.) return c;
  float lum = dot(c,vec3(.3,.59,.11));
  float k = 1.-smoothstep(.26,.52,lum);
  float e = n(p*.012)*.7+n(p*.05)*.3;
  float u = uInk;
  float line = smoothstep(0.,.07, u - (p.y/1200.*.26 + e*.12));
  float y = smoothstep(0.,.10, u - (.36 + e*.22));
  float b = smoothstep(0.,.10, u - (.50 + e*.22));
  float r = smoothstep(0.,.10, u - (.64 + e*.22));
  float wy = clamp((min(c.r,c.g)-c.b)*2.5,0.,1.);
  float wb = clamp((c.b-c.r)*4.+.0,0.,1.)+clamp((c.g-c.r)*3.,0.,1.);
  float wr = clamp((c.r-c.g)*3.,0.,1.);
  float s = wy+wb+wr+.15;
  float v = (wy*y+wb*b+wr*r+.15*y)/s;
  vec3 pp = paper(p);
  vec3 ink = mix(pp, min(c,vec3(.2,.18,.15)+c*.3), k*line);
  return mix(ink, c, v);
}
vec2 boil(vec2 p){ // o traço respira: um desenho novo, oito vezes por segundo
  float s = floor(uT*8.)*7.31;
  return (vec2(n(p*.022+s),n(p*.022+s+31.7))-.5)*2.1;
}
/* A Roda da Fortuna gira dentro do seu próprio aro. */
vec2 turned(vec2 p){
  vec2 r = p-uSpin.xy;
  if(uSpin.z<=0. || dot(r,r)>uSpin.z*uSpin.z) return p;
  float c=cos(uSpin.w), n=sin(uSpin.w);
  return uSpin.xy+vec2(c*r.x+n*r.y, c*r.y-n*r.x);
}
void main(){
  if(uMode==1){ o=vec4(paper(vP),1.); return; }
  vec2 d = boil(vP)*uBoil;
  vec2 sz=vec2(800.,1200.);
  vec2 q=turned(vP);
  vec3 m = texture(uMap,vP/sz).rgb;
  float w = m.r*uWind.x;
  d.x += w*(sin(uT*uWind.y+vP.x*.011+vP.y*.006)+.45*sin(uT*uWind.y*1.9+vP.y*.021+vP.x*.03));
  d.y += w*uWind.z*sin(uT*uWind.y*1.3+vP.x*.02);
  vec3 c;
  if(m.g>.01){
    vec2 rip = vec2(sin(vP.y*.075-uT*3.1)+.5*sin(vP.y*.19+uT*4.3), .5*sin(vP.x*.05+uT*2.))*uFlow.w*m.g;
    float f1=fract(uT*uFlow.z), f2=fract(uT*uFlow.z+.5);
    vec3 a=texture(uTex,(q+d+rip-uFlow.xy*(f1-.5)*m.g)/sz).rgb;
    vec3 b=texture(uTex,(q+d+rip-uFlow.xy*(f2-.5)*m.g)/sz).rgb;
    c=mix(a,b,abs(f1-.5)*2.);
  } else c=texture(uTex,(q+d)/sz).rgb;
  if(uLight.x>0.){
    float p=.5+.5*sin(uT*uLight.y+vP.x*.004);
    p=mix(p,h(vec2(floor(uT*10.),3.)),uLight.z);
    vec3 l=mix(vec3(1.),vec3(1.,.86,.5),uLight.w);
    c+= (l*c*.55+l*.10)*m.b*p*uLight.x;
  }
  if(uMix>0.) c=mix(c,texture(uFilm,vP/sz).rgb,uMix);
  c=printed(c,vP);
  c=mix(c,vec3(1.,.97,.86),uFlash);
  o=vec4(c,1.);
}`;
