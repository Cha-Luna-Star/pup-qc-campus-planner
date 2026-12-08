import {useEffect,useRef} from 'react'
import * as THREE from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {boundaryPoints,type Project} from './model'
import type {Point} from './geometry'
const shapeOf=(points:Point[])=>new THREE.Shape(points.map(p=>new THREE.Vector2(p.x,-p.y)))
export default function Preview({project,onError}:{project:Project;onError:()=>void}){
 const host=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  let renderer:THREE.WebGLRenderer
  try{renderer=new THREE.WebGLRenderer({antialias:true})}catch{onError();return}
  const container=host.current!,scene=new THREE.Scene()
  scene.background=new THREE.Color('#dde8e3')
  const camera=new THREE.PerspectiveCamera(45,1,.1,Math.max(project.width,project.length)*12)
  camera.position.set(project.width*.8,Math.max(project.width,project.length)*.85,project.length*.9)
  const controls=new OrbitControls(camera,renderer.domElement)
  controls.update()
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2))
  renderer.shadowMap.enabled=true
  container.append(renderer.domElement)
  scene.add(new THREE.HemisphereLight(0xffffff,0x657269,2.1))
  const sun=new THREE.DirectionalLight(0xffeee3,2.5)
  sun.position.set(-project.width,project.width,project.length)
  sun.castShadow=true
  const reach=Math.max(project.width,project.length)
  Object.assign(sun.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,far:reach*5})
  sun.shadow.mapSize.set(1024,1024)
  scene.add(sun)
  const boundary=boundaryPoints(project)
  const terrainGeometry=boundary?new THREE.ShapeGeometry(shapeOf(boundary.map(p=>({x:p.x-project.width/2,y:p.y-project.length/2})))):new THREE.PlaneGeometry(project.width,project.length)
  const terrain=new THREE.Mesh(terrainGeometry,new THREE.MeshStandardMaterial({color:0xc6d8bd}))
  const custom:THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>[]=[]
  terrain.rotation.x=-Math.PI/2
  terrain.receiveShadow=true
  scene.add(terrain)
  const objects=new Map<string,{geometry:THREE.BufferGeometry;material:THREE.MeshStandardMaterial;positions:THREE.Matrix4[]}>()
  for(const o of project.objects.filter(item=>!item.hidden)){
   const group=new THREE.Group()
   group.position.set(o.x-project.width/2,0,o.y-project.length/2)
   group.rotation.y=-o.rotation*Math.PI/180
   if(o.outline){
    const wallHeight=o.roof==='chapel'?o.height*.76:o.height
    const geometry=new THREE.ExtrudeGeometry(shapeOf(o.outline.map(p=>({x:p.x*o.width,y:p.y*o.length}))),{depth:wallHeight,bevelEnabled:false})
    const material=new THREE.MeshStandardMaterial({color:o.color,roughness:o.material==='Polished'?.26:.86,metalness:o.material==='Metal'?.65:0})
    const mesh=new THREE.Mesh(geometry,material)
    mesh.rotation.x=-Math.PI/2;mesh.castShadow=true;mesh.receiveShadow=true
    group.add(mesh);scene.add(group);custom.push(mesh)
    if(o.roof==='chapel'){
     const roofHeight=o.height-wallHeight
     const roof=new THREE.Mesh(new THREE.ConeGeometry(.53,roofHeight,48),new THREE.MeshStandardMaterial({color:'#663849'}))
     roof.scale.set(o.width,1,o.length)
     roof.position.y=wallHeight+roofHeight/2
     roof.castShadow=true;group.add(roof);custom.push(roof)
    }
    continue
   }
   const add=(shape:string,color:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{
    const key=JSON.stringify([shape,color,o.material])
    if(!objects.has(key)) objects.set(key,{geometry:shape==='sphere'?new THREE.SphereGeometry(.5,12,8):shape==='cylinder'?new THREE.CylinderGeometry(.5,.5,1,10):new THREE.BoxGeometry(1,1,1),material:new THREE.MeshStandardMaterial({color,roughness:o.material==='Polished'?.26:.86,metalness:o.material==='Metal'?.65:0}),positions:[]})
    const part=new THREE.Object3D();part.position.set(x,y,z);part.scale.set(w,h,d);group.add(part);part.updateWorldMatrix(true,false);objects.get(key)!.positions.push(part.matrixWorld.clone())
   }
   const {width:w,length:d,height:h,color}=o
   if(o.name==='Tree'||o.name==='Plant'){
    add('cylinder','#725743',0,h*.27,0,w*.17,h*.54,d*.17);add('sphere',color,0,h*.67,0,w,h*.66,d)
   }else if(o.category==='Furniture'&&o.name!=='Waiting shed'){
    add('box',color,0,h*.82,0,w,h*.18,d)
    for(const x of [-.38,.38])for(const z of [-.32,.32])add('box','#655344',w*x,h*.38,d*z,w*.09,h*.77,d*.12)
   }else{
    add('box',color,0,h/2,0,w,h,d)
    if(o.category==='Buildings'){
     const roofHeight=Math.max(.1,h*.06)
     add('box','#4f3442',0,h,0,w*1.05,roofHeight,d*1.05)
     if(o.roof==='gymnasium'){
      add('box','#657d85',0,h+roofHeight,0,w*.94,roofHeight,d*1.02)
      add('box','#748a91',0,h+roofHeight*1.8,0,w*.76,roofHeight,d*1.02)
     }
     const floors=o.floors??1
     for(let floor=0;floor<floors;floor++){
      const level=h*(floor+.55)/floors
      add('box','#b7d1d3',0,level,d*.502,w*.72,h*.23/floors,.03)
      add('box','#b7d1d3',w*.502,level,0,.03,h*.23/floors,d*.72)
     }
    }
   }
  }
  for(const {geometry,material,positions} of objects.values()){
   const mesh=new THREE.InstancedMesh(geometry,material,positions.length)
   positions.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
   mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh)
  }
  const render=()=>renderer.render(scene,camera)
  controls.addEventListener('change',render)
  const observer=new ResizeObserver(()=>{const w=Math.max(container.clientWidth,1),h=Math.max(container.clientHeight,1);renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();render()})
  observer.observe(container)
  return()=>{observer.disconnect();controls.dispose();for(const value of objects.values()){value.geometry.dispose();value.material.dispose()}for(const mesh of custom){mesh.geometry.dispose();mesh.material.dispose()}terrain.geometry.dispose();terrain.material.dispose();sun.shadow.dispose();renderer.dispose();renderer.domElement.remove()}
 },[project,onError])
 return <div className="canvas" ref={host}/>
}