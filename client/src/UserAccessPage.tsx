import { useEffect, useState } from 'react';
import { Cloud, ShieldCheck, Users } from 'lucide-react';
import { apiRequest } from './api';

export type UserRole = 'citizen' | 'department_staff' | 'government_admin' | 'super_admin';
export type ManagedUser = {id:string; name:string; email:string; role:UserRole; department:string|null; createdAt:string};
type AccessDraft = {role:UserRole; department:string};
type Props = {token:string; currentUserId:string; currentRole:UserRole};

const roles:UserRole[]=['citizen','department_staff','government_admin','super_admin'];
const departments=['Road Maintenance','Sanitation','Water Management','Electricity','Traffic Management','Environmental Protection'];
const roleLabel=(role:UserRole)=>role.replace(/_/g,' ');

export default function UserAccessPage({token,currentUserId,currentRole}:Props){
 const [users,setUsers]=useState<ManagedUser[]>([]);
 const [drafts,setDrafts]=useState<Record<string,AccessDraft>>({});
 const [loading,setLoading]=useState(true);
 const [savingUser,setSavingUser]=useState<string|null>(null);
 const [error,setError]=useState('');
 const [message,setMessage]=useState('');

 const refresh=async()=>{
  setLoading(true);setError('');setMessage('');
  try{
   const result=await apiRequest<{users:ManagedUser[]}>('/auth/users',token);
   setUsers(result.users);
   setDrafts(Object.fromEntries(result.users.map(user=>[user.id,{role:user.role,department:user.department||''}])));
  }catch(requestError){setError(requestError instanceof Error?requestError.message:'Could not load users.');}
  finally{setLoading(false);}
 };

 useEffect(()=>{void refresh();},[token]);

 const updateDraft=(userId:string,update:Partial<AccessDraft>)=>{
  setDrafts(current=>({...current,[userId]:{...current[userId],...update}}));
  setMessage('');
 };

 const saveAccess=async(user:ManagedUser)=>{
  const draft=drafts[user.id];
  if(!draft)return;
  setSavingUser(user.id);setError('');setMessage('');
  try{
   const result=await apiRequest<{user:ManagedUser}>(`/auth/users/${encodeURIComponent(user.id)}/access`,token,{method:'PATCH',body:JSON.stringify(draft)});
   setUsers(current=>current.map(item=>item.id===user.id?result.user:item));
   setDrafts(current=>({...current,[user.id]:{role:result.user.role,department:result.user.department||''}}));
   setMessage(`Access updated for ${result.user.email}.`);
  }catch(requestError){setError(requestError instanceof Error?requestError.message:'Could not update access.');}
  finally{setSavingUser(null);}
 };

 return <section className="panel full-panel access-panel">
  <div className="panel-head"><div><h3><Users size={16}/> Users &amp; access</h3><p>Manage account roles and department assignments.</p></div><button className="btn-secondary" disabled={loading} onClick={()=>void refresh()}><Cloud size={15}/>{loading?'Loading...':'Refresh'}</button></div>
  {error&&<div className="auth-error" role="alert">{error}</div>}
  {message&&<div className="settings-success" role="status">{message}</div>}
  {loading?<div className="empty">Loading user accounts...</div>:users.length===0?<div className="empty">No user accounts found.</div>:<div className="access-table-wrap"><table className="access-table"><thead><tr><th>ACCOUNT</th><th>ROLE</th><th>DEPARTMENT</th><th/></tr></thead><tbody>{users.map(user=>{
   const draft=drafts[user.id]||{role:user.role,department:user.department||''};
   const protectedAccount=user.id===currentUserId||(currentRole==='government_admin'&&!['citizen','department_staff'].includes(user.role));
   const availableRoles:UserRole[]=currentRole==='super_admin'?roles:['citizen','department_staff'];
   return <tr key={user.id}><td><b>{user.name}{user.id===currentUserId?' (you)':''}</b><small>{user.email}</small></td><td>{protectedAccount?<span className="role-label"><ShieldCheck size={14}/>{roleLabel(user.role)}</span>:<select value={draft.role} onChange={event=>updateDraft(user.id,{role:event.target.value as UserRole})}>{availableRoles.map(role=><option key={role} value={role}>{roleLabel(role)}</option>)}</select>}</td><td>{!protectedAccount&&draft.role==='department_staff'?<select value={draft.department} onChange={event=>updateDraft(user.id,{department:event.target.value})}><option value="">Choose department</option>{departments.map(department=><option key={department}>{department}</option>)}</select>:<span className="department-label">{user.department||'—'}</span>}</td><td>{protectedAccount?<span className="protected-label">Protected</span>:<button className="btn-primary access-save" disabled={savingUser===user.id||(draft.role==='department_staff'&&!draft.department)} onClick={()=>void saveAccess(user)}>{savingUser===user.id?'Saving...':'Save'}</button>}</td></tr>;
  })}</tbody></table></div>}
  <div className="access-note"><ShieldCheck size={15}/><span>Administrators can assign citizen and department staff roles. Only a super administrator can grant administrator roles. Your own account cannot be changed here.</span></div>
 </section>;
}
