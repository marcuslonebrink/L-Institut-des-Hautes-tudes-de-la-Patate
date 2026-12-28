import schemaDocument from "../../content/schema/content-pack.v1.schema.json" with { type: "json" };
import type { Diagnostic } from "./types.ts";

type Schema = { [key: string]: any };
const schema: Schema = schemaDocument;
const supported = new Set(["$schema","$id","$defs","$ref","title","description","type","required","properties","additionalProperties","enum","const","minLength","maxLength","pattern","format","items","minItems","maxItems","uniqueItems","minimum","maximum"]);
const allowedTypes = new Set(["object","array","string","integer","boolean"]);
const isObject = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x) &&
  (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null);
export const ptr = (base: string, key: string | number) => base + "/" + String(key).replace(/~/g,"~0").replace(/\//g,"~1");
export const canonical = (value: any): string => {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (isObject(value)) return "{" + Object.keys(value).sort().map(k=>JSON.stringify(k)+":"+canonical(value[k])).join(",") + "}";
  return JSON.stringify(value);
};

function resolveRef(ref: string): Schema {
  const match = /^#\/\$defs\/([A-Za-z][A-Za-z0-9]*)$/.exec(ref);
  if (!match || !Object.hasOwn(schema.$defs, match[1])) throw new Error("Unresolved schema reference: " + ref);
  return schema.$defs[match[1]];
}

/** Intentionally implements only the keywords used in our own v1 schema.
 * Unknown keywords fail at module load rather than being silently ignored.
 * This is not a general-purpose JSON Schema engine.
 */
function checkDefinition(def: Schema) {
  for (const key of Object.keys(def)) if (!supported.has(key)) throw new Error("Unsupported schema keyword: " + key);
  if (def.$ref) {
    resolveRef(def.$ref);
    if (Object.keys(def).some(k=>k!=="$ref"&&k!=="description"&&k!=="title")) throw new Error("Unsupported $ref sibling");
  }
  if (def.type && !allowedTypes.has(def.type)) throw new Error("Unsupported schema type: "+def.type);
  if (def.format && !["date","uri"].includes(def.format)) throw new Error("Unsupported format: "+def.format);
  if (def.additionalProperties!==undefined && def.additionalProperties!==false) throw new Error("Unsupported additionalProperties");
  if (def.pattern) new RegExp(def.pattern,"u");
  for (const child of Object.values(def.properties || {})) checkDefinition(child as Schema);
  for (const child of Object.values(def.$defs || {})) checkDefinition(child as Schema);
  if (def.items) checkDefinition(def.items);
}
checkDefinition(schema);
function validDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || s.startsWith("0000-")) return false;
  const d=new Date(s+"T00:00:00.000Z");
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10)===s;
}
function validUri(s: string): boolean {
  if (/\s|[\u0000-\u001f\\]/u.test(s)) return false;
  try { const u=new URL(s); return u.protocol==="https:"&&!!u.hostname&&!u.username&&!u.password; } catch {return false;}
}
const typeMatches=(value: unknown,type: string): boolean=>{
  switch(type){
    case "object": return isObject(value);
    case "array": return Array.isArray(value);
    case "string": return typeof value==="string";
    case "integer": return Number.isSafeInteger(value);
    case "boolean": return typeof value==="boolean";
    default: throw new Error("Unsupported schema type");
  }
};

export function validateStructure(input: unknown): Diagnostic[] {
  const issues: Diagnostic[]=[];
  const fail=(code:string,path:string,message:string)=>issues.push({severity:"error",code:"schema."+code,path,message});
  function walk(value: any, def: Schema, path: string) {
    if (def.$ref) {walk(value, resolveRef(def.$ref), path); return;}
    if (def.type&&!typeMatches(value,def.type)) {fail("type",path,"Förväntad typ: "+def.type);return;}
    if (Object.hasOwn(def,"const") && value!==def.const) fail("const",path,"Otillåtet konstantvärde.");
    if (def.enum && !def.enum.includes(value)) fail("enum",path,"Otillåtet värde.");
    if (typeof value==="string"){
      const len=[...value].length;
      if(def.minLength!==undefined&&len<def.minLength)fail("minLength",path,"För kort text.");
      if(def.maxLength!==undefined&&len>def.maxLength)fail("maxLength",path,"För lång text.");
      if(def.pattern&&!new RegExp(def.pattern,"u").test(value))fail("pattern",path,"Värdet har fel format.");
      if(def.format==="date"&&!validDate(value))fail("date",path,"Ogiltigt kalenderdatum.");
      if(def.format==="uri"&&!validUri(value))fail("uri",path,"Ogiltig HTTPS-adress.");
    }
    if(typeof value==="number"){
      if(def.minimum!==undefined&&value<def.minimum)fail("minimum",path,"För litet värde.");
      if(def.maximum!==undefined&&value>def.maximum)fail("maximum",path,"För stort värde.");
    }
    if(Array.isArray(value)){
      if(def.minItems!==undefined&&value.length<def.minItems)fail("minItems",path,"För få poster.");
      if(def.maxItems!==undefined&&value.length>def.maxItems){fail("maxItems",path,"För många poster.");return;}
      if(def.uniqueItems){
        // All uniqueItems arrays in v1 contain reference IDs (strings).
        const seen=new Set<string>();
        for(let i=0;i<value.length;i++) if(typeof value[i]==="string"){
          if(seen.has(value[i]))fail("uniqueItems",ptr(path,i),"Duplicerad referens.");
          seen.add(value[i]);
        }
      }
      if(def.items) for(let i=0;i<value.length;i++) walk(value[i],def.items,ptr(path,i));
    }
    if(isObject(value)){
      const props=def.properties||{};
      for(const field of def.required||[]) if(!Object.hasOwn(value,field))fail("required",ptr(path,field),"Obligatoriskt fält saknas.");
      for(const field of Object.keys(value)){
        if(Object.hasOwn(props,field))walk(value[field],props[field],ptr(path,field));
        else if(def.additionalProperties===false)fail("additionalProperties",ptr(path,field),"Okänt fält.");
      }
    }
  }
  walk(input,schema,"");
  return issues;
}
