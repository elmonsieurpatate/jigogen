/**
 * « Arbre 3 » : des voies distinctes pour les fratries, l'écart entre générations
 * ouvert selon leur nombre, des détours autour des fiches et le contrôle final.
 * Fiches : { id, x, y, width, height, generation } (coin haut gauche) ; unions :
 * { id, x, y, generation, partnerNodes, childrenNodes }.
 */
const DEFAULTS = Object.freeze({ lanePitch: 16, lanePadding: 12, childClearance: 18,
  reservedSpace: 65, detourClearance: 10 });

// Coloration gloutonne d'intervalles ordonnés. Deux voies qui se chevauchent
// horizontalement reçoivent des pistes différentes, et les pistes sont réutilisées.
export function allocateTracks(intervals, padding = 12) {
  const lastEnd = [], assignments = new Map();
  const sorted = [...intervals].sort((a,b) => a.start-b.start || a.end-b.end || a.id.localeCompare(b.id));
  for (const {id,start,end} of sorted) {
    let track = lastEnd.findIndex(previousEnd => previousEnd + padding <= start);
    if (track < 0) track = lastEnd.length;
    lastEnd[track] = end;
    assignments.set(id,track);
  }
  return { assignments, count:lastEnd.length };
}

// Étape clé : agrandir chaque intervalle vertical UNIQUEMENT quand les voies
// de cette génération ne tiennent pas dans l'espace disponible.
export function adaptGenerationSpacing(input, options={}) {
  const cfg={...DEFAULTS,...options};
  const layout=structuredClone(input), nodes=Object.values(layout.nodes), unions=Object.values(layout.unions);
  const rows=new Map(), byTier=new Map(), lanes=new Map(), offsets=new Map();
  for(const n of nodes){const row=rows.get(n.generation)||{top:Infinity,bottom:-Infinity};
    row.top=Math.min(row.top,n.y);row.bottom=Math.max(row.bottom,n.y+n.height);rows.set(n.generation,row);}
  for(const u of unions){if(!u.childrenNodes?.length)continue;
    const tier=Math.min(...u.childrenNodes.map(c=>c.generation));
    const xs=[u.x,...u.childrenNodes.map(c=>c.x+c.width/2)];
    if(!byTier.has(tier))byTier.set(tier,[]);
    byTier.get(tier).push({id:u.id,start:Math.min(...xs),end:Math.max(...xs)});}
  let shift=0,previous=null;
  for(const gen of [...rows.keys()].sort((a,b)=>a-b)) {
    const assigned=allocateTracks(byTier.get(gen)||[],cfg.lanePadding);lanes.set(gen,assigned);
    if(previous!==null){const available=rows.get(gen).top-rows.get(previous).bottom;
      shift+=Math.max(0,cfg.lanePitch*assigned.count+cfg.reservedSpace-available);}
    offsets.set(gen,shift);previous=gen;
  }
  for(const n of nodes)n.y+=offsets.get(n.generation)||0;
  for(const u of unions){u.y+=offsets.get(u.generation)||0;
    u.partnerNodes=(u.partnerNodes||[]).map(n=>layout.nodes[n.id]);
    u.childrenNodes=(u.childrenNodes||[]).map(n=>layout.nodes[n.id]);
    if(u.childrenNodes.length){const tier=Math.min(...u.childrenNodes.map(c=>c.generation));
      const lane=lanes.get(tier).assignments.get(u.id)||0;
      u.busCoord=Math.min(...u.childrenNodes.map(c=>c.y))-cfg.childClearance-lane*cfg.lanePitch;}}
  if(layout.bounds){layout.bounds.maxY+=shift;layout.bounds.height+=shift;}
  return { layout, lanes, offsets };
}

const samePoint=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const pointInside=(p,r)=>p[0]>r.x&&p[0]<r.x+r.width&&p[1]>r.y&&p[1]<r.y+r.height;
export function segmentIntersectsCard(a,b,r){
  const [x,y]=a,[X,Y]=b, right=r.x+r.width,bottom=r.y+r.height;
  if(x===X)return x>r.x&&x<right&&Math.max(y,Y)>r.y&&Math.min(y,Y)<bottom;
  if(y===Y)return y>r.y&&y<bottom&&Math.max(x,X)>r.x&&Math.min(x,X)<right;
  // Clip diagonal segments mathematically, should an adapter emit one.
  let lo=0,hi=1;for(const [p,d,min,max] of [[x,X-x,r.x,right],[y,Y-y,r.y,bottom]]){
    if(d===0){if(p<=min||p>=max)return false;continue;}
    let t1=(min-p)/d,t2=(max-p)/d;if(t1>t2)[t1,t2]=[t2,t1];lo=Math.max(lo,t1);hi=Math.min(hi,t2);if(lo>=hi)return false;}
  return lo<hi;
}
function pathParts(d){return [...d.matchAll(/([MLA])\s*([^MLA]+)/g)].map(([,command,raw])=>{
  const values=raw.trim().split(/[ ,]+/).map(Number);return {command,values,end:values.slice(-2)};});}
const length=points=>points.slice(1).reduce((s,p,i)=>s+Math.abs(p[0]-points[i][0])+Math.abs(p[1]-points[i][1]),0);
const intersections=(a,b,rects)=>rects.filter(r=>segmentIntersectsCard(a,b,r));
function clean(points){return points.filter((p,i)=>i===0||!samePoint(p,points[i-1]));}
function testPolyline(points,rects){return points.slice(1).every((p,i)=>!rects.some(r=>segmentIntersectsCard(points[i],p,r)));}

// Détour local en quatre coudes : on conserve strictement les deux extrémités
// du segment, donc les nœuds de jonction et la filiation restent identiques.
// Ne choisit que des candidats testés sans intersection. Si aucun n'est valide,
// le validateur signalera un blocage (préférer un vrai A* en production).
export function detourSegment(a,b,rects,clearance=10){
  const bad=intersections(a,b,rects);if(!bad.length)return [a,b];
  if(rects.some(r=>pointInside(a,r)||pointInside(b,r)))return [a,b];
  const candidates=[],[x,y]=a,[X,Y]=b;
  const left=Math.min(...bad.map(r=>r.x)),right=Math.max(...bad.map(r=>r.x+r.width));
  const top=Math.min(...bad.map(r=>r.y)),bottom=Math.max(...bad.map(r=>r.y+r.height));
  if(x===X){const dir=Math.sign(Y-y);for(const lane of [left-clearance,right+clearance]){
    const enter=dir>0?Math.max(y,top-clearance):Math.min(y,bottom+clearance);
    const leave=dir>0?Math.min(Y,bottom+clearance):Math.max(Y,top-clearance);
    candidates.push([a,[x,enter],[lane,enter],[lane,leave],[X,leave],b],[a,[lane,y],[lane,Y],b]);}}
  else if(y===Y){const dir=Math.sign(X-x);for(const lane of [top-clearance,bottom+clearance]){
    const enter=dir>0?Math.max(x,left-clearance):Math.min(x,right+clearance);
    const leave=dir>0?Math.min(X,right+clearance):Math.max(X,left-clearance);
    candidates.push([a,[enter,y],[enter,lane],[leave,lane],[leave,Y],b],[a,[x,lane],[X,lane],b]);}}
  const valid=candidates.map(clean).filter(p=>testPolyline(p,rects)).sort((p,q)=>length(p)-length(q));
  return valid[0]||[a,b];
}

export function rerouteEdges(edges,nodes,options={}){
  const cfg={...DEFAULTS,...options},rects=Object.values(nodes);let detours=0;
  const result=edges.map(edge=>{
    const obstacles=rects.filter(r=>r.id!==edge.sourceId&&r.id!==edge.targetId);
    let prev=null;const out=[];
    for(const p of pathParts(edge.pathD)){
      if(p.command==='M'||p.command==='A'){out.push(`${p.command} ${p.values.join(' ')}`);}
      else if(p.command==='L'&&prev){const route=detourSegment(prev,p.end,obstacles,cfg.detourClearance);
        if(route.length>2)detours++;
        for(const v of route.slice(1))out.push(`L ${v.join(' ')}`);}
      prev=p.end;
    }
    return {...edge,pathD:out.join(' ')};
  });return {edges:result,detours};
}

// Mesure les paires lien/fiche réellement traversées ; pour les ponts A, on
// prend par prudence leur boîte englobante (hypothèse : petits arcs verticaux).
export function validateLayout(layout){
  const nodes=Object.values(layout.nodes),hits=new Set(),possibleArcHits=new Set();let overlaps=0;
  for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
    const a=nodes[i],b=nodes[j];if(a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height)overlaps++;}
  for(const e of layout.edges||[]){let prev=null;
    for(const part of pathParts(e.pathD)){
      const p=part.end;
      if(prev)for(const r of nodes){if(r.id===e.sourceId||r.id===e.targetId)continue;
        if(part.command==='L'&&segmentIntersectsCard(prev,p,r))hits.add(`${e.id}|${r.id}`);
        if(part.command==='A'){const rad=Math.abs(part.values[0]);
          const left=Math.min(prev[0],p[0])-rad,right=Math.max(prev[0],p[0])+rad;
          if(left<r.x+r.width&&right>r.x&&Math.min(prev[1],p[1])<r.y+r.height&&Math.max(prev[1],p[1])>r.y)possibleArcHits.add(`${e.id}|${r.id}`);}}
      prev=p;
    }
  }
  return {people:nodes.length,unions:Object.keys(layout.unions).length,links:(layout.edges||[]).length,overlaps,cardHits:hits.size,possibleArcHits:possibleArcHits.size,
    bridgeEdges:(layout.edges||[]).filter(e=>e.hasHop).length,unresolved:[...hits,...possibleArcHits]};
}

export function adaptAndRoute(input,regenerateEdges,options={}){
  if(typeof regenerateEdges!=='function')throw new Error('Provide the existing union-aware edge generator.');
  const before=validateLayout(input);
  const {layout,lanes,offsets}=adaptGenerationSpacing(input,options);
  const generated=regenerateEdges(layout.nodes,layout.unions);
  layout.edges=Array.isArray(generated)?generated:generated.edges;
  const repaired=rerouteEdges(layout.edges,layout.nodes,options);layout.edges=repaired.edges;
  return {layout,before,after:validateLayout(layout),detours:repaired.detours,lanes,offsets};
}
