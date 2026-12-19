(function(root){
  let T=null;
  function load(data){T={j0:data.j0,b:{}};for(const k in data.b){const e=data.b[k];const d2=e.d.split(',').map(Number);const n=d2.length;const v=new Float64Array(n);let d1=d2[1];v[0]=d2[0];v[1]=d2[0]+d2[1];for(let i=2;i<n;i++){d1+=d2[i];v[i]=v[i-1]+d1;}T.b[k]={s:e.s,v};}}
  function lon(k,jd){const e=T.b[k];const x=(jd-T.j0)/e.s;let i=Math.floor(x)-1;if(i<0)i=0;if(i>e.v.length-4)i=e.v.length-4;const t=x-i;const y=[e.v[i],e.v[i+1],e.v[i+2],e.v[i+3]].map(a=>a/1000);
    // 4 noktalı Lagrange
    const L=y[0]*(t-1)*(t-2)*(t-3)/-6+y[1]*t*(t-2)*(t-3)/2+y[2]*t*(t-1)*(t-3)/-2+y[3]*t*(t-1)*(t-2)/6;return ((L%360)+360)%360;}
  function inRange(jd){return T&&jd>=T.j0+20&&jd<=T.j0+73000;}
  function has(k){return !!(T&&T.b[k]);}
  root.AstroAst={load,lon,inRange,has};if(typeof module!=='undefined')module.exports=root.AstroAst;
})(typeof window!=='undefined'?window:globalThis);
