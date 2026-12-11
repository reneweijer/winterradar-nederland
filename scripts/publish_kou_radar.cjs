const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const path="data/latest.json", d=JSON.parse(fs.readFileSync(path,"utf8"));
const epoch=Date.parse(d.collected_at);assert.ok(Number.isFinite(epoch));
class SnapshotDate extends Date {constructor(...a){super(...(a.length?a:[epoch]));}static now(){return epoch;}}
const sandbox={window:{},document:{getElementById:()=>null},Date:SnapshotDate,Intl,console};
const code=fs.readFileSync("assets/kou-radar.js","utf8");
vm.runInNewContext(code,sandbox);
const engine=sandbox.window.KouRadar;
const start=new Intl.DateTimeFormat("sv-SE",{year:"numeric",month:"2-digit",day:"2-digit",timeZone:"Europe/Amsterdam"}).format(new SnapshotDate());
const locations={};
for(const [location,forecast,ensemble] of [["debilt",d.forecast,d.ensemble],["maarssen",d.forecast_maarssen,d.ensemble_snow_maarssen]]){
 const ctx={forecast,ensemble,snow:d.snow,indices:d.indices,snapshot:d,location};
 const near=engine.compute(ctx,"near",start),later=engine.compute(ctx,"later",start);
 for(const x of [near,later]){assert.ok(x.score===null||(x.score>=0&&x.score<=100));assert.ok(x.coverage>=0&&x.coverage<=100);}
 locations[location]={near,later,trends:{near:engine.trend(ctx,"near",near),later:engine.trend(ctx,"later",later)},dates:forecast?.daily?.time||[]};
}
d.kou_radar={schema:1,collected_at:d.collected_at,reference_date:start,engine_sha256:crypto.createHash("sha256").update(code).digest("hex"),locations};
fs.writeFileSync(path,JSON.stringify(d));
console.log(JSON.stringify(d.kou_radar));
