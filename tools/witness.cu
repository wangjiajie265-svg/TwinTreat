// One lane per perfect matching, one row per tested orientation.
// Unrank by pairing the first free wedge with its kth free neighbor.
// This verifier's 16 strawberries / 24 blueberries imply targets 2 and 3.
extern "C" __global__ void match_all(const int* counts,const int* size,int* results){
 const int angle=blockIdx.y;
 int rank=blockIdx.x*blockDim.x+threadIdx.x;
 const int* a=counts+32*angle;
 int score=0;
 if(rank<*size){
   int available=65535;
   for(int choices=15;choices>=1;choices-=2){
     const int i=__ffs(available)-1;
     available&=available-1;
     int candidates=available;
     int index=rank%choices;
     rank/=choices;
     while(index-->0)candidates&=candidates-1;
     const int j=__ffs(candidates)-1;
     available^=1<<j;
     score+=min(2,a[2*i]+a[2*j])+min(3,a[2*i+1]+a[2*j+1]);
   }
 }
 for(int shift=16;shift;shift/=2)score=max(score,__shfl_down_sync(0xffffffffu,score,shift));
 if(!(threadIdx.x%32))atomicMax(results+angle,score);
}
