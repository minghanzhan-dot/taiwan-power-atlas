import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { regionsResponse } from "./regions.mjs";

const target=new URL("./_site/",import.meta.url);
const previous=new URL("https://minghanzhan-dot.github.io/taiwan-power-atlas/regions.json");
const names=["北部","中部","南部","東部"];
function valid(s){
  return /^\d{8}T\d{6}$/.test(s?.time)&&names.every(n=>
    s.regions?.[n]?.length===2&&s.regions[n].every(v=>Number.isFinite(v)&&v>=0));
}
let observation=JSON.parse(await readFile(new URL("./regions.json",import.meta.url),"utf8"));
let upstream=await regionsResponse();
if(!upstream.ok){
  // Keep the last public timestamp during upstream downtime, including across code updates.
  if(process.env.GITHUB_EVENT_NAME==="schedule")throw Error("Taipower did not return all four regions; keeping the published site.");
  try{upstream=await fetch(previous,{signal:AbortSignal.timeout(8000)});}catch{}
}
if(upstream.ok){
  const next=await upstream.json();
  if(valid(next)&&next.time>=observation.time)observation=next;
}
if(!valid(observation))throw Error("Regional observation is incomplete");
await mkdir(target,{recursive:true});
await copyFile(new URL("./index.html",import.meta.url),new URL("index.html",target));
await writeFile(new URL("regions.json",target),JSON.stringify(observation)+"\n");
console.log("Public map observation: "+observation.time);
