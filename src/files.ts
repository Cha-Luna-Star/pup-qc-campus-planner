import {boundaryPoints,catalog,type Project,type CampusObject} from './model'
import {simplePolygon,type Point} from './geometry'
function validPolygon(value:unknown,min:number,max:number,width:number,length:number){
 if(!Array.isArray(value)||value.length<3||value.length>400||!value.every(p=>p&&finite(p.x)&&finite(p.y)&&p.x>=min-1e-9&&p.x<=max+1e-9&&p.y>=min-1e-9&&p.y<=max+1e-9))return false
 return simplePolygon(value.map((p:Point)=>({x:p.x*width,y:p.y*length})))
}
const finite=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)
const text=(value:unknown)=>typeof value==='string'&&value.length>0&&value.length<=200
export function parseProject(raw:string):Project{
 const p=JSON.parse(raw) as Project
 if(!p||!text(p.name)||!Array.isArray(p.objects)||p.objects.length>10000||![p.width,p.length].every(v=>finite(v)&&v>=1&&v<=10000)) throw Error('Invalid project or campus dimensions.')
 if(p.background&&(!/^data:image\/(png|jpeg|webp);base64,[\w+/=]+$/.test(p.background.src)||![p.background.x,p.background.y,p.background.scale,p.background.opacity].every(finite)||p.background.scale<=0||p.background.opacity<0||p.background.opacity>1))throw Error('Invalid background image.')
 if(p.boundary!==undefined&&!validPolygon(p.boundary,0,1,p.width,p.length))throw Error('Invalid campus boundary.')
 const seen=new Set<string>()
 for(const o of p.objects){
  if(!o||!text(o.id)||seen.has(o.id)||!text(o.name)||!Object.hasOwn(catalog,o.category)||!/^#[\da-f]{6}$/i.test(o.color)||!text(o.material)||![o.x,o.y,o.rotation,o.layer].every(finite)||![o.width,o.length,o.height].every(v=>finite(v)&&v>=.01&&v<=10000)||![o.hidden,o.locked,o.accessible].every(v=>typeof v==='boolean')||(o.group!==undefined&&!text(o.group))) throw Error('A campus object contains invalid or duplicate data.')
  if(o.outline!==undefined&&!validPolygon(o.outline,-.5,.5,o.width,o.length))throw Error('Invalid object footprint.')
  if(o.floors!==undefined&&(!Number.isInteger(o.floors)||o.floors<1||o.floors>30))throw Error('Invalid floor count.')
  if(o.roof!==undefined&&o.roof!=='gymnasium'&&o.roof!=='chapel')throw Error('Invalid roof type.')
  seen.add(o.id)
 }
 const now=new Date().toISOString()
 return {...p,id:crypto.randomUUID(),created:Number.isFinite(Date.parse(p.created))?p.created:now,modified:now}
}
export function download(data:Blob,name:string){
 const url=URL.createObjectURL(data), a=document.createElement('a')
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
const escape=(s:string)=>s.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]!))
export async function exportProject(p:Project,format:string){
 const name=p.name.replace(/[^\p{L}\p{N}._-]+/gu,'-')||'campus'
 if(format==='json'){download(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}),name+'.json');return}
 const bounds={x:p.width,y:p.length},factor=1800/Math.max(bounds.x,bounds.y),w=Math.max(1,Math.round(bounds.x*factor)),h=Math.max(1,Math.round(bounds.y*factor))
 const bg=p.background
 const loadImage=(src:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src})
 const img=bg?await loadImage(bg.src):undefined
 const boundary=boundaryPoints(p)
 const points=(vertices:Point[])=>vertices.map(v=>v.x+','+v.y).join(' ')
 const ground=boundary?'<polygon points="'+points(boundary)+'" fill="#f8fbf7"/>':'<rect width="100%" height="100%" fill="#f8fbf7"/>'
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+bounds.x+' '+bounds.y+'">'+ground+
 (bg&&img?'<image href="'+escape(bg.src)+'" x="'+bg.x+'" y="'+bg.y+'" width="'+img.width*bg.scale+'" height="'+img.height*bg.scale+'" opacity="'+bg.opacity+'"/>':'')+
 p.objects.filter(o=>!o.hidden).sort((a,b)=>a.layer-b.layer).map(o=>'<g transform="translate('+o.x+' '+o.y+') rotate('+o.rotation+')">'+
 (o.outline?'<polygon points="'+points(o.outline.map(v=>({x:v.x*o.width,y:v.y*o.length})))+'"':['Tree','Plant'].includes(o.name)?'<ellipse rx="'+o.width/2+'" ry="'+o.length/2+'"':'<rect x="'+(-o.width/2)+'" y="'+(-o.length/2)+'" width="'+o.width+'" height="'+o.length+'"')+' fill="'+escape(o.color)+'" stroke="'+(o.accessible?'#1b9178':'#293b38')+'" stroke-width=".15"/><text text-anchor="middle" dy=".4" font-size="1.1" fill="white">'+escape(o.name)+'</text></g>').join('')+
 (boundary?'<polygon points="'+points(boundary)+'" fill="none" stroke="#536e5e" stroke-width=".2"/>':'')+
 '<text x="1" y="2.5" font-size="1.3" fill="#65182b">Unofficial planning layout</text></svg>'
 const blob=new Blob([svg],{type:'image/svg+xml'})
 if(format==='svg'){download(blob,name+'.svg');return}
 const source=URL.createObjectURL(blob)
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 try{canvas.getContext('2d')!.drawImage(await loadImage(source),0,0)}finally{URL.revokeObjectURL(source)}
 if(format==='pdf'){
  const {jsPDF}=await import('jspdf')
  const pdf=new jsPDF({orientation:w>=h?'landscape':'portrait'})
  const ratio=Math.min((pdf.internal.pageSize.getWidth()-20)/w,(pdf.internal.pageSize.getHeight()-30)/h)
  pdf.text(p.name,10,13);pdf.addImage(canvas.toDataURL(),'PNG',10,19,w*ratio,h*ratio);pdf.save(name+'.pdf')
 }else{
  const png=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve))
  if(!png)throw Error('Could not render the PNG.')
  download(png,name+'.png')
 }
}
export function summary(objects:CampusObject[]){
 return objects.reduce<Record<string,number>>((counts,o)=>{counts[o.name]=(counts[o.name]??0)+1;return counts},Object.create(null))
}