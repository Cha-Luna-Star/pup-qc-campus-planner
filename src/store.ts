import { create } from 'zustand'
import { openDB } from 'idb'
import { sample, type Project } from './model'
const database=()=>openDB('pup-qc-planner',1,{upgrade(db){db.createObjectStore('projects',{keyPath:'id'})}})
export const projects={
 async list(){return (await (await database()).getAll('projects')) as Project[]},
 async save(p:Project){await (await database()).put('projects',p)},
 async remove(id:string){await (await database()).delete('projects',id)},
}
interface Editor {
 project:Project; past:Project[]; future:Project[]; selected:string[]
 select:(ids:string[])=>void; open:(p:Project)=>void
 edit:(change:(p:Project)=>Project)=>void; undo:()=>void; redo:()=>void
}
export const useEditor=create<Editor>(set=>({
 project:sample(),past:[],future:[],selected:[],
 select:selected=>set({selected}),
 open:project=>set({project,past:[],future:[],selected:[]}),
 edit:change=>set(s=>({project:{...change(s.project),modified:new Date().toISOString()},past:[...s.past.slice(-39),s.project],future:[]})),
 undo:()=>set(s=>s.past.length?{project:s.past[s.past.length-1],past:s.past.slice(0,-1),future:[s.project,...s.future],selected:[]}:s),
 redo:()=>set(s=>s.future.length?{project:s.future[0],future:s.future.slice(1),past:[...s.past,s.project],selected:[]}:s),
}))