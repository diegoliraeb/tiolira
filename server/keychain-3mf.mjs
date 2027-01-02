import {pipeline} from 'node:stream/promises';
import {prepareTracedCopy} from './three-mf-copy.mjs';
import {gunzipSync} from 'node:zlib';
import {readRecord} from './store.mjs';
import {keychains,keychainLayout,normalizeName} from '../lib/keychain-layout.mjs';
import {xmlMesh,zip} from '../lib/three-mf-archive.mjs';

// Keep shared glyphs, settings and previews separate from the private solids.
// A download loads just the chosen saint after the route's pilot access check.
const root='keychains/print-v2';
// A versioned index keeps previews and printed text on the same glyph set.
export const KEYCHAIN_LIBRARY=root+'/index-nonzero-1-standard-plate-tarcisio.json';
const outlineRoot=root+'/outline-v1';
export const KEYCHAIN_OUTLINES=outlineRoot+'/index-tarcisio.json';
export function keychainMeshKey(id,outline=false){
 if(!keychains.some(model=>model.id===id))throw Object.assign(Error('Santinho inválido.'),{status:400});
 if(outline)return outlineRoot+'/'+id+'.json';
 return root+'/'+id+(id==='sao-jose-dormindo'?'-standard-plate':'')+'.json';
}
const unavailable=()=>Object.assign(Error('Moldes indisponíveis.'),{status:503});
async function unpack(key){
 const encoded=(await readRecord(key))?.data?.gzip;
 if(!encoded)throw unavailable();
 return JSON.parse(gunzipSync(Buffer.from(encoded,'base64'),{maxOutputLength:16*1024*1024}));
}
let cached;
export async function loadKeychains(){
 if(cached)return cached;
 const {settings,glyphs,renders,glyphFormat}=await unpack(KEYCHAIN_LIBRARY);
 if(glyphFormat!=='manrope-nonzero-1')throw unavailable();
 if(!keychains.every(({id})=>renders?.[id]))throw unavailable();
 const outlines=Object.fromEntries(Object.entries(glyphs).map(([ch,{d,w,b,t}])=>[ch,{d,w,b,t}]));
 cached={library:{settings,glyphs},preview:{glyphs:outlines,renders}};
 return cached;
}
let outlinePreview;
export async function loadKeychainOutlines(){
 if(outlinePreview)return outlinePreview;
 const {renders,dimensions}=await unpack(KEYCHAIN_OUTLINES);
 const images={},sizes={};
 for(const {id} of keychains){
  const shape=dimensions?.[id];
  if(!renders?.[id]||!Array.isArray(shape?.view)||shape.view.length!==4||!shape.view.every(Number.isFinite)||
   ![shape.width,shape.height,shape.thickness].every(n=>Number.isFinite(n)&&n>0))throw unavailable();
  images[id]=renders[id];
  const {view,width,height,thickness}=shape;
  sizes[id]={view,width,height,thickness};
 }
 outlinePreview={renders:images,dimensions:sizes};
 return outlinePreview;
}
export async function loadKeychainModel(id,outline=false){
 const key=keychainMeshKey(id,outline);
 const [{library},mesh]=await Promise.all([loadKeychains(),unpack(key)]);
 if(mesh.parts?.length!==4||(mesh.outline===true)!==outline)throw unavailable();
 return {...library,[id]:mesh};
}

function raisedName(layout,font){
 const v=[],t=[];
 const round=n=>Math.round(n*100000)/100000;
 for(const {ch,x,y} of layout.letters){
  const mesh=font[ch].mesh,offset=v.length;
  for(const [u,w,z] of mesh.v)v.push([round(x+u*layout.size),round(y+w*layout.size),round(3.4+z*.8)]);
  for(const face of mesh.t)t.push(face.map(i=>offset+i));
 }
 return {v,t};
}

export function makeKeychain(library,id,input,blank=false){
 const model=keychains.find(item=>item.id===id);
 const invalid=()=>{throw Object.assign(Error('Confira o santo e o nome do chaveiro.'),{status:400});};
 if(!model||typeof blank!=='boolean'||(!blank&&(typeof input!=='string'||input.length>80)))invalid();
 const outline=library[id]?.outline===true;
 if(outline&&!blank)invalid();
 const name=blank?'':normalizeName(input);
 if(!blank&&!/^[\p{L}\p{N} .’'-]+$/u.test(name))invalid();
 const layout=blank?null:keychainLayout(model,name,library.glyphs);
 if(layout?.error)invalid();
 const title=outline?model.label+' - Sem base':blank?model.label:model.label+' - '+name;
 const filename='Click-Sanctis-'+id+'-'+(outline?'sem-base':blank?'sem-nome':name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'')+'.3mf';
 // A distinct name part shares the configured ink spool. Only server-owned
 // shapes are accepted, never uploaded XML, vertices or printer settings.
 const parts=[...library[id].parts];
 if(layout)parts.push(raisedName(layout,library.glyphs));
 const objects=[],components=[],config=[];
 let faces=0;
 for(const [index,part] of parts.entries()){
  const partId=1100+index,spool=index===4?model.ink+1:index+1;
  const label=index===4?'Nome - '+name:index===0?(outline?'Contorno e argola':'Base e argola'):'Relevo '+spool;
  objects.push('<object id="'+partId+'" type="model">'+xmlMesh(part)+'</object>');
  components.push('<component objectid="'+partId+'"/>');
  config.push('<part id="'+partId+'" subtype="normal_part"><metadata key="name" value="'+label+'"/><metadata key="extruder" value="'+spool+'"/><mesh_stat face_count="'+part.t.length+'" edges_fixed="0" degenerate_facets="0" facets_removed="0" facets_reversed="0" backwards_edges="0"/></part>');
  faces+=part.t.length;
 }
 const transform='1 0 0 0 1 0 0 0 1 128 128 0';
 const xml='<?xml version="1.0" encoding="UTF-8"?>';
 const content=xml+'<model xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021" unit="millimeter">'+
  '<metadata name="Application">BambuStudio-02.09.02.62</metadata><metadata name="BambuStudio:3mfVersion">1</metadata><metadata name="Title">'+title+'</metadata>'+
  '<resources>'+objects.join('')+'<object id="10" type="model" name="'+title+'"><components>'+components.join('')+'</components></object></resources>'+
  '<build><item objectid="10" transform="'+transform+'" printable="1"/></build></model>';
 const metadata=xml+'<config><object id="10"><metadata key="name" value="'+title+'"/><metadata key="extruder" value="1"/><metadata face_count="'+faces+'"/>'+config.join('')+
  '</object><plate><metadata key="plater_id" value="1"/><metadata key="plater_name" value="Click Sanctis"/><metadata key="locked" value="false"/><model_instance><metadata key="object_id" value="10"/><metadata key="instance_id" value="0"/><metadata key="identify_id" value="15"/></model_instance></plate>'+
  '<assemble><assemble_item object_id="10" instance_id="0" transform="'+transform+'" offset="0 0 0"/></assemble></config>';
 const profile={...library.settings,filament_colour:model.colors,filament_multi_colour:model.colors,
  ironing_type:'top',ironing_speed:'22',ironing_spacing:'0.1',ironing_flow:'10%',
  ironing_inset:'0.21',top_surface_pattern:'monotonicline',top_surface_speed:'28',
  top_surface_acceleration:['1000'],top_surface_line_width:'0.4',
  enable_support:'0',curr_bed_type:'Textured PEI Plate',
  flush_volumes_matrix:['0','500','440','650','300','0','340','490','280','330','0','500','230','300','300','0']};
 const bytes=zip([
  ['[Content_Types].xml',xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="config" ContentType="application/octet-stream"/></Types>'],
  ['_rels/.rels',xml+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'],
  ['3D/3dmodel.model',content],['Metadata/model_settings.config',metadata],['Metadata/project_settings.config',JSON.stringify(profile)]
 ]);
 return {bytes,filename};
}

// Use the same signed, privately registered copy that the admin inspector
// reads for catalog downloads. No personal account fields in the 3MF.
export async function serveKeychain(member,{saint,name,blank=false,outline=false},res,acceptance){
 if(typeof outline!=='boolean'||typeof blank!=='boolean'||(outline&&(blank||name!==undefined)))
  throw Object.assign(Error('Escolha um formato de chaveiro.'),{status:400});
 const library=await loadKeychainModel(saint,outline);
 const {bytes,filename}=makeKeychain(library,saint,name,blank||outline);
 const model=keychains.find(item=>item.id===saint);
 const product={id:'keychain-'+saint,name:'Chaveiro · '+model.label,collection:'click-sanctis'};
 const file=outline?{id:'outline',name:'Sem base · Contorno',filePath:outlineRoot+'/'+saint+'.3mf'}:
  {id:blank?'blank':'named',name:blank?'Base sem nome':'Base personalizada',filePath:root+'/'+saint+'.3mf'};
 const copy=await prepareTracedCopy({stream:new Blob([bytes]).stream(),member,product,file,acceptance});
 try{
  res.setHeader('Content-Type','model/3mf');
  res.setHeader('Content-Disposition','attachment; filename="'+filename+'"');
  res.setHeader('X-TioLira-Download-Code',copy.id);
  await pipeline(copy.stream,res);
  await copy.finish('streamed');
 }catch(error){
  await copy.finish('interrupted').catch(()=>{});
  if(res.headersSent||res.destroyed){if(!res.destroyed)res.destroy(error);return;}
  throw error;
 }finally{await copy.cleanup();}
}
