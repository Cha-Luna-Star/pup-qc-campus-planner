import {area,polygonOverlap,type Point} from './geometry'
export const catalog = {
 Buildings: ['Gymnasium','Rizal Hall','Academic building','Psychology building','Computer lab','AVR','Office building 1','Office building 2','Administration office','Classroom','Library','Canteen','Restroom','Covered court','Student lounge','Laboratory','Multipurpose hall'],
 Furniture: ['Bench','Table','Chair','Picnic table','Waiting shed','Outdoor seating'],
 Landscaping: ['Tree','Plant','Garden','Grass area','Planter'],
 Infrastructure: ['Road','Pathway','Parking space','Bicycle rack','Fence','Gate','Streetlight','Trash bin','Accessibility ramp','Stairs'],
} as const
export type Category = keyof typeof catalog
export const palette: Record<Category,string> = { Buildings:'#923b50', Furniture:'#a56b32', Landscaping:'#55936c', Infrastructure:'#648094' }
export interface CampusObject {
 id:string; name:string; category:Category; x:number; y:number; width:number; length:number; height:number; rotation:number; color:string; material:string; layer:number; locked:boolean; hidden:boolean; accessible:boolean; group?:string; outline?:Point[]; floors?:number; roof?:'gymnasium'|'chapel'
}
export interface Project {
 id:string; name:string; created:string; modified:string; width:number; length:number; objects:CampusObject[];
 boundary?:Point[]
 background?:{src:string;x:number;y:number;scale:number;opacity:number}
}
export function makeProject(name='Untitled campus'):Project {
 const date=new Date().toISOString()
 return {id:crypto.randomUUID(),name,created:date,modified:date,width:100,length:75,objects:[]}
}
const roundOutline=Array.from({length:48},(_,i)=>{
 const angle=i*Math.PI/24
 return {x:Math.cos(angle)/2,y:Math.sin(angle)/2}
})
const campusPresets:Record<string,Partial<CampusObject>>={
 'Gymnasium':{width:28,length:18,height:9,color:'#536f77',roof:'gymnasium'},
 'Rizal Hall':{width:11,length:11,height:4,color:'#a76b49',outline:roundOutline,roof:'chapel'},
 'Academic building':{width:20,length:12,height:7,floors:2},
 'Psychology building':{width:16,length:11,height:10.5,floors:3,color:'#755884'},
 'Computer lab':{width:10,length:8,height:3.5,color:'#4b7385'},
 'AVR':{width:12,length:9,height:4,color:'#76565d'},
 'Office building 1':{width:12,length:8,height:3.5,color:'#88704d'},
 'Office building 2':{width:12,length:8,height:3.5,color:'#8b745b'},
}
export function makeObject(category:Category,name:string,x:number,y:number):CampusObject {
 const sizes={Buildings:[14,10,7],Furniture:[2,1,1],Landscaping:[4,4,name==='Tree'?6:0.5],Infrastructure:[8,3,0.2]}
 const [width,length,height]=sizes[category]
 return {id:crypto.randomUUID(),name,category,x,y,width,length,height,rotation:0,color:palette[category],material:'Matte',layer:0,locked:false,hidden:false,accessible:name==='Accessibility ramp',...(category==='Buildings'&&Object.hasOwn(campusPresets,name)?campusPresets[name]:{})}
}
export function sample():Project {
 const project={...makeProject('Courtyard campus concept'),width:120,length:92}
 function feature(category:Category,name:string,x:number,y:number,width:number,length:number,height:number,details:Partial<CampusObject>={}){
  return {...makeObject(category,name,x,y),width,length,height,...details}
 }
 project.objects=[
  feature('Infrastructure','Entrance drive',16,71,6,38,.12,{color:'#5b686f'}),
  feature('Infrastructure','Main gate',16,91,8,2,3),
  feature('Infrastructure','Arrival plaza',39.25,80,24.5,15,.12,{color:'#b39773',accessible:true}),
  feature('Infrastructure','Entrance crossing',23,80,8,3,.1,{accessible:true}),
  feature('Buildings','Administration office',38,62,18,12,5),
  feature('Buildings','Academic building',39,22,30,19,11),
  feature('Buildings','Library',85,22,24,17,8),
  feature('Buildings','Laboratory',103,47,18,15,8),
  feature('Buildings','Covered court',91,73,27,16,8,{color:'#536f77'}),
  feature('Buildings','Canteen',64,73,16,11,4,{color:'#a76b49'}),
  feature('Infrastructure','North walkway',61,35,80,4,.12,{accessible:true}),
  feature('Infrastructure','Courtyard walk',67,60,23,4,.12,{accessible:true}),
  feature('Infrastructure','West walkway',53.5,62.5,4,51,.12,{accessible:true}),
  feature('Infrastructure','East walkway',80.5,49.5,4,25,.12,{accessible:true}),
  feature('Landscaping','Central lawn',67,47,21,15,.12,{color:'#70a06d'}),
  feature('Landscaping','Rain garden',31,46,17,10,.2,{color:'#4f8864'}),
  feature('Furniture','Waiting shed',33,89,6,2,2.6),
  feature('Furniture','Bench',57.5,56,3,1,.9),
  feature('Furniture','Bench',76,56,3,1,.9),
  ...[[21,26],[29,10],[76,10],[99,29],[25,56],[45,51],[72,64],[107,66],[107,79],[65,87],[75,87],[87,87]].map(([x,y])=>feature('Landscaping','Tree',x,y,3.5,3.5,5)),
 ]
 return project
}export function footprintArea(o:CampusObject){
 return o.width*o.length*(o.outline?area(o.outline):1)
}
export function boundaryPoints(p:Project){
 return p.boundary?.map(v=>({x:v.x*p.width,y:v.y*p.length}))
}
export function corners(o:CampusObject){
 const r=o.rotation*Math.PI/180
 return (o.outline??[{x:-.5,y:-.5},{x:.5,y:-.5},{x:.5,y:.5},{x:-.5,y:.5}]).map(({x,y})=>({x:o.x+x*o.width*Math.cos(r)-y*o.length*Math.sin(r),y:o.y+x*o.width*Math.sin(r)+y*o.length*Math.cos(r)}))
}
export function overlaps(a:CampusObject,b:CampusObject){
 const polygons=[corners(a),corners(b)]
 if(a.outline||b.outline)return polygonOverlap(polygons[0],polygons[1])
 for(const poly of polygons) for(let i=0;i<2;i++){
  const axis={x:poly[i+1].y-poly[i].y,y:poly[i].x-poly[i+1].x}
  const [p,q]=polygons.map(points=>points.map(v=>v.x*axis.x+v.y*axis.y))
  if(Math.max(...p)<=Math.min(...q)||Math.max(...q)<=Math.min(...p)) return false
 }
 return true
}