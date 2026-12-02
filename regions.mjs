const SOURCE = "https://service.taipower.com.tw/data/opendata/apply/file/d006019/001.csv";
const regionNames = ["北部","中部","南部","東部"];

export function parseRegions(csv) {
  const lines = csv.replaceAll("\uFEFF","").trim().split(/\r?\n/);
  const columns = lines.shift().split(",").map(s=>s.trim().replaceAll('"',""));
  const fields = ["時間","區域","發電(萬瓩)","用電(萬瓩)"].map(k=>columns.indexOf(k));
  if(fields.includes(-1))throw Error("Unrecognized Taipower columns");
  const times=new Map();
  for(const line of lines){
    const parts=line.split(",").map(s=>s.trim().replace(/^"|"$/g,""));
    const [time,name,generation,demand]=fields.map(i=>parts[i]);
    if(!/^\d{8}T\d{6}$/.test(time)||!regionNames.includes(name))continue;
    if(![generation,demand].every(v=>/^\d+(?:\.\d+)?$/.test(v)))continue;
    const group=times.get(time)||{};group[name]=[Number(generation),Number(demand)];times.set(time,group);
  }
  for(const time of [...times.keys()].sort().reverse()){
    const regions=times.get(time);
    if(regionNames.every(n=>n in regions))return {time,regions};
  }
  throw Error("Four complete, simultaneous regions required");
}

let regionalCache;
export async function regionsResponse() {
  if(regionalCache&&Date.now()-regionalCache.saved<120000)return Response.json(regionalCache.data,{headers:{"Cache-Control":"no-store"}});
  try{
    const upstream=await fetch(SOURCE,{signal:AbortSignal.timeout(7500),headers:{Accept:"*/*"}});
    if(!upstream.ok)throw Error("Upstream unavailable");
    const data=parseRegions(await upstream.text());regionalCache={saved:Date.now(),data};
    return Response.json(data,{headers:{"Cache-Control":"no-store"}});
  }catch{
    return Response.json({error:"暫時無法取得台電分區資料"},{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
