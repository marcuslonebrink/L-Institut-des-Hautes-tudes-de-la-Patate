import { readFile, realpath, stat } from "node:fs/promises";
import { dirname, resolve, relative, isAbsolute, sep } from "node:path";
import { validateContentPack } from "./validator.ts";
import { validatePackTransition } from "./transition.ts";
import type { AssetReader, ValidationMode } from "./types.ts";

const usage="Användning: node core/content/validate-cli.ts --mode fixture|draft|release [--previous <pack.json>] <pack.json>";
const args=process.argv.slice(2);
let mode:ValidationMode|undefined, previousPath:string|undefined, path:string|undefined;
for(let i=0;i<args.length;i++){
  const a=args[i];
  if(a==="--mode"&&!mode&&["fixture","draft","release"].includes(args[i+1]))mode=args[++i] as ValidationMode;
  else if(a==="--previous"&&!previousPath&&args[i+1]&&!args[i+1].startsWith("-"))previousPath=args[++i];
  else if(!a.startsWith("-")&&!path)path=a;
  else{console.error(usage);process.exit(2);}
}
if(!mode||!path){console.error(usage);process.exit(2);}
async function load(path:string){
  const absolute=await realpath(resolve(path)),root=dirname(absolute);
  const info=await stat(absolute);if(!info.isFile()||info.size>64*1024*1024)throw new Error("Ogiltig eller för stor paketfil.");
  const pack:unknown=JSON.parse(await readFile(absolute,"utf8"));
  const readAsset:AssetReader=async(assetPath)=>{
    const candidate=resolve(root,assetPath);
    try{
      const actual=await realpath(candidate),rel=relative(root,actual);
      // Protect against path traversal and symlinks to paths outside the package.
      if(rel===".."||rel.startsWith(".."+sep)||isAbsolute(rel))throw new Error("Bildfil utanför paketet.");
      const s=await stat(actual);
      if(!s.isFile()||s.size>10*1024*1024)throw new Error("Ogiltig bildfil.");
      return await readFile(actual);
    }catch(e){if((e as NodeJS.ErrnoException).code==="ENOENT")return null;throw e;}
  };
  return {pack,readAsset};
}
try{
  const loaded=await load(path);
  const result=await validateContentPack(loaded.pack,{mode,readAsset:loaded.readAsset});
  const diagnostics=[...result.diagnostics];
  if(previousPath){
    const old=await load(previousPath);
    const checkedOld=await validateContentPack(old.pack,{mode,readAsset:old.readAsset});
    diagnostics.push(...checkedOld.diagnostics.map(d=>({...d,path:"/previous"+d.path})));
    if(result.ok&&checkedOld.ok)diagnostics.push(...validatePackTransition(old.pack,loaded.pack).diagnostics);
  }
  const ok=!diagnostics.some(d=>d.severity==="error");
  console.log(JSON.stringify({ok,mode,errors:diagnostics.filter(d=>d.severity==="error").length,warnings:diagnostics.filter(d=>d.severity==="warning").length,diagnostics},null,2));
  process.exitCode=ok?0:1;
}catch{
  console.error("Paketfilen kunde inte läsas eller tolkas som JSON.");
  process.exitCode=2;
}
