// Bake the logarithmic elevation grid and diffuse albedo. Rebuild on Linux with g++ -O3 tools/terrain.cpp -o /tmp/bake, run /tmp/bake from the project root.
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <cstdio>
#include <algorithm>
#include <vector>
#include <string>
#include <cstring>
using namespace std;
float clamp(float x){return min(1.f,max(0.f,x));}
float blend(float x,float y,float k){return x+(y-x)*k;}
float ss(float l,float r,float x){x=clamp((x-l)/(r-l));return x*x*(3-2*x);}
float sc(float x){return x*x;}
struct v{
 float x,y,z;
 v operator+(const v&r)const{return {x+r.x,y+r.y,z+r.z};}
 v operator-(const v&r)const{return {x-r.x,y-r.y,z-r.z};}
 v operator*(float f)const{return {x*f,y*f,z*f};}
 float length()const{return sqrtf(x*x+y*y+z*z);}
};
v lerp(v a,v b,float f){return a+(b-a)*f;}
float tt[65536];
float noise(float x,float y){
 int i=floorf(x),j=floorf(y),p=(i+256*j)&65535;
 x-=i;y-=j;x=x*x*(3-2*x);y=y*y*(3-2*y);
 return blend(blend(tt[p],tt[(p+1)&65535],x),blend(tt[(p+256)&65535],tt[(p+257)&65535],x),y);
}
float fract(float x,float y,int n){
 float a=0,f=.5;
 for(int i=0;i<n;i++){
   a+=f*noise(x,y);f*=.52;
   float u=x;x=x*.911-y*1.86+25;y=u*1.86+y*.911+13;
 }
 return a;
}
float edge(float z){
 return -.32f*abs(z)+.07*z
      +977.f*expf(-sc((z-1510)/402))-585.f*expf(-sc((z-747)/375))+265.f*expf(-sc((z+716)/365))
      -87.f*expf(-sc((z-260)/102))+57.f*expf(-sc((z-118)/35))+9*expf(-sc((z-23)/12))
      +min(1.f,abs(z)*.009f)*(320.f*(noise(z*.003f,12.77f)-.51f)+81.f*(noise(z*.015f,8.28f)-.5f))
      +12.f*(noise(z*.069f,1.23f)-.5f)+4.5f*(noise(z*.188f,3.17f)-.5f)+1.4f*noise(z*.59f,5.f);
}
float height(float x,float z){
 float d=edge(z)-x;
 float wave=(fract(x*.05f+74,z*.074f,4)-.5f)*14;
 float n=fract(.006f*x+32,z*.004f+8,6);
 d+=wave+(n-.43f)*min(85.f,abs(z)*.13f)+2.5f*(noise(x*.67,z*.45)-.5f);
 if(d<=0)return max(-25.f,d*.55f);
 float f=fract(x*.012f+34,9+z*.011f,7);
 float r=0,amp=1,fx=x*.0016f,fz=z*.0022f;
 for(int i=0;i<7;i++){
   r+=amp*(1-abs(noise(fx+31.31f,fz+3.71f)*2-1));amp*=.53f;
   float q=fx;fx=q*1.23f+fz*1.66f;fz=1.66f*q-fz*1.23f;
 }
 return (5.f*ss(0,5,d)+min(17.f,d*.55f)*.42f+min(1800.f,d)*(.007f+.12f*r*r))*(.58f+f*.88f)+min(d*.55f,2.9f)*wave*.21f;
}
// A continuous grid around the lighthouse. The spacing grows from less than
// half a metre on the promontory to hundreds of metres in the mountains.
const int n=144;
float delta(int i){
 return copysign(8.0f*expm1f(abs(i)/18.f),i);
}
int main(){
 srand(1833);for(float &a:tt)a=float(rand())/RAND_MAX;
 auto out=fopen("dist/assets/coast/headland.bin","wb");
 for(int j=-n;j<=n;j++)for(int i=-n;i<=n;i++){
   float x=-10+delta(i),z=99+delta(j),y=height(x,z);
   float step=.43f+.033f*max(abs(x+10),abs(z-99));
   float dx=(height(x-step,z)-height(x+step,z))/(2*step);
   float dz=(height(x,z-step)-height(x,z+step))/(2*step);
   float l=1/sqrtf(dx*dx+dz*dz+1);
   float diffuse=clamp((dx*.79f+dz*.41f+.35f)*l);
   float raw=fract(x*.063,z*.047,5);
   float grass=ss(.84f,.996f,l)*ss(0,7,y)*ss(.12f,.66f,raw);
   v rock=lerp({11,28,39},{81,111,121},diffuse*diffuse);
   v col=lerp(rock,lerp({18,47,46},{83,132,62},diffuse+.24f),grass)*(.36f+raw*.97f);
   col=col+v{29,49,35}*ss(3,0,abs(y));
   if(!i&&!j)printf("Foundation %f\n",y);
   // Pack signed elevation to a centimetre at the lamp, then RGB565.
   int a=roundf(asinhf(y/30)*5500);
   int rgb=(int(clamp(col.x/255)*31)<<11)|(int(clamp(col.y/255)*63)<<5)|int(clamp(col.z/255)*31);
   for(auto v:{a,rgb}){fputc(v&255,out);fputc((v>>8)&255,out);}
 }
 fclose(out);
}
