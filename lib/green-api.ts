import "server-only";
function required(name:string){const value=process.env[name]?.trim();if(!value)throw new Error(`Missing server configuration: ${name}`);return value.endsWith("/")?value.slice(0,-1):value;}
function endpoint(method:string,hostName="GREEN_API_URL"){const [path,query]=method.split("?",2);return `${required(hostName)}/waInstance${encodeURIComponent(required("GREEN_API_INSTANCE_ID"))}/${path}/${encodeURIComponent(required("GREEN_API_TOKEN"))}${query?`?${query}`:""}`;}
async function parse<T>(response:Response):Promise<T>{const raw=await response.text();let data:unknown=null;try{data=raw?JSON.parse(raw):null;}catch{data={message:raw};}if(!response.ok){const msg=typeof data==="object"&&data&&"message" in data?String((data as {message:unknown}).message):`GREEN-API HTTP ${response.status}`;throw new Error(msg);}return data as T;}
async function call<T>(method:string,init?:RequestInit,hostName="GREEN_API_URL"):Promise<T>{return parse<T>(await fetch(endpoint(method,hostName),{...init,cache:"no-store",signal:AbortSignal.timeout(65000),headers:{"Content-Type":"application/json",...init?.headers}}));}
async function upload<T>(method:string,form:FormData,hostName="GREEN_API_URL"):Promise<T>{return parse<T>(await fetch(endpoint(method,hostName),{method:"POST",body:form,cache:"no-store",signal:AbortSignal.timeout(65000)}));}
export const getInstanceState=()=>call<{stateInstance?:string}>("getStateInstance");
export const getInstanceSettings=()=>call<Record<string,unknown>>("getSettings");
export const getWaSettings=()=>call<{stateInstance?:string;phone?:string;avatar?:string;chatId?:string;historySyncProgress?:number;deviceId?:string}>("getWaSettings");
export const getChats=()=>call<Array<Record<string,unknown>>>("getChats");
export const getContacts=()=>call<Array<Record<string,unknown>>>("getContacts");
export const getChatHistory=(chatId:string,count=100)=>call<Array<Record<string,unknown>>>("getChatHistory",{method:"POST",body:JSON.stringify({chatId,count})});
export const sendTextMessage=(chatId:string,message:string)=>call<{idMessage?:string}>("sendMessage",{method:"POST",body:JSON.stringify({chatId,message})});
export const sendFileByUpload=(form:FormData)=>upload<{idMessage?:string;urlFile?:string}>("sendFileByUpload",form,"GREEN_MEDIA_URL");
export const setProfilePicture=(file:File)=>{const form=new FormData();form.set("file",file,file.name);return upload<{setProfilePicture?:boolean;urlAvatar?:string;reason?:string}>("setProfilePicture",form);};
export const sendMediaStatus=(data:{urlFile:string;fileName:string;caption?:string;participants?:string[]})=>call<{idMessage?:string}>("sendMediaStatus",{method:"POST",body:JSON.stringify(data)});
export const receiveNotification=(timeout=5)=>call<{receiptId?:number;body?:Record<string,unknown>}|null>(`receiveNotification?receiveTimeout=${timeout}`,undefined,"GREEN_API_URL");
export const deleteNotification=(receiptId:number)=>call<Record<string,unknown>>(`deleteNotification/${receiptId}`,{method:"DELETE"});

export const uploadFileToStorage=async(file:File)=>{const headers:Record<string,string>={"Content-Type":file.type||"application/octet-stream","GA-Filename":file.name};return parse<{urlFile:string}>(await fetch(endpoint("uploadFile","GREEN_MEDIA_URL"),{method:"POST",headers,body:file,cache:"no-store",signal:AbortSignal.timeout(120000)}));};
