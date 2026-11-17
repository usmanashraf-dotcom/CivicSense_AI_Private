import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, AlertTriangle, ArrowUpRight, Bell, Building2, CheckCircle2, ChevronDown, CircleHelp, ClipboardList, Clock3, Cloud, Download, FileText, Filter, Globe2, LayoutDashboard, Leaf, MapPin, Menu, MessageSquareText, Plus, Search, Settings, ShieldCheck, Sparkles, TrafficCone, Trash2, TrendingUp, Users, Waves, X, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, BarChart, Bar } from 'recharts';
import MapView, { type MapCoordinates } from './MapView';
import { ApiError, apiRequest } from './api';
import SettingsPage from './SettingsPage';
import UserAccessPage, { type UserRole } from './UserAccessPage';

type StatusChange = {status:string; changedAt:string};
type Issue = {id:string; recordId:string; title:string; category:string; location:string; coordinates?:MapCoordinates; priority:string; status:string; date:string; createdAt:string; updatedAt:string; statusHistory:StatusChange[]; department:string; description:string};
type AuthUser = {id:string; name:string; email:string; role:UserRole; department?:string};
type ApiComplaint = {_id:string; trackingId:string; title:string; category:string; location:{address:string;coordinates?:MapCoordinates}; priority:string; status:string; createdAt:string; updatedAt:string; statusHistory?:StatusChange[]; department:string; description:string};
const TOKEN_KEY = 'civicsense-token';
const DEPARTMENT_NAMES=['Road Maintenance','Sanitation','Water Management','Electricity','Traffic Management','Environmental Protection','Municipal Services'];
function csvCell(value:string){
 const safeValue=/^[\t\r\n ]*[=+\-@]/.test(value)?`'${value}`:value;
 return `"${safeValue.replace(/"/g,'""')}"`;
}
function downloadComplaintCsv(issues:Issue[]){
 const rows=[['ID','Title','Category','Location','Priority','Status','Department','Created At'],...issues.map(issue=>[issue.id,issue.title,issue.category,issue.location,issue.priority,issue.status,issue.department,issue.date])];
 const csv=rows.map(row=>row.map(csvCell).join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 const link=document.createElement('a');
 link.href=url;link.download='civicsense-report.csv';document.body.appendChild(link);link.click();link.remove();
 window.setTimeout(()=>URL.revokeObjectURL(url),0);
}
function departmentPresentation(name:string):{icon:LucideIcon;color:string}{
 const department=name.toLowerCase();
 if(department.includes('road'))return {icon:TrafficCone,color:'blue'};
 if(department.includes('sanitation'))return {icon:Trash2,color:'green'};
 if(department.includes('water')||department.includes('municipal'))return {icon:Waves,color:'cyan'};
 if(department.includes('electric'))return {icon:Zap,color:'amber'};
 if(department.includes('traffic'))return {icon:Activity,color:'purple'};
 if(department.includes('environment'))return {icon:Leaf,color:'green'};
 return {icon:Building2,color:'blue'};
}
function toIssue(complaint:ApiComplaint):Issue{
 return {id:complaint.trackingId,recordId:complaint._id,title:complaint.title,category:complaint.category,location:complaint.location.address,coordinates:complaint.location.coordinates,priority:complaint.priority,status:complaint.status,date:new Date(complaint.createdAt).toLocaleString(),createdAt:complaint.createdAt,updatedAt:complaint.updatedAt,statusHistory:complaint.statusHistory||[],department:complaint.department||'Unassigned',description:complaint.description};
}
async function fetchAllComplaints(token:string):Promise<Issue[]>{
 const firstPage=await apiRequest<{items:ApiComplaint[];pages:number}>('/complaints?limit=100&page=1',token);
 const items=[...firstPage.items];
 for(let page=2;page<=firstPage.pages;page++){
  const result=await apiRequest<{items:ApiComplaint[]}>('/complaints?limit=100&page='+page,token);
  items.push(...result.items);
 }
 return items.map(toIssue);
}
const nav = [{label:'Overview',icon:LayoutDashboard},{label:'Complaints',icon:ClipboardList},{label:'City Map',icon:Globe2},{label:'AI Insights',icon:Sparkles},{label:'Departments',icon:Building2},{label:'Reports',icon:FileText}];
function App(){
 const [page,setPage]=useState('Overview'); const [issues,setIssues]=useState<Issue[]>([]); const [query,setQuery]=useState(''); const [filter,setFilter]=useState('All'); const [activityRange,setActivityRange]=useState<'7'|'30'>('7'); const [showForm,setShowForm]=useState(false); const [selected,setSelected]=useState<Issue|null>(null); const [mobile,setMobile]=useState(false); const [toast,setToast]=useState('');
 const [form,setForm]=useState({title:'',category:'Road damage',location:'',description:''});
 const [formCoordinates,setFormCoordinates]=useState<MapCoordinates|null>(null);
 const [authToken,setAuthToken]=useState<string|null>(null); const [authUser,setAuthUser]=useState<AuthUser|null>(null); const [authReady,setAuthReady]=useState(false); const [authEmail,setAuthEmail]=useState(''); const [authPassword,setAuthPassword]=useState(''); const [authName,setAuthName]=useState(''); const [registering,setRegistering]=useState(false); const [authBusy,setAuthBusy]=useState(false); const [authError,setAuthError]=useState(''); const [loadError,setLoadError]=useState(''); const [loadingComplaints,setLoadingComplaints]=useState(false);
 const filtered=useMemo(()=>issues.filter(i=>(filter==='All'||i.status===filter)&&`${i.title} ${i.id} ${i.location} ${i.category} ${i.department}`.toLowerCase().includes(query.toLowerCase())),[issues,filter,query]);
 const activityData=useMemo(()=>{
  const days=Number(activityRange),now=new Date(),start=new Date(now.getFullYear(),now.getMonth(),now.getDate()-days+1),end=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
  const keyFor=(date:Date)=>`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  const buckets=new Map<string,{day:string;reports:number;resolved:number}>();
  for(let offset=0;offset<days;offset++){
   const date=new Date(start);date.setDate(start.getDate()+offset);
   const label=activityRange==='7'?date.toLocaleDateString(undefined,{weekday:'short'}):date.toLocaleDateString(undefined,{month:'numeric',day:'numeric'});
   buckets.set(keyFor(date),{day:label,reports:0,resolved:0});
  }
  for(const issue of issues){
   const createdAt=new Date(issue.createdAt);
   const reportBucket=buckets.get(keyFor(createdAt));
   if(createdAt>=start&&createdAt<end&&reportBucket)reportBucket.reports++;
   const resolvedEvents=issue.statusHistory.filter(change=>change.status==='Resolved');
   for(const event of resolvedEvents){
    const resolvedAt=new Date(event.changedAt),resolvedBucket=buckets.get(keyFor(resolvedAt));
    if(resolvedAt>=start&&resolvedAt<end&&resolvedBucket)resolvedBucket.resolved++;
   }
   if(issue.status==='Resolved'&&resolvedEvents.length===0){
    const resolvedAt=new Date(issue.updatedAt),resolvedBucket=buckets.get(keyFor(resolvedAt));
    if(resolvedAt>=start&&resolvedAt<end&&resolvedBucket)resolvedBucket.resolved++;
   }
  }
  return [...buckets.values()];
 },[issues,activityRange]);
 const categoryData=useMemo(()=>{
  const counts=new Map<string,number>();
  for(const issue of issues)counts.set(issue.category,(counts.get(issue.category)||0)+1);
  return [...counts].map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value);
 },[issues]);
 const departmentData=useMemo(()=>{
  const grouped=new Map<string,{total:number;open:number;resolved:number;critical:number}>();
  for(const name of DEPARTMENT_NAMES)grouped.set(name,{total:0,open:0,resolved:0,critical:0});
  for(const issue of issues){
   const counts=grouped.get(issue.department)||{total:0,open:0,resolved:0,critical:0};
   counts.total++;
   if(issue.status==='Resolved')counts.resolved++;else counts.open++;
   if(issue.priority==='Critical')counts.critical++;
   grouped.set(issue.department,counts);
  }
  const departmentOrder=(name:string)=>{const index=DEPARTMENT_NAMES.indexOf(name);return index<0?DEPARTMENT_NAMES.length:index;};
  return [...grouped].map(([name,counts])=>({...departmentPresentation(name),name,...counts})).sort((a,b)=>b.total-a.total||departmentOrder(a.name)-departmentOrder(b.name)||a.name.localeCompare(b.name));
 },[issues]);
 const notify=(s:string)=>{setToast(s);setTimeout(()=>setToast(''),2800)};
 const exportComplaints=()=>{
  if(loadingComplaints){notify('Please wait for complaints to finish loading.');return;}
  if(issues.length===0){notify('No complaint records to export.');return;}
  try{downloadComplaintCsv(issues);notify(`Downloaded ${issues.length} complaint records.`);}
  catch(error){notify(error instanceof Error?`Export failed: ${error.message}`:'Could not export complaints.');}
 };
 const openReportForm=()=>{setForm({title:'',category:'Road damage',location:'',description:''});setFormCoordinates(null);setShowForm(true);};
 const refreshComplaints=async(token=authToken)=>{if(!token)return;setLoadingComplaints(true);setLoadError('');try{setIssues(await fetchAllComplaints(token));}catch(error){setLoadError(error instanceof Error?error.message:'Could not load complaints.');}finally{setLoadingComplaints(false);}};
 useEffect(()=>{
  let cancelled=false;
  const restoreSession=async()=>{
   const token=sessionStorage.getItem(TOKEN_KEY);
   if(!token){setAuthReady(true);return;}
   setLoadingComplaints(true);
   try{
    const result=await apiRequest<{user:AuthUser}>('/auth/me',token);
    if(cancelled)return;
    setAuthToken(token);setAuthUser(result.user);
    const complaints=await fetchAllComplaints(token);
    if(!cancelled)setIssues(complaints);
   }catch(error){
    if(cancelled)return;
    if(error instanceof ApiError&&error.status===401){sessionStorage.removeItem(TOKEN_KEY);setAuthError('Your session expired. Please sign in again.');}
    else {const message=error instanceof Error?error.message:'Could not connect to the server.';setLoadError(message);setAuthError(message);}
    if(!(error instanceof ApiError&&error.status===401))setAuthToken(token);
   }finally{if(!cancelled){setLoadingComplaints(false);setAuthReady(true);}}
  };
  void restoreSession();
  return()=>{cancelled=true;};
 },[]);
 const authenticate=async(e:React.FormEvent<HTMLFormElement>)=>{
  e.preventDefault();setAuthBusy(true);setAuthError('');
  try{
   const path=registering?'/auth/register':'/auth/login';
   const payload=registering?{name:authName,email:authEmail,password:authPassword}:{email:authEmail,password:authPassword};
   if(registering){
    await apiRequest(path,undefined,{method:'POST',body:JSON.stringify(payload)});
   }
   const result=await apiRequest<{token:string;user:AuthUser}>('/auth/login',undefined,{method:'POST',body:JSON.stringify({email:authEmail,password:authPassword})});
   sessionStorage.setItem(TOKEN_KEY,result.token);setAuthToken(result.token);setAuthUser(result.user);setAuthReady(true);
   await refreshComplaints(result.token);
  }catch(error){setAuthError(error instanceof Error?error.message:'Sign in failed.');}
  finally{setAuthBusy(false);}
 };
 const logout=()=>{sessionStorage.removeItem(TOKEN_KEY);setAuthToken(null);setAuthUser(null);setIssues([]);setAuthPassword('');setAuthError('');setLoadError('');};
 const submit=async(e:React.FormEvent)=>{
  e.preventDefault();  if(!authToken||!form.title||!form.location||!form.description)return;
  if(!formCoordinates){notify('Pin the issue location on the map before submitting.');return;}
  try{
   const result=await apiRequest<{complaint:ApiComplaint}>('/complaints',authToken,{method:'POST',body:JSON.stringify({title:form.title,category:form.category,address:form.location,description:form.description,coordinates:formCoordinates})});
   const item=toIssue(result.complaint);setIssues(current=>[item,...current]);setShowForm(false);setForm({title:'',category:'Road damage',location:'',description:''});setFormCoordinates(null);notify(`Report ${item.id} saved to the database.`);setPage('Complaints');
  }catch(error){notify(error instanceof Error?error.message:'Could not save report.');}
 };
 const changeStatus=async(recordId:string,status:string)=>{
  if(!authToken)return;
  try{const result=await apiRequest<{complaint:ApiComplaint}>(`/complaints/${encodeURIComponent(recordId)}/status`,authToken,{method:'PATCH',body:JSON.stringify({status})});const updated=toIssue(result.complaint);setIssues(current=>current.map(i=>i.recordId===recordId?updated:i));setSelected(null);notify('Complaint status updated.');}
  catch(error){notify(error instanceof Error?error.message:'Could not update complaint status.');}
 };
 if(!authReady)return <div className="auth-screen"><div className="auth-card">Connecting to CivicSense...</div></div>;
 if(!authToken||!authUser)return <div className="auth-screen"><form className="auth-card" onSubmit={authenticate}><div className="brand-mark auth-brand"><Activity size={22}/></div><h1>CivicSense<span>AI</span></h1><p>{registering?'Create a citizen account to report and track issues.':'Sign in to view database complaints.'}</p>{registering&&<label>Full name<input required value={authName} onChange={e=>setAuthName(e.target.value)} autoComplete="name"/></label>}<label>Email<input required type="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} autoComplete="username"/></label><label>Password<input required type="password" value={authPassword} onChange={e=>setAuthPassword(e.target.value)} autoComplete={registering?'new-password':'current-password'} minLength={registering?8:undefined}/></label>{authError&&<div className="auth-error" role="alert">{authError}</div>}<button className="btn-primary auth-submit" disabled={authBusy}>{authBusy?'Please wait...':registering?'Create account':'Sign in'}</button><button type="button" className="auth-toggle" onClick={()=>{setRegistering(!registering);setAuthError('');}}> {registering?'Already have an account? Sign in':'New citizen? Create an account'}</button></form></div>;
 return <div className="app-shell">
  <aside className={`sidebar ${mobile?'open':''}`}>
   <div className="brand"><div className="brand-mark"><Activity size={22}/></div><div><b>CivicSense<span>AI</span></b><small>CITY INTELLIGENCE</small></div><button className="mobile-close" onClick={()=>setMobile(false)}><X/></button></div>
   <div className="workspace"><span className="live-dot"/> CONNECTED TO DATABASE</div>
   <div className="nav-label">WORKSPACE</div>
   {nav.map(n=><button key={n.label} className={`nav-item ${page===n.label?'active':''}`} onClick={()=>{setPage(n.label);setMobile(false)}}><n.icon size={18}/><span>{n.label}</span>{n.label==='Complaints'&&<em>{issues.length}</em>}</button>)}
   <div className="nav-label space">MANAGEMENT</div>
   {['government_admin','super_admin'].includes(authUser.role)&&<button className={`nav-item ${page==='Users'?'active':''}`} onClick={()=>setPage('Users')}><Users size={18}/> <span>Users & Access</span></button>}
   <button className={`nav-item ${page==='Settings'?'active':''}`} onClick={()=>setPage('Settings')}><Settings size={18}/> <span>Settings</span></button>
   <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><b>Need assistance?</b><p>Explore the platform guide and learn how CivicSense works.</p><button onClick={()=>notify('Platform guide: Report → AI review → Department assignment → Resolution.')}>Open guide <ArrowUpRight size={14}/></button></div><div className="profile"><div className="avatar">{authUser?.name.slice(0,2).toUpperCase()}</div><div><b>{authUser?.name}</b><small>{authUser?.role.replace(/_/g,' ')}</small></div><button className="auth-toggle" onClick={logout}>Sign out</button></div></div>
  </aside>
  <main className="main">
   <header className="topbar"><div className="top-left"><button className="hamburger" onClick={()=>setMobile(true)}><Menu/></button><div className="crumb">Workspace <span>/</span> <b>{page}</b></div></div><div className="top-actions"><div className="system-status"><span className="live-dot"/> Database connected</div><button className="icon-btn" onClick={()=>notify('You are all caught up on notifications.')}><Bell size={18}/><i/></button><div className="top-avatar">{authUser.name.slice(0,2).toUpperCase()}</div></div></header>
   <div className="content">
    <div className="welcome-row"><div><div className="eyebrow"><span/> SUNDAY, NOVEMBER 15, 2026 <span className="eyebrow-line"/></div><h1>{page==='Overview'?'City at a glance':page}</h1><p className="subhead">{page==='Overview'?'Monitor civic activity, coordinate response teams, and turn city data into action.':page==='Complaints'?'Review incoming reports, track progress, and coordinate resolutions.':`Explore ${page.toLowerCase()} across the CivicSense intelligence platform.`}</p></div><div className="welcome-actions"><button className="btn-secondary" onClick={exportComplaints}><Download size={16}/> Export</button><button className="btn-primary" onClick={openReportForm}><Plus size={17}/> New report</button></div></div>
    {page==='Overview'&&<>
     <div className="metric-grid">{[{label:'Total complaints',value:issues.length.toLocaleString(),change:'Database records',icon:ClipboardList,tone:'blue',note:'Visible to your account'},{label:'Pending review',value:issues.filter(i=>['Submitted','AI Analyzed','Assigned'].includes(i.status)).length,change:'Current statuses',icon:Clock3,tone:'amber',note:'Awaiting action'},{label:'Resolved reports',value:issues.filter(i=>i.status==='Resolved').length,change:'Current status',icon:CheckCircle2,tone:'green',note:'Resolved complaints'},{label:'Critical incidents',value:issues.filter(i=>i.priority==='Critical').length,change:'Priority watch',icon:AlertTriangle,tone:'red',note:'Requires oversight'}].map((m,i)=><motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:i*.07}} className="metric-card" key={m.label}><div className="metric-top"><span>{m.label}</span><div className={`metric-icon ${m.tone}`}><m.icon size={18}/></div></div><div className="metric-value">{m.value}</div><div className="metric-foot"><span className={m.tone==='red'?'red-text':'green-text'}>{m.change}</span><span>{m.note}</span></div></motion.div>)}</div>
     <div className="section-grid"><section className="panel chart-panel"><div className="panel-head"><div><h3>Complaint activity</h3><p>Reports received vs. resolved · database records</p></div><div className="chart-actions"><select className="activity-range" aria-label="Activity time range" value={activityRange} onChange={event=>setActivityRange(event.target.value as '7'|'30')}><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select><button className="btn-secondary chart-refresh" disabled={loadingComplaints} onClick={()=>refreshComplaints()}><Cloud size={14}/>{loadingComplaints?'Loading...':'Refresh'}</button></div></div><div className="chart-legend"><span><i className="legend-blue"/> Reports received</span><span><i className="legend-green"/> Resolved</span></div><div className="chart">{activityData.some(point=>point.reports||point.resolved)?<ResponsiveContainer width="100%" height="100%"><AreaChart data={activityData} margin={{left:-22,right:8,top:12,bottom:0}}><defs><linearGradient id="blueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#438cff" stopOpacity={.24}/><stop offset="100%" stopColor="#438cff" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#202a3b" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="day" interval={activityRange==='30'?3:0} stroke="#718097" tickLine={false} axisLine={false}/><YAxis allowDecimals={false} stroke="#718097" tickLine={false} axisLine={false}/><Tooltip contentStyle={{background:'#111a2a',border:'1px solid #29364b',borderRadius:10,color:'#fff'}}/><Area type="monotone" dataKey="reports" name="Reports received" stroke="#438cff" fill="url(#blueFill)" strokeWidth={2.5}/><Area type="monotone" dataKey="resolved" name="Resolved" stroke="#35c99a" fill="transparent" strokeWidth={2.5}/></AreaChart></ResponsiveContainer>:<div className="chart-empty">No complaint activity in this period.</div>}</div></section>
     <section className="panel category-panel"><div className="panel-head"><div><h3>Issues by category</h3><p>Counts from your database records</p></div></div>{categoryData.length>0?<div className="bar-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={categoryData} layout="vertical" margin={{left:0,right:10,top:4,bottom:0}}><XAxis type="number" allowDecimals={false} hide/><YAxis type="category" dataKey="name" stroke="#93a1b5" tickLine={false} axisLine={false} width={110} interval={0}/><Tooltip cursor={{fill:'#1a2638'}} contentStyle={{background:'#111a2a',border:'1px solid #29364b',borderRadius:10}}/><Bar dataKey="value" name="Complaints" fill="#438cff" radius={[0,5,5,0]} barSize={12}/></BarChart></ResponsiveContainer></div>:<div className="chart-empty">No complaints to group by category.</div>}<div className="category-foot"><span><i className="legend-blue"/> {issues.length} total complaints</span><b>Database records</b></div></section></div>
     <div className="section-grid lower-grid"><section className="panel issues-panel"><div className="panel-head"><div><h3>Recent complaints</h3><p>{authUser.role==='citizen'?'Your latest reports':'Latest activity from across the city'}</p></div><button className="text-btn" onClick={()=>setPage('Complaints')}>View all <ArrowUpRight size={14}/></button></div><IssueTable issues={issues.slice(0,4)} onSelect={setSelected}/>{issues.length===0&&<div className="empty">No complaints are in this account yet.</div>}</section><section className="panel map-panel"><div className="panel-head"><div><h3>City activity map</h3><p>{issues.filter(issue=>issue.coordinates).length} pinned reports</p></div><button className="text-btn" onClick={()=>setPage('City Map')}>Open map <ArrowUpRight size={14}/></button></div><MapView issues={issues} variant="compact"/><div className="map-foot"><span><i className="map-dot red"/> Critical</span><span><i className="map-dot blue"/> Active</span><span><i className="map-dot green"/> Resolved</span></div></section></div>
    </>}
    {page==='Complaints'&&<section className="panel full-panel"><div className="toolbar"><div className="searchbox"><Search size={17}/><input placeholder="Search by ID, title, category or location..." value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="filter-wrap"><Filter size={16}/><select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option>{['Submitted','AI Analyzed','Assigned','In Progress','Resolved'].map(s=><option key={s}>{s}</option>)}</select></div><button className="btn-secondary" disabled={loadingComplaints} onClick={()=>refreshComplaints()}><Cloud size={16}/>{loadingComplaints?'Loading...':'Refresh'}</button><button className="btn-primary" onClick={openReportForm}><Plus size={16}/> New report</button></div>{loadError&&<div className="auth-error" role="alert">{loadError}<button className="auth-toggle" onClick={()=>refreshComplaints()}>Retry</button></div>}{loadingComplaints&&<div className="empty">Loading database complaints...</div>}<IssueTable issues={filtered} onSelect={setSelected}/>{!loadingComplaints&&filtered.length===0&&<div className="empty">{issues.length===0?'No complaints found for this account.':'No complaints match your search.'}</div>}</section>}
    {page==='City Map'&&<section className="panel full-panel"><div className="panel-head"><div><h3>Complaint locations</h3><p>Interactive OpenStreetMap · {issues.filter(issue=>issue.coordinates).length} of {issues.length} reports have a map pin</p></div><button className="btn-secondary" disabled={loadingComplaints} onClick={()=>refreshComplaints()}><Cloud size={16}/>{loadingComplaints?'Loading...':'Refresh reports'}</button></div><MapView issues={issues} variant="full" onSelect={id=>{const issue=issues.find(item=>item.id===id);if(issue)setSelected(issue);}}/><div className="map-location-list">{issues.map(i=><div key={i.id} onClick={()=>setSelected(i)}><span className={`map-dot ${i.priority==='Critical'?'red':i.status==='Resolved'?'green':'blue'}`}/><b>{i.title}</b><small>{i.location}{i.coordinates?'':' · no map pin'}</small><strong>{i.priority}</strong></div>)}</div></section>}
    {page==='AI Insights'&&<div className="insight-grid"><section className="panel insight-hero"><div className="ai-orb"><Sparkles size={26}/></div><span className="pill purple-pill">CIVICSENSE INTELLIGENCE</span><h2>From civic data to<br/><span>smarter decisions.</span></h2><p>AI recommendations help teams spot patterns, prioritize work, and plan resources. These sample insights are illustrative, not verified city findings.</p><button className="btn-primary" onClick={()=>notify('Demo insight refresh complete.')}> <Sparkles size={16}/> Refresh insights</button></section>{[{icon:TrendingUp,title:'Complaint trend watch',text:'Monitor category-level changes over time. Connect historical records to calculate reliable percentage changes.'},{icon:MapPin,title:'Location concentration',text:'Group nearby reports to help identify areas that may need coordinated inspection.'},{icon:ShieldCheck,title:'Priority recommendations',text:'Use severity, public impact and repeated reports to recommend a review queue.'}].map((x,i)=><section className="panel insight-card"><div className="insight-icon"><x.icon size={20}/></div><h3>{x.title}</h3><p>{x.text}</p><span>RECOMMENDATION MODULE 0{i+1}</span></section>)}</div>}
    {page==='Departments'&&<><section className="panel department-toolbar"><div><h3>Complaint workload by department</h3><p>Counts use records visible to your account. Departments without complaints show zero.</p></div><button className="btn-secondary" disabled={loadingComplaints} onClick={()=>refreshComplaints()}><Cloud size={15}/>{loadingComplaints?'Loading...':'Refresh'}</button></section><div className="department-grid">{departmentData.map(d=><section className="panel dept-card" key={d.name}><div className={`dept-icon ${d.color}`}><d.icon size={22}/></div><div className="dept-count">{d.total} <small>complaints</small></div><h3>{d.name}</h3><div className="dept-stats"><span>{d.open} open</span><span>{d.resolved} resolved</span>{d.critical>0&&<span className="red-text">{d.critical} critical</span>}</div><button className="text-btn" onClick={()=>{setPage('Complaints');setQuery(d.name);setFilter('All')}}>View complaints <ArrowUpRight size={14}/></button></section>)}</div></>}
    {page==='Reports'&&<section className="panel full-panel"><div className="panel-head"><div><h3>City performance reports</h3><p>Exportable database summary</p></div><button className="btn-primary" onClick={exportComplaints}><Download size={16}/> Download CSV</button></div><div className="report-summary"><div><span>Total reports</span><b>{issues.length}</b></div><div><span>Resolved</span><b>{issues.filter(i=>i.status==='Resolved').length}</b></div><div><span>Open</span><b>{issues.filter(i=>i.status!=='Resolved').length}</b></div><div><span>Critical</span><b>{issues.filter(i=>i.priority==='Critical').length}</b></div></div><p className="notice"><AlertTriangle size={16}/> This report shows data visible to your account.</p></section>}
    {page==='Users'&&['government_admin','super_admin'].includes(authUser.role)&&<UserAccessPage token={authToken} currentUserId={authUser.id} currentRole={authUser.role}/>}
    {page==='Settings'&&<SettingsPage token={authToken} user={authUser} onUserUpdated={setAuthUser}/>}
    <footer className="footer"><span>© 2026 CivicSense AI. Built for smarter, more responsive cities.</span><span><i className="live-dot"/> Demo environment <b>•</b> v1.0.0</span></footer>
   </div>
  </main>
  {showForm&&<div className="modal-backdrop" onMouseDown={()=>setShowForm(false)}><motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} className="modal" onMouseDown={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">CITIZEN REPORTING</span><h2>Report a civic issue</h2><p>Provide clear details so the right team can review it.</p></div><button className="icon-btn" onClick={()=>setShowForm(false)}><X/></button></div><form onSubmit={submit}><label>Issue title<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Large pothole near school"/></label><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{['Road damage','Sanitation','Water leakage','Drainage','Electricity','Traffic','Environmental pollution','Public safety'].map(x=><option key={x}>{x}</option>)}</select></label><label>Location<input required value={form.location} onChange={e=>setForm({...form,location:e.target.value})} placeholder="Area, street or landmark"/></label><div className="location-picker"><b>Pin the issue location on the map</b><small>Click the map to place the marker. Coordinates are saved with the complaint.</small><MapView variant="picker" selectedCoordinates={formCoordinates} onPick={setFormCoordinates}/>{formCoordinates&&<span className="coordinates-readout">Pinned at {formCoordinates[1].toFixed(5)}, {formCoordinates[0].toFixed(5)}</span>}</div><label>Description<textarea required rows={4} value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Describe what happened and who may be affected..."/></label><div className="ai-note"><Sparkles size={16}/><span><b>AI-assisted triage</b><small>Demo mode: category routing and priority are illustrative. A real AI provider is not connected yet.</small></span></div><button className="btn-primary submit-btn" type="submit">Submit report <ArrowUpRight size={16}/></button></form></motion.div></div>}
  {selected&&<div className="modal-backdrop" onMouseDown={()=>setSelected(null)}><div className="modal detail-modal" onMouseDown={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">{selected.id}</span><h2>{selected.title}</h2><p>{selected.category} · {selected.date}</p></div><button className="icon-btn" onClick={()=>setSelected(null)}><X/></button></div><div className="detail-grid"><div><small>LOCATION</small><b><MapPin size={14}/>{selected.location}</b></div><div><small>ASSIGNED DEPARTMENT</small><b>{selected.department}</b></div><div><small>PRIORITY</small><b className={`priority-text ${selected.priority.toLowerCase()}`}>{selected.priority}</b></div><div><small>STATUS</small><b>{selected.status}</b></div></div><p className="detail-description">{selected.description}</p><div className="timeline"><b>Report progress</b>{['Submitted','AI Analyzed','Assigned','In Progress','Resolved'].map((s,i)=><div key={s} className={`timeline-step ${['Submitted','AI Analyzed','Assigned','In Progress','Resolved'].indexOf(selected.status)>=i?'done':''}`}><i/>{s}</div>)}</div>{['department_staff','government_admin','super_admin'].includes(authUser.role)&&<label>Update status<select value={selected.status} onChange={e=>changeStatus(selected.recordId,e.target.value)}>{['Submitted','AI Analyzed','Assigned','In Progress','Resolved'].map(s=><option key={s}>{s}</option>)}</select></label>}</div></div>}
  {toast&&<div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
 </div>
}
function IssueTable({issues,onSelect}:{issues:Issue[],onSelect:(i:Issue)=>void}){return <div className="table-wrap"><table><thead><tr><th>COMPLAINT</th><th>CATEGORY</th><th>LOCATION</th><th>PRIORITY</th><th>STATUS</th><th/></tr></thead><tbody>{issues.map(i=><tr key={i.id} onClick={()=>onSelect(i)}><td><b>{i.title}</b><small>{i.id} · {i.date}</small></td><td>{i.category}</td><td><span className="location-cell"><MapPin size={13}/>{i.location}</span></td><td><span className={`priority ${i.priority.toLowerCase()}`}><i/>{i.priority}</span></td><td><span className={`status ${i.status.toLowerCase().replace(' ','-')}`}>{i.status}</span></td><td><ArrowUpRight size={16} className="row-arrow"/></td></tr>)}</tbody></table></div>}
export default App;
