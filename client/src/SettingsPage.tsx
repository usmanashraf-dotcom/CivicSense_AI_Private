import { useEffect, useState } from 'react';
import { KeyRound, Save, ShieldCheck, UserRound } from 'lucide-react';
import { apiRequest } from './api';
import type { UserRole } from './UserAccessPage';

type SettingsUser = {id:string; name:string; email:string; role:UserRole; department?:string};
type Props = {token:string; user:SettingsUser; onUserUpdated:(user:SettingsUser)=>void};

export default function SettingsPage({token,user,onUserUpdated}:Props){
 const [name,setName]=useState(user.name);
 const [profileBusy,setProfileBusy]=useState(false);
 const [profileMessage,setProfileMessage]=useState('');
 const [profileError,setProfileError]=useState('');
 const [currentPassword,setCurrentPassword]=useState('');
 const [newPassword,setNewPassword]=useState('');
 const [confirmPassword,setConfirmPassword]=useState('');
 const [passwordBusy,setPasswordBusy]=useState(false);
 const [passwordMessage,setPasswordMessage]=useState('');
 const [passwordError,setPasswordError]=useState('');

 useEffect(()=>setName(user.name),[user.name]);

 const saveProfile=async(event:React.FormEvent<HTMLFormElement>)=>{
  event.preventDefault();setProfileBusy(true);setProfileMessage('');setProfileError('');
  try{
   const result=await apiRequest<{user:SettingsUser}>('/auth/me',token,{method:'PATCH',body:JSON.stringify({name})});
   onUserUpdated(result.user);setProfileMessage('Profile updated.');
  }catch(error){setProfileError(error instanceof Error?error.message:'Could not update your profile.');}
  finally{setProfileBusy(false);}
 };

 const changePassword=async(event:React.FormEvent<HTMLFormElement>)=>{
  event.preventDefault();setPasswordMessage('');setPasswordError('');
  if(newPassword.length<8){setPasswordError('New password must be at least 8 characters.');return;}
  if(newPassword!==confirmPassword){setPasswordError('New password and confirmation do not match.');return;}
  setPasswordBusy(true);
  try{
   await apiRequest('/auth/me/password',token,{method:'PATCH',body:JSON.stringify({currentPassword,newPassword})});
   setCurrentPassword('');setNewPassword('');setConfirmPassword('');setPasswordMessage('Password changed successfully.');
  }catch(error){setPasswordError(error instanceof Error?error.message:'Could not change your password.');}
  finally{setPasswordBusy(false);}
 };

 return <div className="settings-grid">
  <section className="panel settings-card"><div className="settings-section-head"><span className="settings-icon"><UserRound size={18}/></span><div><h3>Profile</h3><p>Update your account name and review your access level.</p></div></div><form onSubmit={saveProfile}><label>Full name<input required minLength={1} maxLength={100} value={name} onChange={event=>setName(event.target.value)} autoComplete="name"/></label><label>Email address<input value={user.email} readOnly/></label><div className="settings-role"><ShieldCheck size={15}/><span>{user.role.replace(/_/g,' ')}{user.department?` · ${user.department}`:''}</span></div>{profileError&&<div className="auth-error" role="alert">{profileError}</div>}{profileMessage&&<div className="settings-success" role="status">{profileMessage}</div>}<button className="btn-primary" disabled={profileBusy||name.trim()===user.name}>{profileBusy?'Saving...':<><Save size={15}/> Save profile</>}</button></form></section>
  <section className="panel settings-card"><div className="settings-section-head"><span className="settings-icon"><KeyRound size={18}/></span><div><h3>Change password</h3><p>Confirm your current password before setting a new one.</p></div></div><form onSubmit={changePassword}><label>Current password<input required type="password" autoComplete="current-password" value={currentPassword} onChange={event=>setCurrentPassword(event.target.value)}/></label><label>New password<input required type="password" minLength={8} autoComplete="new-password" value={newPassword} onChange={event=>setNewPassword(event.target.value)}/></label><label>Confirm new password<input required type="password" minLength={8} autoComplete="new-password" value={confirmPassword} onChange={event=>setConfirmPassword(event.target.value)}/></label>{passwordError&&<div className="auth-error" role="alert">{passwordError}</div>}{passwordMessage&&<div className="settings-success" role="status">{passwordMessage}</div>}<button className="btn-primary" disabled={passwordBusy}>{passwordBusy?'Updating...':<><KeyRound size={15}/> Change password</>}</button></form></section>
 </div>;
}
