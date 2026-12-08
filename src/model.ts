export const catalog = {
 Buildings: ['Academic building','Administration office','Classroom','Library','Canteen','Restroom','Covered court','Student lounge','Laboratory','Multipurpose hall'],
 Furniture: ['Bench','Table','Chair','Picnic table','Waiting shed','Outdoor seating'],
 Landscaping: ['Tree','Plant','Garden','Grass area','Planter'],
 Infrastructure: ['Road','Pathway','Parking space','Bicycle rack','Fence','Gate','Streetlight','Trash bin','Accessibility ramp','Stairs'],
} as const
export type Category = keyof typeof catalog
export const palette: Record<Category,string> = { Buildings:'#923b50', Furniture:'#a56b32', Landscaping:'#55936c', Infrastructure:'#648094' }
export interface CampusObject {
 id:string; name:string; category:Category; x:number; y:number; width:number; length:number; height:number; rotation:number; color:string; material:string; layer:number; locked:boolean; hidden:boolean; accessible:boolean; group?:string
}
export interface Project {
 id:string; name:string; created:string; modified:string; width:number; length:number; objects:CampusObject[];
 background?:{src:string;x:number;y:number;scale:number;opacity:number}
}
export function makeProject(name='Untitled campus'):Project {
 const date=new Date().toISOString()
 return {id:crypto.randomUUID(),name,created:date,modified:date,width:100,length:75,objects:[]}
}
export function makeObject(category:Category,name:string,x:number,y:number):CampusObject {
 const sizes={Buildings:[14,10,7],Furniture:[2,1,1],Landscaping:[4,4,name==='Tree'?6:0.5],Infrastructure:[8,3,0.2]}
 const [width,length,height]=sizes[category]
 return {id:crypto.randomUUID(),name,category,x,y,width,length,height,rotation:0,color:palette[category],material:'Matte',layer:0,locked:false,hidden:false,accessible:name==='Accessibility ramp'}
}
export function sample():Project {
 const p=makeProject('Concept campus')
 p.objects=[
 makeObject('Buildings','Academic building',26,23),makeObject('Buildings','Library',65,22),
 {...makeObject('Infrastructure','Pathway',48,38),width:66,length:3,accessible:true},
 {...makeObject('Landscaping','Garden',51,54),width:22,length:12},
 makeObject('Buildings','Covered court',77,54),makeObject('Furniture','Bench',38,47),
 ...[21,30,66,72].map(x=>makeObject('Landscaping','Tree',x,46))]
 return p
}
export function corners(o:CampusObject){
 const r=o.rotation*Math.PI/180
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>({x:o.x+a*o.width/2*Math.cos(r)-b*o.length/2*Math.sin(r),y:o.y+a*o.width/2*Math.sin(r)+b*o.length/2*Math.cos(r)}))
}
export function overlaps(a:CampusObject,b:CampusObject){
 const polygons=[corners(a),corners(b)]
 for(const poly of polygons) for(let i=0;i<2;i++){
  const axis={x:poly[i+1].y-poly[i].y,y:poly[i].x-poly[i+1].x}
  const [p,q]=polygons.map(points=>points.map(v=>v.x*axis.x+v.y*axis.y))
  if(Math.max(...p)<=Math.min(...q)||Math.max(...q)<=Math.min(...p)) return false
 }
 return true
}