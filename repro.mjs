import {build} from 'esbuild';
import path from 'node:path';
import {createRequire} from 'node:module';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const webpack=require('webpack');
const sourceRoot=path.resolve(process.argv[2] ?? '../module-federation__core');
await build({entryPoints:[sourceRoot+'/packages/manifest/src/ModuleHandler.ts'],outfile:'module-handler.cjs',bundle:true,platform:'node',format:'cjs',packages:'external',plugins:[{name:'unused-dts-adapter',setup(b){
 b.onResolve({filter:/^@module-federation\/dts-plugin\/core$/},()=>({path:'dts',namespace:'fixture'}));
 b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:`export const isTSProject=()=>{throw new Error('Unexpected DTS call')}; export const retrieveTypesAssetsInfo=isTSProject;`,loader:'js'}));
}}]});
const {ModuleHandler}=require('./module-handler.cjs');
const fixture=mkdtempSync(path.join(tmpdir(),'native-sharing-'));
writeFileSync(path.join(fixture,'index.js'),"import('./shared.js').then(x=>console.log(x.default));\n");
writeFileSync(path.join(fixture,'shared.js'),"export default 'fixture';\n");
for(const eager of [false,true]){
 const options={name:'host',shared:{'./shared.js':{shareKey:'shared',version:'1.0.0',requiredVersion:'1.0.0',eager}}};
 const compiler=webpack({mode:'development',context:fixture,entry:'./index.js',output:{path:path.join(fixture,String(eager)),filename:'main.js'},plugins:[new webpack.container.ModuleFederationPlugin(options)]});
 const stats=await new Promise((resolve,reject)=>compiler.run((err,stats)=>err?reject(err):resolve(stats)));
 await new Promise((resolve,reject)=>compiler.close(err=>err?reject(err):resolve()));
 assert.equal(stats.hasErrors(),false,stats.toString({all:false,errors:true}));
 const modules=stats.toJson({all:false,modules:true,nestedModules:true,reasons:true}).modules;
 const shared=Object.values(new ModuleHandler(options,modules,{bundler:'webpack'}).collect().sharedMap);
 console.log(JSON.stringify({eager,shared:shared.map(s=>({name:s.name,layer:s.layer,id:s.id}))},null,2));
 assert.equal(shared.length,2);
 assert.deepEqual(shared.map(s=>s.layer).sort(),[String(eager),undefined].sort());
}
console.log('Actual native Webpack compilations each produce two collector entries for one unlayered share.');
