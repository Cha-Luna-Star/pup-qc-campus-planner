import {lazy,Suspense,useCallback,useEffect,useRef,useState,type ButtonHTMLAttributes} from 'react'
import {Box,Building2,ChevronLeft,ChevronRight,Copy,Download,FolderOpen,Grid2X2,Hand,Layers,Leaf,Maximize,Minus,Moon,MousePointer2,Plus,Redo2,Ruler,Save,Search,Settings2,Sofa,Sun,Undo2,Upload,Waypoints,X} from 'lucide-react'
import {boundaryPoints,catalog,corners,footprintArea,makeObject,makeProject,palette,sample,type CampusObject,type Category,type Project} from './model'
import {projects,useEditor} from './store'
import {Plan,type Mode} from './Plan'
import {area as polygonArea,contains} from './geometry'
import {download,exportProject,parseProject,summary} from './files'
const conceptPreview=sample()
const Preview=lazy(()=>import('./Preview'))
const icons={Buildings:Building2,Furniture:Sofa,Landscaping:Leaf,Infrastructure:Waypoints}
const categories=Object.keys(catalog) as Category[]
function Button({tone='outline',className='',...props}:ButtonHTMLAttributes<HTMLButtonElement>&{tone?:string}){
 return <button type="button" className={'ui-button ui-button-sm '+className} data-tone={tone} {...props}/>
}
function NumberField({label,value,change,min=-10000,max=10000,step=.1}:{label:string;value:number;change:(v:number)=>void;min?:number;max?:number;step?:number}){
 return <label className="ui-field number-field"><span>{label}</span><input type="number" min={min} max={max} step={step} key={value} defaultValue={Number(value.toFixed(3))} onBlur={e=>{const v=e.currentTarget.valueAsNumber;if(Number.isFinite(v)&&v>=min&&v<=max){if(v!==value)change(v)}else e.currentTarget.value=String(value)}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}/></label>
}
const displayDate=(s:string)=>new Date(s).toLocaleString('en-PH')
export default function App(){
 const {project,selected,select,edit,open,undo,redo,past,future}=useEditor()
 const [ready,setReady]=useState(false),[status,setStatus]=useState('Opening local storage…')
 const [view,setView]=useState('2D'),[mode,setMode]=useState<Mode>('select'),[zoom,setZoom]=useState(1)
 const [query,setQuery]=useState(''),[category,setCategory]=useState<Category|'All'>('All'),[grid,setGrid]=useState(true),[step,setStep]=useState(2),[unit,setUnit]=useState(1)
 const [dark,setDark]=useState(()=>{try{return localStorage.getItem('planner-theme')==='dark'}catch{return false}})
 const [left,setLeft]=useState(true),[right,setRight]=useState(true),[leftWidth,setLeftWidth]=useState(258),[rightWidth,setRightWidth]=useState(278)
 const [panel,setPanel]=useState<'new'|'projects'|'settings'|'statistics'|'compare'|null>(null)
 const [saved,setSaved]=useState<Project[]>([]),[compare,setCompare]=useState('')
 const [inspector,setInspector]=useState('properties'),[exportType,setExportType]=useState('json')
 const clipboard=useRef<CampusObject[]>([]),importInput=useRef<HTMLInputElement>(null),backgroundInput=useRef<HTMLInputElement>(null),dialog=useRef<HTMLDialogElement>(null)
 const fallback=useCallback(()=>{setView('2D');setStatus('3D preview requires WebGL.')},[])
 useEffect(()=>{let active=true;projects.list().then(list=>{if(!active)return;const recent=list.sort((a,b)=>b.modified.localeCompare(a.modified))[0];if(recent)open(recent);setReady(true)},()=>{if(active)setStatus('Local storage unavailable. Export JSON to keep your changes.')});return()=>{active=false}},[open])
 useEffect(()=>{if(!ready)return;projects.save(project).then(()=>setStatus('Saved locally'),()=>setStatus('Autosave failed. Export JSON to keep your changes.'))},[project,ready])
 useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';try{localStorage.setItem('planner-theme',dark?'dark':'light')}catch{/* Preferences may be unavailable. */}},[dark])
 useEffect(()=>{if(panel){if(!dialog.current?.open)dialog.current?.showModal()}else dialog.current?.close()},[panel])
 const refresh=async()=>{try{setSaved((await projects.list()).sort((a,b)=>b.modified.localeCompare(a.modified)))}catch{setStatus('Could not read saved projects.')}}
 const active=project.objects.filter(o=>selected.includes(o.id)),object=active[0]
 const update=(change:Partial<CampusObject>)=>edit(p=>({...p,objects:p.objects.map(o=>selected.includes(o.id)?{...o,...change}:o)}))
 const remove=()=>{if(active.some(o=>!o.locked)){edit(p=>({...p,objects:p.objects.filter(o=>o.locked||!selected.includes(o.id))}));select([])}}
 const insert=(item:CampusObject)=>{edit(p=>({...p,objects:[...p.objects,item]}));select([item.id]);setMode('select')}
 const place=(data:string,x:number,y:number)=>{try{
  const {category,name,width,length,rotation}=JSON.parse(data)
  if(!Object.hasOwn(catalog,category)||typeof name!=='string'||!name.trim()||name.length>200)return
  const item=makeObject(category,name,x,y)
  if(Number.isFinite(width)&&width>0)item.width=width
  if(Number.isFinite(length)&&length>0)item.length=length
  if(Number.isFinite(rotation))item.rotation=rotation
  insert(item)
 }catch{setStatus('Choose an object from the library to place it.')}} 
 const paste=(values:CampusObject[])=>{
  if(!values.length)return
  const groups=new Map<string,string>()
  const objects=values.map(o=>{if(o.group&&!groups.has(o.group))groups.set(o.group,crypto.randomUUID());return {...o,id:crypto.randomUUID(),x:o.x+step,y:o.y+step,group:o.group?groups.get(o.group):undefined,locked:false}})
  edit(p=>({...p,objects:[...p.objects,...objects]}));select(objects.map(o=>o.id))
 }
 const align=(axis:'x'|'y')=>{const value=active[0]?.[axis];if(value!==undefined)edit(p=>({...p,objects:p.objects.map(o=>selected.includes(o.id)&&!o.locked?{...o,[axis]:value}:o)}))}
 const save=()=>projects.save(project).then(()=>{setReady(true);setStatus('Saved locally')},()=>setStatus('Could not save locally. Export JSON to keep your changes.'))
 useEffect(()=>{
  const listener=(e:KeyboardEvent)=>{
   if(panel||(e.target instanceof HTMLElement&&e.target.closest('input,select,textarea,[contenteditable]')))return
   const key=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey
   if(mod&&['z','y','a','c','v','d','s'].includes(key)){
    e.preventDefault()
    if(key==='z')e.shiftKey?redo():undo()
    if(key==='y')redo()
    if(key==='a')select(project.objects.filter(o=>!o.hidden).map(o=>o.id))
    if(key==='c')clipboard.current=active
    if(key==='v')paste(clipboard.current)
    if(key==='d')paste(active)
    if(key==='s')void save()
   }else if(key==='delete'||key==='backspace'){e.preventDefault();remove()}
   else if(key==='escape'){select([]);setMode('select')}
   else if(key==='v')setMode('select')
   else if(key==='h')setMode('pan')
   else if(key==='m')setMode('measure')
   else if(['arrowup','arrowdown','arrowleft','arrowright'].includes(key)&&active.some(o=>!o.locked)){
    e.preventDefault();const n=grid?step:.1
    edit(p=>({...p,objects:p.objects.map(o=>selected.includes(o.id)&&!o.locked?{...o,x:o.x+(key==='arrowright'?n:key==='arrowleft'?-n:0),y:o.y+(key==='arrowdown'?n:key==='arrowup'?-n:0)}:o)}))
   }
  }
  window.addEventListener('keydown',listener);return()=>window.removeEventListener('keydown',listener)
 })
 const launch=(next:typeof panel)=>{setPanel(next);if(next==='projects'||next==='compare')void refresh()}
 const setTool=(next:Mode)=>{setView('2D');setMode(next)}
 const background=(patch:Partial<NonNullable<Project['background']>>)=>edit(p=>p.background?{...p,background:{...p.background,...patch}}:p)
 const alterZoom=(n:number)=>setZoom(z=>Math.min(4,Math.max(.25,Math.round((z+n)*100)/100)))
 const dimension=(label:string,key:'x'|'y'|'width'|'length'|'height',o:CampusObject)=><NumberField label={label} value={o[key]*unit} min={['x','y'].includes(key)?-10000:.01} change={n=>{if(!o.locked)update({[key]:n/unit})}}/>
 const unitName=unit===1?'m':'ft'
 const other=saved.find(p=>p.id===compare)
 return <main className="ui-page app">
  <header className="brandbar">
   <div className="brand"><div className="brand-icon"><Building2 size={22}/></div><div><strong>PUP QC</strong><span>Campus Planner</span></div></div>
   <div className="project-title"><input aria-label="Project name" key={project.name} defaultValue={project.name} maxLength={120} onBlur={e=>{const name=e.target.value.trim();if(name&&name!==project.name)edit(p=>({...p,name}));else e.target.value=project.name}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}/><span role="status">{status}</span></div>
   <div className="brand-actions"><Button aria-label="Toggle color theme" title="Toggle color theme" onClick={()=>setDark(!dark)}>{dark?<Sun size={17}/>:<Moon size={17}/>}</Button><Button aria-label="Settings" title="Settings" onClick={()=>launch('settings')}><Settings2 size={17}/></Button></div>
  </header>
  <nav className="toolbar" aria-label="Project toolbar">
   <Button tone="positive" onClick={()=>launch('new')}><Plus size={16}/> New</Button>
   <Button onClick={()=>launch('projects')}><FolderOpen size={16}/> Open</Button>
   <Button tone="positive" onClick={save}><Save size={16}/> Save</Button>
   <span className="separator"/>
   <Button aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!past.length} onClick={undo}><Undo2 size={17}/></Button>
   <Button aria-label="Redo" title="Redo (Ctrl+Shift+Z)" disabled={!future.length} onClick={redo}><Redo2 size={17}/></Button>
   <span className="separator"/>
   <Button onClick={()=>importInput.current?.click()}><Upload size={16}/> Import</Button>
   <select aria-label="Export format" value={exportType} onChange={e=>setExportType(e.target.value)}>{['json','png','svg','pdf'].map(t=><option key={t} value={t}>{t.toUpperCase()}</option>)}</select>
   <Button onClick={()=>exportProject(project,exportType).catch(()=>setStatus('Export failed. Try another format.'))}><Download size={16}/> Export</Button>
   <span className="toolbar-spacer"/>
   <div className="segmented" aria-label="Canvas view">{['2D','3D'].map(v=><Button key={v} aria-pressed={view===v} onClick={()=>setView(v)}>{v==='3D'?<Box size={15}/>:<Grid2X2 size={15}/>} {v} View</Button>)}</div>
  </nav>
  <div className="editor" style={{gridTemplateColumns:(left?leftWidth:38)+'px minmax(0,1fr) '+(right?rightWidth:38)+'px'}}>
   <aside className="ui-panel sidebar library">
    <div className="sidebar-head">{left&&<strong>Object library</strong>}<Button title={left?'Collapse library':'Expand library'} aria-label={left?'Collapse library':'Expand library'} onClick={()=>setLeft(!left)}>{left?<ChevronLeft size={15}/>:<ChevronRight size={15}/>}</Button></div>
    {left&&<><label className="search"><Search size={16}/><input aria-label="Search objects" placeholder="Search objects…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <label className="ui-field category"><span>Category</span><select value={category} onChange={e=>setCategory(e.target.value as Category|'All')}>{['All',...categories].map(c=><option key={c}>{c}</option>)}</select></label>
    <div className="library-items">{categories.filter(c=>category==='All'||category===c).map(c=>{const items=catalog[c].filter(name=>name.toLowerCase().includes(query.trim().toLowerCase()));const Icon=icons[c];return items.length>0&&<section key={c}><h3>{c}</h3><div className="object-grid">{items.map(name=><button type="button" className="ui-button object-card" data-tone="outline" key={name} draggable aria-label={'Add '+name} title={'Add '+name} onDragStart={e=>e.dataTransfer.setData('text/plain',JSON.stringify({category:c,name}))} onClick={()=>insert(makeObject(c,name,project.width/2,project.length/2))}><span style={{color:palette[c]}}><Icon size={23}/></span>{name}</button>)}</div></section>})}
    {!categories.some(c=>(category==='All'||category===c)&&catalog[c].some(name=>name.toLowerCase().includes(query.trim().toLowerCase())))&&<p className="muted">No matching objects.</p>}
    </div>
    <Button className="custom" tone="positive" onClick={()=>{const name=window.prompt('Custom object name');if(name?.trim())insert(makeObject(category==='All'?'Buildings':category,name.trim().slice(0,120),project.width/2,project.length/2))}}><Plus size={15}/> Custom object</Button>
    <input type="range" aria-label="Library width" min="195" max="340" value={leftWidth} onChange={e=>setLeftWidth(+e.target.value)}/></>}
   </aside>
   <section className="workspace" aria-label="Campus workspace">
    <div className="workspace-head"><div><strong>Campus workspace</strong><span className="ui-badge unofficial">Unofficial layout</span></div><Button aria-label="Toggle fullscreen" title="Toggle fullscreen" onClick={()=>{const operation=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();operation.catch(()=>setStatus('Fullscreen is unavailable.'))}}><Maximize size={16}/></Button></div>
    <div className="workspace-body">
     {view==='2D'?<Plan zoom={zoom} mode={mode} grid={grid} step={step} unit={unit} onDrop={place}/>:<Suspense fallback={<p className="loading">Loading 3D preview…</p>}><Preview project={project} onError={fallback}/></Suspense>}
     {view==='2D'&&<div className="tools">{([{id:'select',icon:MousePointer2,label:'Select (V)'},{id:'pan',icon:Hand,label:'Pan (H)'},{id:'measure',icon:Ruler,label:'Measure (M)'},{id:'building',icon:Building2,label:'Draw building'},{id:'path',icon:Waypoints,label:'Draw pathway'},{id:'boundary',icon:Maximize,label:'Draw campus boundary'}] as const).map(({id,icon:Icon,label})=><Button key={id} aria-label={label} title={label} aria-pressed={mode===id} onClick={()=>setTool(id)}><Icon size={17}/></Button>)}</div>}
     {view==='2D'&&<div className="canvas-note">{mode==='select'?'Drag objects from the library or click to add.':mode==='pan'?'Drag the canvas to pan.':mode==='measure'?'Click two points on the canvas.':'Click to add vertices, then choose Finish drawing.'}</div>}
     {view==='3D'&&<div className="canvas-note">Drag to orbit · Scroll to zoom · Right-drag to pan</div>}
    </div>
    <footer className="workspace-footer">
     <Button aria-label="Zoom out" title="Zoom out" onClick={()=>alterZoom(-.15)} disabled={view==='3D'}><Minus size={15}/></Button>
     <Button title="Reset zoom" onClick={()=>setZoom(1)} disabled={view==='3D'}>{Math.round(zoom*100)}%</Button>
     <Button aria-label="Zoom in" title="Zoom in" onClick={()=>alterZoom(.15)} disabled={view==='3D'}><Plus size={15}/></Button>
     <label className="ui-choice"><input type="checkbox" checked={grid} onChange={e=>setGrid(e.target.checked)}/> Grid</label>
     <span>{(step*unit).toFixed(1)} {unitName} / grid interval</span>
     <Button onClick={()=>launch('statistics')}><Layers size={15}/> {project.objects.length} objects</Button>
    </footer>
   </section>
   <aside className="ui-panel sidebar properties">
    <div className="sidebar-head">{right&&<strong>Inspector</strong>}<Button aria-label={right?'Collapse inspector':'Expand inspector'} onClick={()=>setRight(!right)}>{right?<ChevronRight size={15}/>:<ChevronLeft size={15}/>}</Button></div>
    {right&&<>
    <div className="segmented">{['properties','layers'].map(t=><Button key={t} aria-pressed={inspector===t} onClick={()=>setInspector(t)}>{t==='properties'?'Properties':'Layers'}</Button>)}</div>
    <div className="inspector-content">
    {inspector==='layers'?<ul className="layer-list">{[...project.objects].sort((a,b)=>b.layer-a.layer).map(o=><li key={o.id}><Button title={o.name} aria-pressed={selected.includes(o.id)} onClick={e=>select(e.shiftKey?[...new Set([...selected,o.id])]:[o.id])}>{o.name}</Button><span>{o.layer}{o.hidden?' · Hidden':''}{o.locked?' · Locked':''}</span></li>)}</ul>:object?<>
     <p className="muted">{active.length>1?active.length+' objects selected':object.category}</p>
     <fieldset disabled={object.locked||active.length!==1}>
     <label className="ui-field"><span>Name</span><input key={object.id+object.name} defaultValue={object.name} maxLength={120} onBlur={e=>{const name=e.target.value.trim();if(name&&name!==object.name)update({name});else e.target.value=object.name}}/></label>
     <div className="pair">{dimension('X ('+unitName+')','x',object)}{dimension('Y ('+unitName+')','y',object)}{dimension('Width ('+unitName+')','width',object)}{dimension('Length ('+unitName+')','length',object)}{dimension('Height ('+unitName+')','height',object)}<NumberField label="Rotation (°)" value={object.rotation} change={rotation=>update({rotation})}/></div>
     {object.floors!==undefined&&<NumberField label="Floors" min={1} max={30} step={1} value={object.floors} change={floors=>update({floors:Math.round(floors)})}/>}
     <div className="pair"><label className="ui-field"><span>Color</span><input type="color" value={object.color} onChange={e=>update({color:e.target.value})}/></label><label className="ui-field"><span>Material</span><select value={object.material} onChange={e=>update({material:e.target.value})}>{['Matte','Polished','Metal'].map(m=><option key={m}>{m}</option>)}</select></label></div>
     <p className="muted">Footprint {(footprintArea(object)*unit*unit).toFixed(2)} {unitName}²</p>
     </fieldset>
     <NumberField label="Layer order" value={object.layer} step={1} change={layer=>update({layer:Math.round(layer)})}/>
     {([{key:'locked',label:'Lock objects'},{key:'hidden',label:'Hide objects'},{key:'accessible',label:'Mark accessible'}] as const).map(({key,label})=><label className="ui-choice" key={key}><input type="checkbox" checked={active.every(o=>o[key])} onChange={e=>update({[key]:e.target.checked})}/>{label}</label>)}
     <div className="inspector-actions"><Button tone="info" onClick={()=>paste(active)}><Copy size={15}/> Duplicate</Button><Button tone="danger" disabled={active.every(o=>o.locked)} onClick={remove}>Delete</Button></div>
     {active.length>1&&<div className="inspector-actions"><Button tone="info" onClick={()=>align('x')}>Align X</Button><Button tone="info" onClick={()=>align('y')}>Align Y</Button><Button tone="info" onClick={()=>update({group:crypto.randomUUID()})}>Group</Button></div>}
     {active.some(o=>o.group)&&<Button onClick={()=>{const groups=new Set(active.map(o=>o.group).filter(Boolean));edit(p=>({...p,objects:p.objects.map(o=>groups.has(o.group)?{...o,group:undefined}:o)}))}}>Ungroup</Button>}
    </>:<><div className="empty"><Layers size={25}/><strong>No selection</strong><p>Select an object on the canvas to edit its properties.</p></div><Button onClick={()=>launch('settings')}><Settings2 size={15}/> Campus settings</Button></>}
    </div>
    <input type="range" aria-label="Inspector width" min="210" max="350" value={rightWidth} onChange={e=>setRightWidth(+e.target.value)}/>
    </>}
   </aside>
  </div>
  <footer className="app-footer"><span>Projects are stored in this browser. Clearing browser data can remove them.</span><Button onClick={()=>launch('compare')}>Compare layouts</Button></footer>
  <input hidden ref={importInput} type="file" accept=".json,application/json" onChange={async e=>{const input=e.currentTarget,file=input.files?.[0];input.value='';if(file)try{if(file.size>25_000_000)throw Error('Project file exceeds 25 MB.');const p=parseProject(await file.text());open(p);setZoom(1);setTool('select')}catch(error){setStatus(error instanceof Error?error.message:'Could not import project.')}}}/>
  <input hidden ref={backgroundInput} type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const input=e.currentTarget,f=input.files?.[0];input.value='';if(!f)return;if(f.size>10_000_000||!['image/png','image/jpeg','image/webp'].includes(f.type)){setStatus('Choose a PNG, JPEG or WebP image under 10 MB.');return}const r=new FileReader();r.onerror=()=>setStatus('Could not read the background image.');r.onload=()=>{const src=String(r.result),img=new Image();img.onload=()=>edit(p=>({...p,background:{src,x:0,y:0,opacity:.65,scale:p.width/img.width}}));img.onerror=()=>setStatus('Could not decode the background image.');img.src=src};r.readAsDataURL(f)}}/>
  <dialog ref={dialog} className="ui-dialog modal" onCancel={()=>setPanel(null)} aria-labelledby="dialog-title">
   <div className="dialog-head"><h2 id="dialog-title">{{new:'New project',projects:'Local projects',settings:'Campus settings',statistics:'Campus statistics',compare:'Compare layouts'}[panel??'projects']}</h2><Button aria-label="Close dialog" onClick={()=>setPanel(null)}><X size={17}/></Button></div>
   {panel==='new'&&<div className="dialog-content">
    <Button tone="positive" onClick={()=>{open(makeProject());setZoom(1);setTool('select');setPanel(null)}}>Blank campus</Button>
    <Thumbnail project={conceptPreview}/>
    <p className="muted">A fictional campus with an entrance plaza, connected walks and buildings around a central lawn.</p>
    <Button tone="positive" onClick={()=>{open(sample());setZoom(1);setTool('select');setPanel(null)}}>Use courtyard concept</Button>
   </div>}
   {panel==='settings'&&<div className="dialog-content">
    <div className="pair"><NumberField label="Campus width (m)" min={1} value={project.width} change={width=>edit(p=>({...p,width}))}/><NumberField label="Campus length (m)" min={1} value={project.length} change={length=>edit(p=>({...p,length}))}/><NumberField label="Grid interval (m)" min={.25} max={100} value={step} change={setStep}/><label className="ui-field"><span>Display units</span><select value={unit} onChange={e=>setUnit(+e.target.value)}><option value={1}>Meters</option><option value={3.280839895}>Feet</option></select></label></div>
    <h3>Map background</h3><p className="muted">Upload a map, satellite image or blueprint you have permission to use. Adjust the scale in meters per image pixel.</p>
    <Button tone="positive" onClick={()=>backgroundInput.current?.click()}><Upload size={16}/> Upload map</Button>
    {project.background&&<><div className="pair"><NumberField label="X offset (m)" value={project.background.x} change={x=>background({x})}/><NumberField label="Y offset (m)" value={project.background.y} change={y=>background({y})}/><NumberField label="Scale (m/px)" value={project.background.scale} min={.000001} step={.001} change={scale=>background({scale})}/><NumberField label="Opacity" value={project.background.opacity} min={0} max={1} change={opacity=>background({opacity})}/></div><Button tone="danger" onClick={()=>edit(p=>({...p,background:undefined}))}>Remove map</Button></>}
    <p><a href="https://www.openstreetmap.org/search?query=Polytechnic%20University%20of%20the%20Philippines%20Quezon%20City" target="_blank" rel="noreferrer">Find PUP QC on OpenStreetMap</a> · © OpenStreetMap contributors</p>
   </div>}
   {panel==='projects'&&<div className="dialog-content">
    <p className="muted">Keep a JSON export as a portable backup.</p>
    {!saved.length&&<p>No saved projects.</p>}
    {saved.map(p=><div className="project-row" key={p.id}><div><strong>{p.name}</strong><small>Created {displayDate(p.created)} · Updated {displayDate(p.modified)}</small></div><div className="inspector-actions">
     <Button onClick={()=>{open(p);setPanel(null);setZoom(1);setTool('select')}}>Open</Button>
     <Button tone="info" onClick={async()=>{const name=window.prompt('Project name',p.name)?.trim().slice(0,120);if(!name)return;const next={...p,name,modified:new Date().toISOString()};try{if(p.id===project.id)edit(current=>({...current,name}));await projects.save(next);await refresh()}catch{setStatus('Could not rename project.')}}}>Rename</Button>
     <Button tone="positive" onClick={()=>{open({...p,...makeProject(p.name+' copy'),width:p.width,length:p.length,objects:p.objects});setPanel(null)}}>Duplicate</Button>
     <Button tone="danger" onClick={async()=>{if(!window.confirm('Delete '+p.name+' from this browser?'))return;try{await projects.remove(p.id);if(p.id===project.id)open(makeProject());await refresh()}catch{setStatus('Could not delete project.')}}}>Delete</Button>
    </div></div>)}
   </div>}
   {panel==='statistics'&&<div className="dialog-content"><Statistics project={project} unit={unit}/><Button onClick={()=>download(new Blob([JSON.stringify(summary(project.objects),null,2)],{type:'application/json'}),'campus-summary.json')}>Download object summary</Button></div>}
   {panel==='compare'&&<div className="dialog-content"><label className="ui-field"><span>Compare with saved project</span><select value={compare} onChange={e=>setCompare(e.target.value)}><option value="">Choose a project</option>{saved.filter(p=>p.id!==project.id).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><div className="pair"><div><h3>{project.name}</h3><Thumbnail project={project}/><Statistics project={project} unit={unit}/></div>{other&&other.id!==project.id&&<div><h3>{other.name}</h3><Thumbnail project={other}/><Statistics project={other} unit={unit}/></div>}</div></div>}
  </dialog>
 </main>
}
function Thumbnail({project}:{project:Project}){
 return <svg className="thumbnail" role="img" aria-label={project.name+' overhead layout'} viewBox={`0 0 ${project.width} ${project.length}`}>
 {project.boundary?<polygon points={boundaryPoints(project)!.map(p=>p.x+','+p.y).join(' ')} fill="#e8eeeb"/>:<rect width={project.width} height={project.length} fill="#e8eeeb"/>}
 {[...project.objects].filter(o=>!o.hidden).sort((a,b)=>a.layer-b.layer).map(o=>o.outline?<polygon key={o.id} points={corners(o).map(p=>p.x+','+p.y).join(' ')} fill={o.color}/>:<rect key={o.id} x={-o.width/2} y={-o.length/2} width={o.width} height={o.length} fill={o.color} stroke="#293b38" strokeWidth=".15" transform={`translate(${o.x} ${o.y}) rotate(${o.rotation})`}/>)}
 </svg>
}
function Statistics({project,unit}:{project:Project;unit:number}){
 const maxCells=160,cell=Math.max(project.width,project.length)/maxCells,cols=Math.ceil(project.width/cell),rows=Math.ceil(project.length/cell),occupied=new Uint8Array(cols*rows)
 const boundary=boundaryPoints(project)
 for(const o of project.objects){
  const outline=o.outline?corners(o):undefined
  const radius=Math.hypot(o.width,o.length)/2,r=o.rotation*Math.PI/180,c=Math.cos(r),s=Math.sin(r)
  for(let y=Math.max(0,Math.floor((o.y-radius)/cell));y<Math.min(rows,Math.ceil((o.y+radius)/cell));y++)
   for(let x=Math.max(0,Math.floor((o.x-radius)/cell));x<Math.min(cols,Math.ceil((o.x+radius)/cell));x++){
    const dx=Math.min((x+.5)*cell,project.width)-o.x,dy=Math.min((y+.5)*cell,project.length)-o.y
    const px=dx+o.x,py=dy+o.y
    if(boundary&&!contains(boundary,px,py))continue
    if(outline?contains(outline,px,py):Math.abs(dx*c+dy*s)<=o.width/2&&Math.abs(dy*c-dx*s)<=o.length/2)occupied[y*cols+x]=1
   }
 }
 const total=project.boundary?polygonArea(project.boundary)*project.width*project.length:project.width*project.length,used=Math.min(total,occupied.reduce((sum,value)=>sum+value,0)*cell*cell)
 const area=(n:number)=>(n*unit*unit).toLocaleString('en-PH',{maximumFractionDigits:1})+(unit===1?' m²':' ft²')
 return <><dl className="stats"><dt>Campus area</dt><dd>{area(total)}</dd><dt>Occupied area (estimate)</dt><dd>{area(used)}</dd><dt>Available area (estimate)</dt><dd>{area(total-used)}</dd><dt>Building footprints</dt><dd>{area(project.objects.filter(o=>o.category==='Buildings').reduce((n,o)=>n+footprintArea(o),0))}</dd><dt>Accessible objects</dt><dd>{project.objects.filter(o=>o.accessible).length}</dd><dt>Total objects</dt><dd>{project.objects.length}</dd></dl><h3>Object summary</h3><dl className="stats">{Object.entries(summary(project.objects)).sort().map(([name,count])=><div key={name}><dt>{name}</dt><dd>{count}</dd></div>)}</dl></>
}