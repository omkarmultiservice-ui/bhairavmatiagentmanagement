"use client";
import {useCallback,useEffect,useMemo,useState} from "react";
import {Building2,LayoutDashboard,Users,MapPinned,House,Search,Plus,RefreshCw,Pencil,Trash2,CheckCircle2,CircleAlert,LogOut,Menu,X,ChevronRight,MapPin,ShieldCheck,Workflow,History,ArrowRight,LockKeyhole} from "lucide-react";
type Section="overview"|"agents"|"areas"|"properties"|"sale-deals"|"rental-deals";type Row=Record<string,any>&{id:number};type ApiResult={data?:Row[]|Row;id?:number;error?:string;message?:string};
const NAV:{id:Section;label:string;icon:typeof Users}[]=[{id:"overview",label:"Dashboard",icon:LayoutDashboard},{id:"agents",label:"Agents",icon:Users},{id:"areas",label:"Site Areas",icon:MapPinned},{id:"properties",label:"Properties",icon:House},{id:"sale-deals",label:"Sale Deals",icon:Workflow},{id:"rental-deals",label:"Rental Deals",icon:Workflow}];
const emptyAgent={agent_code:"",full_name:"",phone:"",email:"",agent_type:"INDIVIDUAL",operating_city:"Pune",verification_status:"PENDING",agent_status:"ACTIVE",notes:""};const emptyArea={area_code:"",area_name:"",area_type:"RESIDENTIAL",address:"",pincode:"",city:"Pune",district:"Pune",state:"Maharashtra",country:"India",is_active:1};const emptyProperty={property_code:"",site_area_id:"",listing_type:"SALE",property_category:"RESIDENTIAL",property_subtype:"APARTMENT",property_title:"",description:"",address:"",pincode:"",currency:"INR",availability_status:"AVAILABLE",approval_status:"PENDING",listing_status:"DRAFT"};
function fmt(v:unknown){return String(v??"—").replaceAll("_"," ").toLowerCase().replace(/\\b\\w/g,c=>c.toUpperCase());}
export default function Dashboard(){const[section,setSection]=useState<Section>("overview"),[agents,setAgents]=useState<Row[]>([]),[areas,setAreas]=useState<Row[]>([]),[properties,setProperties]=useState<Row[]>([]),[deals,setDeals]=useState<Row[]>([]),[stageInfo,setStageInfo]=useState<any>(null),[selectedDeal,setSelectedDeal]=useState<Row|null>(null),[loading,setLoading]=useState(false),[notice,setNotice]=useState<{kind:"success"|"error";text:string}|null>(null),[query,setQuery]=useState(""),[modal,setModal]=useState<null|{kind:"agents"|"areas"|"properties";row?:Row}>(null),[form,setForm]=useState<Record<string,any>>({}),[mobile,setMobile]=useState(false);
const api=useCallback(async(path:string,init?:RequestInit):Promise<ApiResult>=>{const res=await fetch(`/api/backend/${path}`,{...init,headers:{"content-type":"application/json",...(init?.headers||{})},cache:"no-store"});const data=await res.json().catch(()=>({error:"Invalid API response"}));if(!res.ok)throw new Error(data.error||`Request failed (${res.status})`);return data;},[]);
const load=useCallback(async()=>{setLoading(true);const jobs=[["Agents",()=>api("agents")],["Site areas",()=>api("site-areas")],["Properties",()=>api("properties")],["Deals",()=>api("deals")]] as const;const results=await Promise.allSettled(jobs.map(([,run])=>run()));const errors:string[]=[];results.forEach((result,index)=>{const label=jobs[index][0];if(result.status==="fulfilled"){const rows=Array.isArray(result.value.data)?result.value.data:[];if(label==="Agents")setAgents(rows);else if(label==="Site areas")setAreas(rows);else if(label==="Properties")setProperties(rows);else setDeals(rows);}else{errors.push(`${label}: ${result.reason instanceof Error?result.reason.message:"Unable to load."}`);}});setNotice(errors.length?{kind:"error",text:`Some records could not be loaded. ${errors.join(" · ")}`} : null);setLoading(false);},[api]);useEffect(()=>{void load();},[load]);
const inspectDeal=async(row:Row)=>{setSelectedDeal(row);setStageInfo(null);try{const result=await api(`deals/${row.id}/stage`);setStageInfo(result);}catch(e){setNotice({kind:"error",text:e instanceof Error?e.message:"Unable to load deal stage history."});}};
const openCreate=(kind:"agents"|"areas"|"properties")=>{setForm(kind==="agents"?emptyAgent:kind==="areas"?emptyArea:{...emptyProperty,site_area_id:areas[0]?.id?String(areas[0].id):""});setModal({kind});};const openEdit=(kind:"agents"|"areas"|"properties",row:Row)=>{setForm({...row,site_area_id:row.site_area_id?String(row.site_area_id):""});setModal({kind,row});};
const save=async(e:React.FormEvent)=>{e.preventDefault();if(!modal)return;const path=modal.kind==="areas"?"site-areas":modal.kind;try{await api(modal.row?`${path}/${modal.row.id}`:path,{method:modal.row?"PATCH":"POST",body:JSON.stringify(form)});setNotice({kind:"success",text:`${modal.kind==="agents"?"Agent":modal.kind==="areas"?"Site area":"Property"} saved.`});setModal(null);await load();}catch(e){setNotice({kind:"error",text:e instanceof Error?e.message:"Save failed. Check backend endpoint support."});}};
const remove=async(kind:"agents"|"areas"|"properties",row:Row)=>{if(!confirm("Delete this record?"))return;const path=kind==="areas"?"site-areas":kind;try{await api(`${path}/${row.id}`,{method:"DELETE"});setNotice({kind:"success",text:"Record deleted."});await load();}catch(e){setNotice({kind:"error",text:e instanceof Error?e.message:"Delete failed. Backend endpoint may not exist yet."});}};
const decideApproval=async(row:Row,decision:"APPROVED"|"REJECTED")=>{const remarks=prompt(decision==="APPROVED"?"Optional approval remarks:":"Reason for rejection (optional):")??"";if(!confirm(`${decision==="APPROVED"?"Approve":"Reject"} ${row.property_title||"this property"}?`))return;try{await api(`properties/${row.id}/approval`,{method:"POST",body:JSON.stringify({decision,remarks})});setNotice({kind:"success",text:`Property ${decision.toLowerCase()} successfully.`});await load();}catch(e){setNotice({kind:"error",text:e instanceof Error?e.message:"Approval decision failed."});}};
const activate=async(row:Row)=>{if(String(row.approval_status).toUpperCase()!=="APPROVED"){setNotice({kind:"error",text:"This property is not approved. Verify it and set approval status to APPROVED first."});return;}if(!row.property_title||!row.address||!row.site_area_id){setNotice({kind:"error",text:"Title, address and site area are required before activation."});return;}try{await api(`properties/${row.id}`,{method:"PATCH",body:JSON.stringify({listing_status:"ACTIVE",availability_status:"AVAILABLE"})});setNotice({kind:"success",text:"Property activated."});await load();}catch(e){setNotice({kind:"error",text:e instanceof Error?e.message:"Activation failed. The backend PATCH route is not available yet."});}};
const fa=useMemo(()=>agents.filter(r=>JSON.stringify(r).toLowerCase().includes(query.toLowerCase())),[agents,query]),fs=useMemo(()=>areas.filter(r=>JSON.stringify(r).toLowerCase().includes(query.toLowerCase())),[areas,query]),fp=useMemo(()=>properties.filter(r=>JSON.stringify(r).toLowerCase().includes(query.toLowerCase())),[properties,query]);const active=properties.filter(r=>String(r.listing_status).toUpperCase()==="ACTIVE").length;const visibleDeals=deals.filter(d=>String(d.deal_type||"").toUpperCase()===(section==="sale-deals"?"SALE":"RENTAL")&&JSON.stringify(d).toLowerCase().includes(query.toLowerCase()));
const logout=async()=>{await fetch("/api/session",{method:"DELETE"});location.href="/login";};
return <div className="app-shell"><aside className={`sidebar ${mobile?"sidebar-open":""}`}><div className="brand"><div className="brand-mark small"><Building2 size={20}/></div><div><strong>BhairavMati</strong><span>ANALYTICS</span></div><button className="icon-button mobile-close" onClick={()=>setMobile(false)}><X size={18}/></button></div><div className="nav-caption">WORKSPACE</div><nav>{NAV.map(n=>{const I=n.icon;return <button key={n.id} className={`nav-item ${section===n.id?"selected":""}`} onClick={()=>{setSection(n.id);setQuery("");setMobile(false);}}><I size={18}/><span>{n.label}</span>{section===n.id&&<ChevronRight size={15}/>}</button>;})}</nav><div className="sidebar-bottom"><div className="admin-chip"><div className="avatar">A</div><div><strong>Admin</strong><span>Full access</span></div><ShieldCheck size={16}/></div><button className="nav-item signout" onClick={logout}><LogOut size={17}/> Sign out</button></div></aside>{mobile&&<button className="mobile-backdrop" onClick={()=>setMobile(false)} aria-label="Close menu"/>}<main className="main-area"><header className="topbar"><button className="icon-button mobile-menu" onClick={()=>setMobile(true)}><Menu size={20}/></button><div><p className="eyebrow">PROPERTY OPERATIONS</p><h1>{NAV.find(n=>n.id===section)?.label}</h1></div><div className="top-actions"><span className="live-pill"><i/> Workspace</span><button className="icon-button" onClick={()=>void load()} title="Refresh"><RefreshCw size={17}/></button><div className="avatar">A</div></div></header><div className="content">{notice&&<div className={`notice ${notice.kind}`}><span>{notice.kind==="success"?<CheckCircle2 size={18}/>:<CircleAlert size={18}/>}</span><span>{notice.text}</span><button onClick={()=>setNotice(null)}><X size={16}/></button></div>}
{section==="overview"&&<><div className="welcome"><div><p className="eyebrow">OVERVIEW</p><h2>Good work starts with a clear view.</h2><p className="muted">Manage your local property network from one place.</p></div><button className="primary-button" onClick={()=>setSection("properties")}><House size={16}/> Manage properties</button></div><div className="stat-grid"><Stat label="Total agents" value={agents.length} hint="Registered profiles" icon={<Users/>}/><Stat label="Site areas" value={areas.length} hint="Managed locations" icon={<MapPinned/>}/><Stat label="Properties" value={properties.length} hint="All listings" icon={<House/>}/><Stat label="Active listings" value={active} hint="Advertising eligible" icon={<CheckCircle2/>}/></div><div className="panel"><div className="panel-heading"><div><h3>Recent properties</h3><p>Latest records in your portfolio</p></div><button className="text-button" onClick={()=>setSection("properties")}>View all <ChevronRight size={15}/></button></div><PropertyTable rows={properties.slice(0,5)} onEdit={r=>openEdit("properties",r)} onActivate={activate} onDecision={decideApproval}/></div></>}
{section!=="overview"&&(<div className="section-content"><div className="section-toolbar"><div className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={`Search ${section==="sale-deals"?"sale deals":section==="rental-deals"?"rental deals":section}…`}/></div><div className="toolbar-actions"><button className="secondary-button" onClick={()=>void load()}><RefreshCw size={15}/> Refresh</button>{!section.endsWith("-deals")&&<button className="primary-button" onClick={()=>openCreate(section==="agents"?"agents":section==="areas"?"areas":"properties")}><Plus size={16}/> Add {section==="agents"?"agent":section==="areas"?"site area":"property"}</button>}</div></div>
{section==="agents"&&<TablePanel title="Agents" subtitle={`${fa.length} records`}><table><thead><tr><th>Agent</th><th>Phone</th><th>City</th><th>Status</th><th>Verification</th><th/></tr></thead><tbody>{fa.map(r=><tr key={r.id}><td><b>{r.full_name}</b><small>{r.agent_code||`AG-${r.id}`}</small></td><td>{r.phone||"—"}</td><td>{r.operating_city||"—"}</td><td><Status value={r.agent_status}/></td><td>{fmt(r.verification_status)}</td><td><Actions edit={()=>openEdit("agents",r)} del={()=>remove("agents",r)}/></td></tr>)}</tbody></table>{!fa.length&&<Empty label="No agents found"/>}</TablePanel>}
{section==="areas"&&<TablePanel title="Site Areas" subtitle={`${fs.length} locations`}><table><thead><tr><th>Area</th><th>Code</th><th>City</th><th>Pincode</th><th>Status</th><th/></tr></thead><tbody>{fs.map(r=><tr key={r.id}><td><b>{r.area_name}</b><small>{r.address||"—"}</small></td><td>{r.area_code||"—"}</td><td>{r.city||"—"}</td><td>{r.pincode||"—"}</td><td><Status value={r.is_active?"ACTIVE":"INACTIVE"}/></td><td><Actions edit={()=>openEdit("areas",r)} del={()=>remove("areas",r)}/></td></tr>)}</tbody></table>{!fs.length&&<Empty label="No site areas found"/>}</TablePanel>}
{section==="properties"&&<TablePanel title="Properties" subtitle={`${fp.length} listings`} note="Only approved properties can be activated"><PropertyTable rows={fp} onEdit={r=>openEdit("properties",r)} onActivate={activate} onDelete={r=>remove("properties",r)} onDecision={decideApproval}/></TablePanel>}
{(section==="sale-deals"||section==="rental-deals")&&(
<div className="panel">
  <div className="panel-heading">
    <div>
      <h3>{section==="sale-deals"?"Sale deal pipeline":"Rental deal pipeline"}</h3>
      <p>{section==="sale-deals"?"Manage resale opportunities through their dedicated workflow.":"Manage rental opportunities through their dedicated workflow."}</p>
    </div>
    <span className="status-help">{visibleDeals.length} deals</span>
  </div>
  {visibleDeals.length===0?(
    <div className="deal-empty">
      <div className="deal-empty-icon"><Workflow size={24}/></div>
      <h3>{section==="sale-deals"?"No sale deals yet":"No rental deals yet"}</h3>
      <p>This dedicated {section==="sale-deals"?"sale":"rental"} workflow is ready. Deals of the other type are kept on their own page.</p>
      <div className="workflow-preview">
        <div className="workflow-node"><span>01</span><b>Deal created</b><small>Initial stage recorded</small></div>
        <ArrowRight size={16}/>
        <div className="workflow-node"><span>02</span><b>Stage progression</b><small>Controlled transitions</small></div>
        <ArrowRight size={16}/>
        <div className="workflow-node"><span>03</span><b>Completion</b><small>Completed / Lost / Cancelled</small></div>
      </div>
      <p className="workflow-note"><LockKeyhole size={14}/> Stage changes are designed to be audited and permission-controlled.</p>
    </div>
  ):(
    <div className="deal-layout">
      <div className="deal-list">
        <div className="deal-list-head">{section==="sale-deals"?"Sale deals":"Rental deals"} <span>{visibleDeals.length}</span></div>
        {visibleDeals.map(d=>(
          <button key={d.id} className={`deal-list-item ${selectedDeal?.id===d.id?"chosen":""}`} onClick={()=>void inspectDeal(d)}>
            <span className="deal-code">{d.deal_code||`DEAL-${d.id}`}</span>
            <b>{d.deal_type||"Deal"} · #{d.id}</b>
            <small>Property #{d.property_id} · {d.deal_status||"OPEN"}</small>
          </button>
        ))}
      </div>
      <div className="deal-detail">
        {selectedDeal&&String(selectedDeal.deal_type||"").toUpperCase()===(section==="sale-deals"?"SALE":"RENTAL")?(
          stageInfo?(
            <div className="deal-workflow-content">
              <div className="deal-detail-head">
                <div>
                  <p className="eyebrow">DEAL WORKFLOW</p>
                  <h3>{stageInfo.deal?.deal_code||`Deal #${selectedDeal.id}`}</h3>
                  <p>Current stage and full transition history</p>
                </div>
                <Status value={stageInfo.deal?.deal_status}/>
              </div>
              <div className="current-stage-card">
                <span>CURRENT STAGE</span>
                <strong>{stageInfo.deal?.stage_name||"Stage not assigned"}</strong>
                <small>{stageInfo.deal?.stage_code||"—"} · Order {stageInfo.deal?.stage_order??"—"}</small>
              </div>
              <div className="stage-history">
                <h4><History size={16}/> Stage history</h4>
                {Array.isArray(stageInfo.history)&&stageInfo.history.length?stageInfo.history.map((h:any,i:number)=>(
                  <div className="history-row" key={h.id||i}>
                    <span className="history-dot"/>
                    <div>
                      <b>{h.from_stage_id?`Stage ${h.from_stage_id}`:"Deal opened"} <ArrowRight size={13}/> Stage {h.to_stage_id}</b>
                      <small>{h.change_reason||"Stage update"} · {h.changed_at?new Date(h.changed_at).toLocaleString():"Time unavailable"}</small>
                    </div>
                  </div>
                )):<Empty label="No stage history available"/>}
              </div>
              <div className="stage-action-locked">
                <LockKeyhole size={17}/>
                <div className="stage-action-content">
                  <b>Move deal to another stage</b>
                  <p>Stage transition controls are prepared here. They remain disabled until the backend transactional transition endpoint and active stage catalogue are available.</p>
                  <div className="stage-control-preview">
                    <label>Target stage<select disabled><option>Stage catalogue pending</option></select></label>
                    <label>Reason for change<textarea disabled placeholder="A reason will be required for every transition."/></label>
                    <button className="primary-button" disabled>Move to stage</button>
                  </div>
                </div>
              </div>
            </div>
          ):(
            <div className="deal-select-empty">Loading deal workflow…</div>
          )
        ):(
          <div className="deal-select-empty">
            <Workflow size={24}/>
            <b>Select a deal</b>
            <span>Choose a {section==="sale-deals"?"sale":"rental"} deal from this page to view its stage workflow.</span>
          </div>
        )}
      </div>
    </div>
  )}
</div>
)}
</div>)}
{modal&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(null);}}><form className="modal" onSubmit={save}><div className="modal-header"><div><p className="eyebrow">{modal.row?"EDIT RECORD":"NEW RECORD"}</p><h2>{modal.row?"Update":"Create"} {modal.kind==="agents"?"agent":modal.kind==="areas"?"site area":"property"}</h2></div><button type="button" className="icon-button" onClick={()=>setModal(null)}><X size={18}/></button></div><div className="form-grid">{Object.entries(form).filter(([k])=>!["id","organization_id","created_at","updated_at","deleted_at"].includes(k)).map(([k,v])=><label key={k} className={["address","description","notes","specialization"].includes(k)?"span-two":""}><span>{k.replaceAll("_"," ")}</span>{k==="site_area_id"?<select value={v??""} onChange={e=>setForm(s=>({...s,[k]:e.target.value?Number(e.target.value):null}))}><option value="">Select site area</option>{areas.map(a=><option key={a.id} value={a.id}>{a.area_name}</option>)}</select>:typeof v==="number"?<input type="number" value={v} onChange={e=>setForm(s=>({...s,[k]:Number(e.target.value)}))}/>:["description","address","notes","specialization"].includes(k)?<textarea value={v??""} onChange={e=>setForm(s=>({...s,[k]:e.target.value}))}/>:<input value={v??""} onChange={e=>setForm(s=>({...s,[k]:e.target.value}))}/>}</label>)}</div><div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setModal(null)}>Cancel</button><button className="primary-button"><CheckCircle2 size={16}/> Save record</button></div></form></div>}</div></main></div>;
}
function Stat({label,value,hint,icon}:{label:string;value:number;hint:string;icon:React.ReactNode}){return <div className="stat-card"><div className="stat-icon">{icon}</div><strong>{value}</strong><span>{label}</span><small>{hint}</small></div>;}
function Status({value}:{value:unknown}){const v=String(value??"").toUpperCase(),good=["ACTIVE","APPROVED","VERIFIED"].includes(v);return <span className={`status ${good?"good":v==="INACTIVE"||v==="REJECTED"?"bad":"pending"}`}>{fmt(v)}</span>;}
function Actions({edit,del}:{edit:()=>void;del:()=>void}){return <div className="row-actions"><button title="Edit" onClick={edit}><Pencil size={15}/></button><button title="Delete" onClick={del}><Trash2 size={15}/></button></div>;}
function Empty({label}:{label:string}){return <div className="empty-state"><Search size={22}/><b>{label}</b><span>Try another search or add a new record.</span></div>;}
function TablePanel({title,subtitle,note,children}:{title:string;subtitle:string;note?:string;children:React.ReactNode}){return <div className="panel"><div className="panel-heading"><div><h3>{title}</h3><p>{subtitle}</p></div>{note&&<span className="status-help">{note}</span>}</div><div className="table-wrap">{children}</div></div>;}
const PROPERTY_PHOTOS:Record<number,{src:string;label:string}[]>={1:[{src:"/property-photos/prithvi-proximus-kitchen.webp",label:"Kitchen"},{src:"/property-photos/prithvi-proximus-bedroom.webp",label:"Bedroom"},{src:"/property-photos/prithvi-proximus-living-room.webp",label:"Living room"}],2:[{src:"https://housing-images.n7net.in/4f2250e8/29bec7daab41463901967fad1f930014/v0/large/gada_anutham_phase_ii-hadapsar-pune-gada_group.jpeg",label:"Gada Anutham building · reference photo"}]};
function PropertyTable({rows,onEdit,onActivate,onDelete,onDecision}:{rows:Row[];onEdit:(r:Row)=>void;onActivate:(r:Row)=>void;onDelete?:(r:Row)=>void;onDecision?:(r:Row,decision:"APPROVED"|"REJECTED")=>void}){return <div className="table-wrap"><table><thead><tr><th>Photo</th><th>Property</th><th>Location</th><th>Type</th><th>Approval</th><th>Listing status</th><th>Actions</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td><div style={{display:"flex",gap:5,minWidth:104,alignItems:"center",flexWrap:"wrap"}}>{(PROPERTY_PHOTOS[r.id]||[]).map(photo=><a key={photo.src} href={photo.src} target="_blank" rel="noreferrer" title={photo.label}><img src={photo.src} alt={`${r.property_title||"Property"} — ${photo.label}`} loading="lazy" style={{width:76,height:64,objectFit:"cover",borderRadius:7,display:"block",border:"1px solid #e5e7eb"}}/></a>)}{!PROPERTY_PHOTOS[r.id]&&<div style={{width:104,height:64,borderRadius:8,background:"#eef1f5",display:"grid",placeItems:"center",fontSize:11,color:"#667085"}}>No photo</div>}<small style={{display:"block",width:"100%",fontSize:10,color:"#9a6b24"}}>{r.id===1?"Owner-supplied photos":r.id===2?"Web reference photo":""}</small></div></td><td><b>{r.property_title||"Untitled property"}</b><small>{r.property_code||`PR-${r.id}`}</small></td><td><span className="inline-icon"><MapPin size={13}/>{r.address||"—"}</span></td><td>{fmt(r.listing_type)} · {fmt(r.property_subtype)}</td><td><Status value={r.approval_status}/></td><td><Status value={r.listing_status}/></td><td><div className="property-actions"><button className="mini-action" onClick={()=>onEdit(r)}><Pencil size={14}/> Edit</button>{String(r.approval_status).toUpperCase()==="PENDING"&&onDecision&&<><button className="mini-action activate" onClick={()=>onDecision(r,"APPROVED")}><CheckCircle2 size={14}/> Approve</button><button className="mini-action" onClick={()=>onDecision(r,"REJECTED")}>Reject</button></>}{String(r.listing_status).toUpperCase()!=="ACTIVE"&&<button className="mini-action activate" onClick={()=>onActivate(r)}><CheckCircle2 size={14}/> Activate</button>}{onDelete&&<button className="mini-icon-danger" onClick={()=>onDelete(r)}><Trash2 size={14}/></button>}</div></td></tr>)}</tbody></table>{!rows.length&&<Empty label="No properties found"/>}</div>;}
