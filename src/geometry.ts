export interface Point {x:number;y:number}

export function bounds(points:Point[]){
 return points.reduce((b,p)=>({left:Math.min(b.left,p.x),top:Math.min(b.top,p.y),right:Math.max(b.right,p.x),bottom:Math.max(b.bottom,p.y)}),
  {left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity})
}
export function area(points:Point[]){
 return Math.abs(points.reduce((sum,p,i)=>{const q=points[(i+1)%points.length];return sum+p.x*q.y-p.y*q.x},0))/2
}
export function contains(points:Point[],x:number,y:number){
 let inside=false
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const a=points[i],b=points[j]
  if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside
 }
 return inside
}
const cross=(a:Point,b:Point,c:Point)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
function crosses(a:Point,b:Point,c:Point,d:Point){
 return cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0
}
export function simplePolygon(points:Point[]){
 if(points.length<3||area(points)<.01||new Set(points.map(p=>p.x+','+p.y)).size!==points.length)return false
 const on=(a:Point,b:Point,p:Point)=>Math.abs(cross(a,b,p))<1e-9&&p.x>=Math.min(a.x,b.x)&&p.x<=Math.max(a.x,b.x)&&p.y>=Math.min(a.y,b.y)&&p.y<=Math.max(a.y,b.y)
 for(let i=0;i<points.length;i++)for(let j=i+2;j<points.length;j++){
  if(i===0&&j===points.length-1)continue
  const a=points[i],b=points[i+1],c=points[j],d=points[(j+1)%points.length]
  if(crosses(a,b,c,d)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b))return false
 }
 return true
}
export function pathOutline(points:Point[],width:number){
 const normals=points.slice(1).map((p,i)=>{const dx=p.x-points[i].x,dy=p.y-points[i].y,d=Math.hypot(dx,dy);return {x:-dy/d,y:dx/d}})
 const side=(sign:number)=>points.map((p,i)=>{
  const a=normals[Math.max(0,i-1)],b=normals[Math.min(i,normals.length-1)]
  const factor=sign*width/Math.max(.5,2*(1+a.x*b.x+a.y*b.y))
  return {x:p.x+(a.x+b.x)*factor,y:p.y+(a.y+b.y)*factor}
 })
 return [...side(1),...side(-1).reverse()]
}
export function polygonOverlap(a:Point[],b:Point[]){
 for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)
  if(crosses(a[i],a[(i+1)%a.length],b[j],b[(j+1)%b.length]))return true
 const interior=(p:Point[],q:Point[])=>p.some((v,i)=>{
  const n=p[(i+1)%p.length],x=(v.x+n.x)/2,y=(v.y+n.y)/2
  return contains(q,x,y)&&!q.some((c,j)=>{const d=q[(j+1)%q.length];return Math.abs(cross(c,d,{x,y}))<1e-8&&x>=Math.min(c.x,d.x)&&x<=Math.max(c.x,d.x)&&y>=Math.min(c.y,d.y)&&y<=Math.max(c.y,d.y)})
 })
 return interior(a,b)||interior(b,a)||(Math.abs(area(a)-area(b))<1e-8&&a.length===b.length&&a.every(p=>b.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<1e-8)))
}
