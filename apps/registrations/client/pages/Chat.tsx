import React,{useState} from "react";
import {useParams,useSearchParams,useNavigate} from "react-router-dom";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {PageHeader} from "../components/PageHeader";
import {Button} from "../components/Button";
import {Textarea} from "../components/Textarea";
import {toast} from "../components/Toast";
type Msg={id:string;senderMemberId:string;body:string;createdAt:string};
type Thread={messages:Msg[];freeMessagesUsed:number;paid:boolean;paymentRequired:boolean};
export default function ChatPage(){
 const {id=""}=useParams();const [params]=useSearchParams();const me=params.get("me")??"";const navigate=useNavigate();const qc=useQueryClient();const [body,setBody]=useState("");const [busy,setBusy]=useState(false);
 const key=["messages",me,id];const {data}=useQuery<Thread>({queryKey:key,enabled:!!me&&!!id,refetchInterval:5000,queryFn:()=>fetch(`/app-api/messages/${me}/${id}`).then(async r=>{const j=await r.json();if(!r.ok)throw new Error(j.error||"Unable to load messages");return j;})});
 async function send(){if(!body.trim())return;setBusy(true);const r=await fetch("/app-api/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({memberId:me,otherMemberId:id,body})});const j=await r.json();setBusy(false);if(!r.ok){if(r.status===402||j.paymentRequired){toast.error("Payment approval is required to continue.");navigate(`/matches/${id}/pay?me=${me}`);return;}return toast.error(j.error||"Message could not be sent");}setBody("");qc.invalidateQueries({queryKey:key});}
 return <div className="space-y-4"><PageHeader title="Messages" breadcrumbs={[{label:"Matches",to:"/matches"}]}/><p className="text-sm text-secondary">First two SMS are free: one message and one reply. After that, payment must be approved by the owner.</p><div className="min-h-48 space-y-3 rounded-xl border border-border bg-surface p-4">{data?.messages.map(m=><div key={m.id} className={m.senderMemberId===me?"ml-8 rounded-xl bg-accent-soft p-3":"mr-8 rounded-xl bg-inset p-3"}><p className="whitespace-pre-wrap text-sm">{m.body}</p><p className="mt-1 text-xs text-secondary">{new Date(m.createdAt).toLocaleString()}</p></div>)}{!data?.messages.length&&<p className="py-8 text-center text-sm text-secondary">Say hello to start the conversation.</p>}</div>{data?.paymentRequired&&!data.paid?<Button className="w-full" onClick={()=>navigate(`/matches/${id}/pay?me=${me}`)}>Payment required — open Payment</Button>:<div className="space-y-2"><Textarea value={body} onChange={e=>setBody(e.target.value)} placeholder="Write your message…" rows={3}/><Button className="w-full" isLoading={busy} onClick={send}>Send / Tuma / Enviar</Button></div>}</div>;
}