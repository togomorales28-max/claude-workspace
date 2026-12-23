// Simplifica y comprime (meshopt) un GLB: node optimize.mjs in out ratio
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {weld,simplify,dedup,prune,quantize,reorder,meshopt,resample} from '@gltf-transform/functions';import {MeshoptSimplifier,MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';import {statSync} from 'fs';
const [,,i,o,r='1']=process.argv;await MeshoptSimplifier.ready;await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});const d=await io.read(i);
const keep=d.getRoot().listNodes().map(n=>n.getName());
if(+r<1)await d.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:+r,error:.0012,lockBorder:false}));
await d.transform(meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:14,quantizeNormal:10,quantizeTexcoord:12}));
await io.write(o,d);let t=0;for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives())t+=p.getIndices().getCount()/3;console.log(o.split('/').pop(),(statSync(o).size/1e6).toFixed(2)+' MB',t,'tris');
