const API_ORIGIN = import.meta.env.VITE_API_URL ?? '';
const API_URL = `${API_ORIGIN}/api`;

export class ApiError extends Error {
 constructor(message:string,readonly status:number){super(message);this.name='ApiError';}
}

export async function apiRequest<T>(path:string,token?:string,options:RequestInit={}):Promise<T>{
 const headers=new Headers(options.headers);
 if(options.body&&!headers.has('Content-Type'))headers.set('Content-Type','application/json');
 if(token)headers.set('Authorization',`Bearer ${token}`);
 const response=await fetch(`${API_URL}${path}`,{...options,headers});
 let data:unknown;
 try{data=await response.json();}catch{throw new Error('Server returned an invalid response.');}
 if(!response.ok){
  const message=typeof data==='object'&&data!==null&&'message' in data&&typeof data.message==='string'?data.message:`Request failed (${response.status}).`;
  throw new ApiError(message,response.status);
 }
 return data as T;
}
