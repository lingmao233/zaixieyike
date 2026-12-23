// CPU rasterizer for the squashable layer. No DOM, allocator or per-frame
// memory growth. All named fields are views of the JS simulation's own grids.
// Rebuild with scripts/build_surface.py. The Canvas JS path is the fallback.
typedef unsigned char u8;
typedef unsigned short u16;
typedef unsigned int u32;
typedef struct { u8 r, g, b, a; } Pixel;
typedef struct { float r, g, b, a; } Color;
enum { N=216, P=N*N, S=2*N, T=S*S, W=2*S, MAX_CELLS=1024 };
enum { EGG=1, BAR=2, NUT=4, SNOW=8, POTATO=16, BREAD=32, CAMERA=64,
       BOBA=128, LOTUS=256, HARD=512, INNER=1024, TRANSLUCENT=2048, JELLY=4096 };

float depth[P], mixing[P], stain[P], mixR[P], mixG[P], mixB[P], velX[P], velY[P];
float stainR[P], stainG[P], stainB[P];
float foam[P], gloss[P], stretchX[P], stretchY[P], sink[P], cut[P];
u16 cellIndexHi[T];
float jointHi[T], shineSideHi[T];
u8 state[MAX_CELLS], loose[MAX_CELLS], dirtyBlock[P];
Pixel source[W*W], inside[T], base[T], pixels[T];
float grainLut[2][65536];
// One texture upload for the changing fields. The first slice is pigment
// and depth, the second displacement, and the third the lighting inputs.
Color fields[3][P];
Pixel fracture[T];
typedef struct {
    float x,y,weight;
    int minX,maxX,minY,maxY,cx,cy,count;
} Cell;
Cell cells[MAX_CELLS];

static inline float lo(float a, float b) {return a < b ? a : b;}
static inline float hi(float a, float b) {return a > b ? a : b;}
static inline float clip(float a, float lower, float upper) {return hi(lower, lo(upper,a));}
static inline float sat(float x) {return clip(x,0,1);}
static inline u8 byte(float v) {return (u8)clip(v+.5f,0,255);}
static inline float sq(float x) {return x*x;}
static inline float lerp(float a,float b,float w) {return a+(b-a)*w;}
static inline float grid(const float *a, int k, float u, float v) {
    return lerp(lerp(a[k],a[k+1],u),lerp(a[k+N],a[k+N+1],u),v);
}

// Match the seeded material grain of art.js. Only 1x interiors and 2x shells
// use this path. The LUT is shared across all 200 toys.
void grain(u32 rs, float intensity, int shell) {
    int w=shell?W:S;
    Pixel *d=shell?source:inside;
    const float *lut=grainLut[shell];
    for(int y=0,k=0;y<w;y++){
        int row=((y>>shell)&255)<<8;
        for(int x=0;x<w;x++,k++){
            Pixel p=d[k];
            if(!p.a)continue;
            rs=1664525u*rs+1013904223u;
            float n=intensity*(rs*(1.f/4294967296.f)-.5f+lut[row|((x>>shell)&255)]);
            d[k]=(Pixel){byte(p.r+n),byte(p.g+n),byte(p.b+n*.94f),p.a};
        }
    }
}

// One pass produces fracture IDs, distance to an edge, and each cell's sprite
// rectangle. JS still chooses all seeds and controls when each cell breaks.
void tessellate(int step,int nx) {
    for(int i=0;i<nx*nx;i++){
        Cell *c=cells+i;
        c->minX=c->minY=S;
        c->maxX=c->maxY=c->cx=c->cy=c->count=0;
    }
    for(int y=0,k=0;y<S;y++){
        int row=y/step*nx;
        for(int x=0;x<S;x++,k++){
            int first=row+x/step,best=0;
            double d=1e9,next=1e9;
            for(int j=0;j<3;j++)for(int i=0;i<3;i++){
                int id=first+j*nx+i;
                double dx=(double)x-cells[id].x,dy=(double)y-cells[id].y;
                double r=dx*dx+dy*dy;
                if(r<d){next=d;d=r;best=id;}else if(r<next)next=r;
            }
            Cell *c=cells+best;
            cellIndexHi[k]=best;
            jointHi[k]=__builtin_sqrt(next)-__builtin_sqrt(d);
            shineSideHi[k]=c->weight-.96;
            // Round toward the lower bin at the two material opacity
            // thresholds (.84 and .96) so GPU and CPU agree on entire tiles.
            fracture[k]=(Pixel){best&255,best>>8,byte(jointHi[k]*128),
                                (u8)clip(shineSideHi[k]*400+96,0,255)};
            c->cx+=x;c->cy+=y;c->count++;
            if(x<c->minX)c->minX=x;
            if(y<c->minY)c->minY=y;
            if(x>c->maxX)c->maxX=x;
            c->maxY=y;
        }
    }
}

void packFields(int egg) {
    for(int k=0;k<P;k++){
        fields[0][k]=(Color){mixR[k],mixG[k],mixB[k],depth[k]};
        fields[1][k]=(Color){stretchX[k],stretchY[k],sink[k],cut[k]};
        fields[2][k]=(Color){mixing[k],stain[k],foam[k],gloss[k]};
        // Keep the one persistent wet-shell flag on the CPU. This avoids
        // reading the GPU framebuffer back each frame.
        if(egg && k>=102*N && depth[k]>.81f){
            int x=clip((k%N)*2+stretchX[k],2,429),y=clip((k/N)*2+stretchY[k],2,429);
            int pi=y*S+x,id=cellIndexHi[pi];
            if(state[id]==1 && shineSideHi[pi]<.21f)loose[id]=1;
        }
    }
}

// Static 2x artwork already resides in memory. Downsample once, without
// asking the GPU to synchronously read a second Canvas back into Javascript.
void downsample(void) {
    for(int y=0,k=0;y<S;y++)for(int x=0;x<S;x++,k++){
        const Pixel *p=source+(y*W+x)*2;
        Pixel a=p[0],b=p[1],c=p[W],d=p[W+1];
        unsigned sum=a.a+b.a+c.a+d.a;
        if(!sum){base[k]=(Pixel){0};continue;}
        float scale=1.f/sum;
        base[k]=(Pixel){
            byte((a.r*a.a+b.r*b.a+c.r*c.a+d.r*d.a)*scale),
            byte((a.g*a.a+b.g*b.a+c.g*c.a+d.g*d.a)*scale),
            byte((a.b*a.a+b.b*b.a+c.b*c.a+d.b*d.a)*scale),
            (sum+2)/4
        };
    }
}

// Restore colour retained in thin films of filling between liquid parcels.
void coat(float memory,float step) {
    float decay=1-.00045f*step;
    for(int j=20;j<N-18;j++)for(int k=j*N+16;k<(j+1)*N-16;k++){
        float prev=stain[k],z=depth[k];
        if(!z&&!prev)continue;
        if(z>0){
            float inv=1/z;
            float w=prev<=.001f?1:z/(z+prev+.08f);
            stainR[k]=lerp(stainR[k],mixR[k]*inv,w);
            stainG[k]=lerp(stainG[k],mixG[k]*inv,w);
            stainB[k]=lerp(stainB[k],mixB[k]*inv,w);
        }
        float keep=hi(prev*decay,lo(memory,z*.42f));
        stain[k]=keep;
        mixR[k]+=stainR[k]*keep;mixG[k]+=stainG[k]*keep;mixB[k]+=stainB[k]*keep;
        depth[k]=z+keep;mixing[k]+=.35f*keep;
    }
}

// Rasterize a finite liquid parcel. The caller controls motion, volume,
// viscosity and pigment, and clears the grids exactly once before the pass.
void splat(float x,float y,float rx,float ry,float scale,float vx,float vy,
           float pigment,float r,float g,float b) {
    int x0=hi(1,(int)(x-rx)), y0=hi(1,(int)(y-ry));
    int x1=lo(N-2,__builtin_ceilf(x+rx)), y1=lo(N-2,__builtin_ceilf(y+ry));
    float ix=1/rx,iy=1/ry;
    for(int j=y0;j<=y1;j++){
        float edge=1-sq((j-y)*iy);
        int i=x0,k=j*N+i;
#ifdef __wasm_simd128__
        // Unaligned vectors are valid here. Stay inside the active row and
        // leave up to three samples on its right for the scalar loop.
        typedef float f4 __attribute__((vector_size(16),aligned(1),may_alias));
        for(;i+3<=x1;i+=4,k+=4){
            f4 u=((f4){i,i+1,i+2,i+3}-x)*ix;
            f4 d=edge-u*u+*(f4*)(foam+k)*.33f+*(f4*)(gloss+k)*.088f;
            d=__builtin_elementwise_max(d,(f4){0});
            f4 z=d*d*scale;
            *(f4*)(depth+k)+=z; *(f4*)(mixing+k)+=z*pigment;
            *(f4*)(mixR+k)+=z*r; *(f4*)(mixG+k)+=z*g; *(f4*)(mixB+k)+=z*b;
            *(f4*)(velX+k)+=z*vx; *(f4*)(velY+k)+=z*vy;
        }
#endif
        for(;i<=x1;i++,k++){
            float d=edge-sq((i-x)*ix)+foam[k]*.33f+gloss[k]*.088f;
            if(d<=0)continue;
            float z=d*d*scale;
            depth[k]+=z; mixing[k]+=z*pigment;
            mixR[k]+=z*r; mixG[k]+=z*g; mixB[k]+=z*b;
            velX[k]+=z*vx; velY[k]+=z*vy;
        }
    }
}

// Bilinear sample in premultiplied space. Opaque regions take a shorter path.
static inline Color texture(float u,float v,int o,int stationary) {
    if(stationary){
        Pixel a=base[o];
        return (Color){a.r,a.g,a.b,a.a};
    }
    float x=u*2,y=v*2;
    int ix=x,iy=y;
    x-=ix; y-=iy;
    const Pixel *p=source+iy*W+ix;
    Pixel a=p[0],b=p[1],c=p[W],d=p[W+1];
    float aa=(1-x)*(1-y), ab=x*(1-y), ac=(1-x)*y, ad=x*y, alpha=255;
    if((a.a&b.a&c.a&d.a)!=255){
        aa*=a.a; ab*=b.a; ac*=c.a; ad*=d.a;
        alpha=aa+ab+ac+ad;
        if(alpha<.5f)return (Color){0};
        float inv=1/alpha;
        aa*=inv; ab*=inv; ac*=inv; ad*=inv;
    }
    return (Color){a.r*aa+b.r*ab+c.r*ac+d.r*ad,
                   a.g*aa+b.g*ab+c.g*ac+d.g*ad,
                   a.b*aa+b.b*ab+c.b*ac+d.b*ad,alpha};
}

// Only used for a faint iridescence on the camera and sweet potato.
static inline float wave(float x) {
    const float tau=6.28318530718f;
    x-=tau*__builtin_floorf(x/tau+.5f);
    float y=x*(1.27323954f-.405284735f*__builtin_fabsf(x));
    return y+.225f*(y*__builtin_fabsf(y)-y);
}

static inline int active(int k) {
    return depth[k]!=0 || stretchX[k]!=0 || stretchY[k]!=0 || sink[k]!=0 || cut[k]!=0;
}

// Average two RGBA samples without carrying a low bit into its neighbour.
// Preserve the visible colour on transparent boundaries to avoid dark halos.
static inline Pixel midpoint(Pixel a, Pixel b) {
    if (a.a != b.a && (!a.a || !b.a)) {
        Pixel p = a.a > b.a ? a : b;
        p.a = (a.a+b.a+1)>>1;
        return p;
    }
    union {Pixel c; u32 bits;} p = {a}, q = {b}, result;
    result.bits = (p.bits | q.bits) - (((p.bits ^ q.bits) & 0xfefefefeU)>>1);
    return result.c;
}

// Reconstruct the in-between samples on frames that would otherwise miss the
// display deadline. Static artwork and the resting frame stay full resolution.
static void interpolate(void) {
    for(int j=8;j<N-8;j++)for(int i=8;i<N-8;i++){
        int k=j*N+i;
        if (dirtyBlock[k]!=1) continue;
        Pixel *p = pixels+j*2*S+2*i;
        Pixel top=midpoint(p[0],p[2]),bottom=midpoint(p[2*S],p[2*S+2]);
        p[1]=top;
        p[S]=midpoint(p[0],p[2*S]);
        p[S+1]=midpoint(top,bottom);
    }
}

// Work in 2x2 logical blocks. Gradients are shared, while shell boundaries,
// refracted filling and subpixel displacement stay at full 432x432 detail.
void paint(int flags,int id,int opened,float snow,float time,float wetBoost,
           float dentDepth,float coverMin,float extraShine,float red,float green,float blue,
           int fast) {
    for(int j=8;j<N-8;j++)for(int i=8;i<N-8;i++){
        int k=j*N+i, o=j*2*S+2*i;
        int keep=snow>0||active(k)||active(k+1)||active(k+N)||active(k+N+1);
        if(!keep&&(flags&HARD)){
            keep=state[cellIndexHi[o]]|state[cellIndexHi[o+1]]|
                 state[cellIndexHi[o+S]]|state[cellIndexHi[o+S+1]];
        }
        if(!keep){
            if(dirtyBlock[k]){
                pixels[o]=base[o]; pixels[o+1]=base[o+1];
                pixels[o+S]=base[o+S]; pixels[o+S+1]=base[o+S+1];
                dirtyBlock[k]=0;
            }
            continue;
        }
        dirtyBlock[k]=1;
        float dzx=depth[k+1]-depth[k-1], dzy=depth[k+N]-depth[k-N];
        float relief=clip((sink[k+1]-sink[k-1]+sink[k+N]-sink[k-N])*1.45f,-.22f,.26f);
        int samples=fast?1:4;
        for(int sample=0;sample<samples;sample++){
            int px=sample&1,py=sample>>1;
            int x=i*2+px,y=j*2+py,off=o+py*S+px;
            float tx=px*.5f,ty=py*.5f;
            float dx=grid(stretchX,k,tx,ty),dy=grid(stretchY,k,tx,ty);
            float u=clip(x+dx,2,429),v=clip(y+dy,2,429);
            int pi=(int)v*S+(int)u, cx=(int)(u*.5f),cy=(int)(v*.5f);
            float opening=grid(cut,cy*N+cx,u*.5f-cx,v*.5f-cy);
            float crack=0, light=1;
            int cell=cellIndexHi[pi];
            if(flags&HARD){
                // A thin fracture can fall entirely between alternate samples.
                // Shade every pixel near the rim of a cracked or loose tile.
                if(samples==1 && jointHi[pi]<3.6f && !(flags&SNOW) &&
                   (state[cell]==1 || state[cell]!=state[cellIndexHi[pi+2]] ||
                    state[cell]!=state[cellIndexHi[pi+2*S]])){
                    samples=4;
                    dirtyBlock[k]=2;
                }
                if(state[cell]==2){
                    opening=1;
                    if((flags&NUT)&&shineSideHi[pi]<0)opening=.12f;
                    if((flags&BAR)&&shineSideHi[pi]<-.12f)opening=.24f;
                    if((flags&EGG)&&(state[cellIndexHi[pi-2]]!=2||state[cellIndexHi[pi-2*S]]!=2))light=.78f;
                }else if(state[cell]==1){
                    crack=hi(0,1-jointHi[pi]*.88f)*.34f;
                    light+=shineSideHi[pi]*.1f;
                }
            }
            float fm=grid(foam,k,tx,ty),gl=grid(gloss,k,tx,ty);
            float raw=grid(depth,k,tx,ty),z=raw;
            if(snow>0){
                float d=__builtin_sqrtf(sq(x-216)+sq(y-216));
                float t=sat((snow*297-d+fm*180)/46);
                opening=hi(opening,t);
                z+=t*(1+.65f*gl);
            }
            float wet=sat((z+fm*lo(z*3,1)-.042f)*3.75f);
            float wr=0,wg=0,wb=0,ax=0,ay=0;
            if(wet>0){
                float r=red,g=green,b=blue;
                if(raw>.005f){
                    float inv=1/raw, f=raw/z;
                    r=lerp(red,clip(grid(mixR,k,tx,ty)*inv,0,255),f);
                    g=lerp(green,clip(grid(mixG,k,tx,ty)*inv,0,255),f);
                    b=lerp(blue,clip(grid(mixB,k,tx,ty)*inv,0,255),f);
                }
                float f=1.36f/(.38f+z*.3f);
                ax=dzx*f+.065f*gl; ay=dzy*f+.092f*gl;
                float l=sat((.85f+.38f*ax+.44f*ay)/__builtin_sqrtf(1+ax*ax+ay*ay));
                float l4=sq(sq(l)),l32=sq(sq(sq(l4)));
                float edge=sat((wet-.12f)/.44f), marble=grid(mixing,k,tx,ty)/hi(z,.01f);
                float meniscus=hi(0,1-__builtin_fabsf(z-.22f)*4.4f)*.14f*edge;
                float pin=sq(l32)*(.22f+.12f*marble+.08f*gl);
                float shine=(l32*.76f+pin+l4*.12f+meniscus+.08f*hi(0,1-z)+.02f)*wetBoost;
                if(id==25)shine=.34f+gl*.25f;
                if(id==31||id==28||id==24)shine+=.16f*marble;
                shine=sat(shine+extraShine+(flags&JELLY?.18f*gl:0))*edge;
                float value=(.62f+.4f*l+.16f*marble+fm*.66f+.09f*gl)*(1-shine);
                wr=r*value+255*shine; wg=g*value+253*shine; wb=b*value+242*shine;
                if(wet>.05f&&wet<.42f)light*=1-(wet-.05f)*.22f;
            }
            float dent=grid(sink,k,tx,ty);
            light*=clip(1-dent*dentDepth-relief-crack,.44f,1.32f);
            Color a=texture(u,v,off,__builtin_fabsf(dx)<.05f&&__builtin_fabsf(dy)<.05f);
            float cover=hi(opening,coverMin);
            if(flags&SNOW)cover=hi(cover,snow);
            if(flags&EGG){
                if(a.a<168.3f&&opened<2&&y<282)wet*=.05f;
                if(opened>1&&z>.27f){
                    if(state[cell]==1&&y>203&&z>.81f&&shineSideHi[pi]<.21f)loose[cell]=1;
                    if(loose[cell])cover=hi(cover,sat((z-.16f)*2.7f));
                }
            }
            float blend=wet*(a.a>140.25f?cover:1);
            if((flags&BAR)&&opening<.3f&&opening>0)blend*=.2f;
            if(flags&LOTUS)blend=0;
            if((flags&EGG)&&opening>.6f&&stain[k]>.04f)blend=hi(blend,sat(stain[k]*2.37f));
            float core=(flags&TRANSLUCENT)?opening*.81f:opening;
            int under=pi;
            if((flags&INNER)&&(core>.04f||blend>.04f)){
                int sx=clip(u+ax*6.5f-dx*.25f,0,S-1),sy=clip(v+ay*6.5f-dy*.25f,0,S-1);
                under=sy*S+sx;
            }
            float ink=(1-core)*(1-blend)*light,tint=core*(1-blend)*light;
            float glaze=(flags&INNER)&&blend>.04f?.34f+wet*.18f:1;
            tint+=(1-glaze)*blend;
            Pixel in=inside[under];
            float rr=a.r*ink+in.r*tint+wr*blend*glaze;
            float gg=a.g*ink+in.g*tint+wg*blend*glaze;
            float bb=a.b*ink+in.b*tint+wb*blend*glaze;
            if((flags&CAMERA)&&core>.2f){
                rr+=(.5f+.5f*wave((x+y)*.08f+time))*18*core;
                gg+=wave((x-y)*.07f+1.5708f)*8*core; bb+=22*core;
            }
            if((flags&BOBA)&&opening>0){rr-=opening*7;gg-=opening*9;bb-=opening*6;}
            if((flags&EGG)&&blend>.04f){
                float gleam=hi(0,.2f*gl+.074f*fm+.05f)*blend;
                gg+=112*gleam; bb+=40*gleam;
            }
            if((flags&POTATO)&&opening>0){float v=wave(.18f*x+.26f*y+gl*4)*7*opening;rr+=v;gg+=v;}
            if((flags&BREAD)&&dent>.1f){float v=fm*165*dent;rr+=v;gg+=v;bb+=v;}
            pixels[off]=(Pixel){byte(rr),byte(gg),byte(bb),byte(hi(a.a,255*blend))};
        }
    }
    if(fast)interpolate();
}
