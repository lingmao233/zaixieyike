#version 300 es
// The same surface model as surface.c, shaded at full resolution on the GPU.
// Only the three 216x216 fields and the cell states change on a drag.
precision highp float;
precision highp int;
uniform highp sampler2D art, base, inside, fields;
uniform highp usampler2D fracture, states;
uniform int flags, id, opened;
uniform float snow, time, wetBoost, dentDepth, minCover, glint;
uniform vec3 filling;
out vec4 result;

const int EGG=1, BAR=2, NUT=4, SNOW=8, POTATO=16, BREAD=32, CAMERA=64,
          BOBA=128, LOTUS=256, HARD=512, INNER=1024, TRANSLUCENT=2048, JELLY=4096;
bool has(int bit) { return (flags & bit)!=0; }
float sat(float x) { return clamp(x,0.,1.); }
float sq(float x) { return x*x; }
int stateOf(uvec4 tile) {
    int n=int(tile.x)+int(tile.y)*256;
    return int(texelFetch(states,ivec2(n&31,n>>5),0).r);
}
vec4 fieldAt(vec2 xy,float layer) {
    return texture(fields,vec2((xy.x+1.)/432.,((xy.y+1.)/432.+layer)/3.));
}
float heightAt(ivec2 k) { return texelFetch(fields,k,0).a; }
float dentAt(ivec2 k) { return texelFetch(fields,k+ivec2(0,216),0).z; }

void main(){
    ivec2 pixel=ivec2(gl_FragCoord.x,432.-gl_FragCoord.y);
    vec2 xy=vec2(pixel);
    vec4 a=texelFetch(base,pixel,0);
    if(any(lessThan(pixel,ivec2(16)))||any(greaterThanEqual(pixel,ivec2(416)))){
        result=vec4(a.rgb*a.a,a.a);
        return;
    }
    ivec2 k=pixel/2, right=ivec2(1,0), down=ivec2(0,1);
    vec4 shape=fieldAt(xy,1.);
    vec2 uv=clamp(xy+shape.xy,vec2(2.),vec2(429.));
    ivec2 pi=ivec2(uv);
    float opening=fieldAt(uv,1.).a;
    float light=1.,crack=0.;
    int cell=0;
    if(has(HARD)){
        uvec4 tile=texelFetch(fracture,pi,0);
        cell=stateOf(tile);
        float side=(float(tile.w)-96.)/400.;
        if((cell&3)==2){
            opening=1.;
            if(has(NUT)&&side<0.)opening=.12;
            if(has(BAR)&&side<-.12)opening=.24;
            if(has(EGG) && ((stateOf(texelFetch(fracture,pi-2*right,0))&3)!=2 ||
                            (stateOf(texelFetch(fracture,pi-2*down,0))&3)!=2))light=.78;
        }else if((cell&3)==1){
            crack=max(0.,1.-float(tile.z)*(.88/128.))*.34;
            light+=side*.1;
        }
    }
    vec4 fluid=fieldAt(xy,0.),detail=fieldAt(xy,2.);
    float fm=detail.z,gloss=detail.w,z=fluid.a;
    if(snow>0.){
        float amount=sat((snow*297.-length(xy-216.)+fm*180.)/46.);
        opening=max(opening,amount);
        z+=amount*(1.+.65*gloss);
    }
    float wet=sat((z+fm*min(z*3.,1.)-.042)*3.75);
    vec3 liquid=vec3(0.);
    vec2 normal=vec2(0.);
    if(wet>0.){
        vec3 pigment=filling;
        if(fluid.a>.005)pigment=mix(filling,clamp(fluid.rgb/fluid.a,0.,255.),fluid.a/z);
        vec2 slope=vec2(heightAt(k+right)-heightAt(k-right),heightAt(k+down)-heightAt(k-down));
        normal=slope*(1.36/(.38+z*.3))+gloss*vec2(.065,.092);
        float lum=sat((.85+dot(normal,vec2(.38,.44)))*inversesqrt(1.+dot(normal,normal)));
        float l4=sq(sq(lum)),l32=sq(sq(sq(l4)));
        float edge=sat((wet-.12)/.44),marble=detail.x/max(z,.01);
        float rim=max(0.,1.-abs(z-.22)*4.4)*.14*edge;
        float pin=sq(l32)*(.22+.12*marble+.08*gloss);
        float shine=(l32*.76+pin+l4*.12+rim+.08*max(0.,1.-z)+.02)*wetBoost;
        if(id==25)shine=.34+gloss*.25;
        if(id==31||id==28||id==24)shine+=.16*marble;
        shine=sat(shine+glint+(has(JELLY)?.18*gloss:0.))*edge;
        float value=.62+.4*lum+.16*marble+fm*.66+.09*gloss;
        liquid=mix(pigment*value,vec3(255,253,242),shine);
        if(wet>.05&&wet<.42)light*=1.-(wet-.05)*.22;
    }
    float relief=(dentAt(k+right)-dentAt(k-right)+dentAt(k+down)-dentAt(k-down))*1.45;
    light*=clamp(1.-shape.z*dentDepth-clamp(relief,-.22,.26)-crack,.44,1.32);
    if(any(greaterThanEqual(abs(shape.xy),vec2(.05)))){
        // Filter premultiplied colours to avoid dark seams around an alpha edge.
        a=texture(art,(uv*2.+.5)/864.);
        a.rgb/=max(a.a,1./255.);
    }
    float cover=max(opening,minCover);
    if(has(SNOW))cover=max(cover,snow);
    if(has(EGG)){
        if(a.a<.66&&opened<2&&pixel.y<282)wet*=.05;
        if(opened>1&&z>.27&&(cell&4)!=0)cover=max(cover,sat((z-.16)*2.7));
    }
    float blend=wet*(a.a>.55?cover:1.);
    if(has(BAR)&&opening<.3&&opening>0.)blend*=.2;
    if(has(LOTUS))blend=0.;
    if(has(EGG)&&opening>.6){
        float stain=texelFetch(fields,k+ivec2(0,432),0).y;
        if(stain>.04)blend=max(blend,sat(stain*2.37));
    }
    float core=has(TRANSLUCENT)?opening*.81:opening;
    ivec2 under=pi;
    if(has(INNER)&&(core>.04||blend>.04)){
        under=ivec2(clamp(uv+normal*6.5-shape.xy*.25,vec2(0.),vec2(431.)));
    }
    vec3 centre=texelFetch(inside,under,0).rgb*255.;
    float glaze=has(INNER)&&blend>.04?.34+wet*.18:1.;
    vec3 rgb=mix(mix(a.rgb*255.,centre,core)*light,mix(centre,liquid,glaze),blend);
    if(has(CAMERA)&&core>.2){
        rgb+=core*vec3(9.+9.*sin((xy.x+xy.y)*.08+time),8.*cos((xy.x-xy.y)*.07),22.);
    }
    if(has(BOBA))rgb-=vec3(7,9,6)*opening;
    if(has(EGG)&&blend>.04)rgb+=vec3(0,112,40)*max(0.,.2*gloss+.074*fm+.05)*blend;
    if(has(POTATO))rgb.rg+=sin(.18*xy.x+.26*xy.y+gloss*4.)*7.*opening;
    if(has(BREAD)&&shape.z>.1)rgb+=fm*165.*shape.z;
    float alpha=max(a.a,blend);
    result=vec4(clamp(rgb/255.,0.,1.)*alpha,alpha);
}
