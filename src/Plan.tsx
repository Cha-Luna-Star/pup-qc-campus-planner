import {useEffect,useRef,useState} from 'react'
import {Stage,Layer,Group,Rect,Line,Text,Circle,Image,Transformer} from 'react-konva'
import type Konva from 'konva'
import {overlaps,type CampusObject} from './model'
import {useEditor} from './store'

export type Mode='select'|'pan'|'measure'|'building'|'path'|'boundary'
export function Plan({zoom,grid,step,mode,unit,onDrop}:{zoom:number;grid:boolean;step:number;mode:Mode;unit:number;onDrop:(data:string,x:number,y:number)=>void}){
 const {project,selected,select,edit}=useEditor()
 const host=useRef<HTMLDivElement>(null), stage=useRef<Konva.Stage>(null), transformer=useRef<Konva.Transformer>(null)
 const nodes=useRef(new Map<string,Konva.Group>())
 const [size,setSize]=useState({width:600,height:500}),[pan,setPan]=useState({x:0,y:0}),[points,setPoints]=useState<{x:number;y:number}[]>([])
 const [image,setImage]=useState<HTMLImageElement>()
 const scale=Math.min((size.width-70)/project.width,(size.height-100)/project.length)*zoom
 const origin={x:(size.width-project.width*scale)/2+pan.x,y:(size.height-project.length*scale)/2+pan.y}
 useEffect(()=>{const observer=new ResizeObserver(([entry])=>{setSize({width:Math.max(100,entry.contentRect.width),height:Math.max(130,entry.contentRect.height)})});observer.observe(host.current!);return()=>observer.disconnect()},[])
 useEffect(()=>{setPoints([])},[mode,project.id])
 useEffect(()=>{setImage(undefined);const src=project.background?.src;if(!src)return;const img=new window.Image();img.onload=()=>setImage(img);img.src=src;return()=>{img.onload=null}},[project.background?.src])
 useEffect(()=>{transformer.current?.nodes(project.objects.filter(o=>selected.includes(o.id)&&!o.locked&&!o.hidden).flatMap(o=>nodes.current.get(o.id)??[]))},[project.objects,selected,mode])
 const snap=(v:number)=>grid?Math.round(v/step)*step:Math.round(v*100)/100
 const position=(x:number,y:number)=>({x:snap((x-origin.x)/scale),y:snap((y-origin.y)/scale)})
 const visible=project.objects.filter(o=>!o.hidden).sort((a,b)=>a.layer-b.layer)
 const conflicts=new Set<string>()
 const bounds=visible.map(o=>({o,left:o.x-Math.hypot(o.width,o.length)/2,right:o.x+Math.hypot(o.width,o.length)/2})).sort((a,b)=>a.left-b.left)
 for(let i=0;i<bounds.length;i++)for(let j=i+1;j<bounds.length&&bounds[j].left<bounds[i].right;j++)if(overlaps(bounds[i].o,bounds[j].o)){conflicts.add(bounds[i].o.id);conflicts.add(bounds[j].o.id)}
 const gridLines=(span:number)=>Array.from({length:Math.min(500,Math.floor(span/step)+1)},(_,i)=>i*step)
 function updateNodes(){
  const changed=transformer.current?.nodes().map(n=>({id:n.id(),x:snap(n.x()/scale),y:snap(n.y()/scale),rotation:n.rotation(),sx:n.scaleX(),sy:n.scaleY()}))??[]
  transformer.current?.nodes().forEach(n=>n.scale({x:1,y:1}))
  if(changed.length)edit(p=>({...p,objects:p.objects.map(o=>{const n=changed.find(item=>item.id===o.id);return n?{...o,x:n.x,y:n.y,rotation:n.rotation,width:Math.max(.2,o.width*n.sx),length:Math.max(.2,o.length*n.sy)}:o})}))
 }
 return <div className="canvas" ref={host} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const rect=host.current!.getBoundingClientRect();const p=position(e.clientX-rect.left,e.clientY-rect.top);onDrop(e.dataTransfer.getData('text/plain'),p.x,p.y)}}>
 <Stage ref={stage} width={size.width} height={size.height} draggable={mode==='pan'} onDragEnd={e=>{if(e.target===stage.current){setPan(p=>({x:p.x+e.target.x(),y:p.y+e.target.y()}));e.target.position({x:0,y:0})}}}
 onClick={e=>{
  const pt=stage.current?.getPointerPosition();if(!pt)return
  const next=position(pt.x,pt.y)
  if(mode==='select'&&e.target===stage.current) select([])
  if(mode==='measure')setPoints(points.length===1?[points[0],next]:[next])
  if(mode==='building'||mode==='path'||mode==='boundary'){
   if(!points.length){setPoints([next]);return}
   const start=points[0],dx=next.x-start.x,dy=next.y-start.y
   if(mode==='boundary')edit(p=>({...p,width:Math.max(1,Math.abs(dx)),length:Math.max(1,Math.abs(dy)),objects:p.objects.map(o=>({...o,x:o.x-Math.min(start.x,next.x),y:o.y-Math.min(start.y,next.y)})),background:p.background?{...p.background,x:p.background.x-Math.min(start.x,next.x),y:p.background.y-Math.min(start.y,next.y)}:undefined}))
   else onDrop(JSON.stringify({category:mode==='building'?'Buildings':'Infrastructure',name:mode==='building'?'Custom building':'Custom pathway',width:Math.max(.5,mode==='building'?Math.abs(dx):Math.hypot(dx,dy)),length:mode==='building'?Math.max(.5,Math.abs(dy)):2,rotation:mode==='path'?Math.atan2(dy,dx)*180/Math.PI:0}),(start.x+next.x)/2,(start.y+next.y)/2)
   setPoints([])
  }
 }}>
 <Layer>
 <Group x={origin.x} y={origin.y}>
 <Rect width={project.width*scale} height={project.length*scale} fill="#f8fbf7" stroke="#81968a" dash={[7,5]} listening={false}/>
 {image&&project.background&&<Image image={image} x={project.background.x*scale} y={project.background.y*scale} width={image.width*project.background.scale*scale} height={image.height*project.background.scale*scale} opacity={project.background.opacity} listening={false}/>}
 {grid&&gridLines(project.width).map(x=><Line key={'x'+x} points={[x*scale,0,x*scale,project.length*scale]} stroke="#9aaeaa" opacity={.25} listening={false}/>)}
 {grid&&gridLines(project.length).map(y=><Line key={'y'+y} points={[0,y*scale,project.width*scale,y*scale]} stroke="#9aaeaa" opacity={.25} listening={false}/>)}
 <Text y={-20} text={project.width+' m'} fill="#50615a" listening={false}/><Text x={-18} rotation={90} text={project.length+' m'} fill="#50615a" listening={false}/>
 {visible.map(o=><Group key={o.id} id={o.id} ref={node=>{if(node)nodes.current.set(o.id,node);else nodes.current.delete(o.id)}} x={o.x*scale} y={o.y*scale} rotation={o.rotation}
  draggable={mode==='select'&&!o.locked} listening={mode==='select'}
  onMouseDown={e=>{const ids=o.group?visible.filter(v=>v.group===o.group).map(v=>v.id):[o.id];if(e.evt.shiftKey)select(ids.every(id=>selected.includes(id))?selected.filter(id=>!ids.includes(id)):[...new Set([...selected,...ids])]);else if(!selected.includes(o.id))select(ids)}}
  onTap={()=>select([o.id])} onDragEnd={e=>{const x=snap(e.target.x()/scale),y=snap(e.target.y()/scale);const ids=selected.includes(o.id)?selected:[o.id];edit(p=>({...p,objects:p.objects.map(v=>ids.includes(v.id)&&!v.locked?{...v,x:v.x+x-o.x,y:v.y+y-o.y}:v)}))}}>
  <Footprint o={o} scale={scale} conflict={conflicts.has(o.id)}/>
 </Group>)}
 {mode==='select'&&<Transformer ref={transformer} flipEnabled={false} keepRatio={false} onTransformEnd={updateNodes} boundBoxFunc={(old,next)=>next.width<4||next.height<4?old:next}/>}
 {points.map((p,i)=><Circle key={i} x={p.x*scale} y={p.y*scale} radius={4} fill="#87233e" listening={false}/>)}
 {points.length===2&&<><Line points={points.flatMap(p=>[p.x*scale,p.y*scale])} stroke="#87233e" strokeWidth={2} listening={false}/><Text x={(points[0].x+points[1].x)*scale/2} y={(points[0].y+points[1].y)*scale/2-17} text={(Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y)*unit).toFixed(2)+(unit===1?' m':' ft')} fill="#65182b" listening={false}/></>}
 </Group>
 </Layer>
 </Stage></div>
}
function Footprint({o,scale,conflict}:{o:CampusObject;scale:number;conflict:boolean}){
 const w=o.width*scale,h=o.length*scale,stroke=conflict?'#ef4444':o.accessible?'#1b9178':'#293b38'
 return <>
 {['Tree','Plant'].includes(o.name)?<Circle radius={Math.min(w,h)/2} fill={o.color} stroke={stroke} strokeWidth={conflict?3:1}/>:<Rect x={-w/2} y={-h/2} width={w} height={h} cornerRadius={o.category==='Landscaping'?4:1} fill={o.color} stroke={stroke} strokeWidth={conflict?3:1}/>}
 {o.category==='Buildings'&&<Rect x={-w*.39} y={-h*.36} width={w*.78} height={h*.72} stroke="#ffffff65" listening={false}/>}
 {w>47&&h>12&&<Text x={-w/2+3} y={-6} width={w-6} height={13} align="center" text={o.name} fontSize={11} fill="white" wrap="none" ellipsis listening={false}/>}
 </>
}