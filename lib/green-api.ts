import "server-only";
function required(name:string){const value=process.env[name]?.trim();if(!value)throw new Error(`Missing server configuration: ${name}`);return value.replace(/\\/$/,"");}
function endpoint(method:string){return `${required("GREEN_API_URL")}/waInstance${encodeURIComponent(required("GREEN_API_INSTANCE_ID"))}/${method}/${encodeURIComponent(required("GREEN_API_TOKEN"))}`;}
async function call<T>(method:string,init?:RequestInit):Promise<T>{const response=await fetch(endpoint(method),{...init,cache:"no-store",signal:AbortSignal.timeout(25000),headers:{"Content-Type":"application/json",...init?.headers}});const raw=await response.text();let data:unknown=null;try{data=raw?JSON.parse(raw):null;}catch{data={message:raw};}if(!response.ok){const msg=typeof data==="object"&&data&&"message" in data?String((data as {message:unknown}).message):`GREEN-API HTTP ${response.status}`;throw new Error(msg);}return data as T;}
export const getInstanceState=()=>call<{stateInstance?:string}>("getStateInstance");
export const getInstanceSettings=()=>call<Record<string,unknown>>("getSettings");
export const getChats=()=>call<Array<Record<string,unknown>>>("getChats");
export const getContacts=()=>call<Array<Record<string,unknown>>>("getContacts");
export const getChatHistory=(chatId:string,count=100)=>call<Array<Record<string,unknown>>>("getChatHistory",{method:"POST",body:JSON.stringify({chatId,count})});
export const sendTextMessage=(chatId:string,message:string)=>call<{idMessage?:string}>("sendMessage",{method:"POST",body:JSON.stringify({chatId,message})});
