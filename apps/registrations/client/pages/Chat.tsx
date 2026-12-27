import React,{useState} from "react";
import {useParams,useNavigate} from "react-router-dom";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {PageHeader} from "../components/PageHeader";
import {Button} from "../components/Button";
import {Textarea} from "../components/Textarea";
import {toast} from "../components/Toast";
import {getMyMember} from "../lib/memberData";
import {requireSupabase} from "../lib/supabase";

type Msg={id:number;sender_member_id:number;body:string;created_at:string};
export default function ChatPage(){
 const {id=""}=useParams();const otherId=Number(id);const navigate=useNavigate();const qc=useQueryClient();const [body,setBody]=useState("");const [busy,setBusy]=useState(false);
 const {data:me}=useQuery({queryKey:["my-member"],queryFn:getMyMember,retry:false});
 const a=me?Math.min(me.id,otherId):0,b=me?Math.max(me.id,otherId):0;
 const key=["supabase-messages",a,b];
 const {data:messages=[]}=useQuery<Msg[]>({queryKey:key,enabled:!!me&&Number.isSafeInteger(otherId)&&otherId>0,refetchInterval:5000,queryFn:async()=>{const {data,error}=await requireSupabase().from("match_messages").select("id,sender_member_id,body,created_at").eq("member_a_id",a).eq("member_b_id",b).order("created_at");if(error)throw error;return (data??[]) as Msg[];}});
 const {data:payment}=useQuery({queryKey:["pair-payment",a,b],enabled:!!me&&a>0&&b>0,queryFn:async()=>{const {data,error}=await requireSupabase().from("member_payment_status").select("status,expires_at").eq("member_a_id",a).eq("member_b_id",b).maybeSingle();if(error)throw error;return data;}});
 const paid=payment?.status==="confirmed"&&!!payment.expires_at&&new Date(payment.expires_at).getTime()>Date.now();
 const paymentRequired=messages.length>=2&&!paid;
 async function send(){if(!me||!body.trim()||paymentRequired)return;setBusy(true);try{const {error}=await requireSupabase().from("match_messages").insert({member_a_id:a,member_b_id:b,sender_member_id:me.id,body:body.trim()});if(error)throw error;setBody("");await qc.invalidateQueries({queryKey:key});}catch(e){toast.error(e instanceof Error?e.message:"Message could not be sent");}finally{setBusy(false);}}
 return <div className="space-y-4"><PageHeader title="Messages" breadcrumbs={[{label:"Matches",to:"/matches"}]}/><p className="text-sm text-secondary">First two SMS are free: one message and one reply. After that, payment must be approved by the owner.</p><div className="min-h-48 space-y-3 rounded-xl border border-border bg-surface p-4">{messages.map(m=><div key={m.id} className={m.sender_member_id===me?.id?"ml-8 rounded-xl bg-accent-soft p-3":"mr-8 rounded-xl bg-inset p-3"}><p className="whitespace-pre-wrap text-sm">{m.body}</p><p className="mt-1 text-xs text-secondary">{new Date(m.created_at).toLocaleString()}</p></div>)}{!messages.length&&<p className="py-8 text-center text-sm text-secondary">Say hello to start the conversation.</p>}</div>{paymentRequired?<Button className="w-full" onClick={()=>navigate(`/matches/${otherId}/pay`)}>Payment required — open Payment</Button>:<div className="space-y-2"><Textarea value={body} onChange={e=>setBody(e.target.value)} placeholder="Write your message…" rows={3}/><Button className="w-full" isLoading={busy} disabled={!me||!body.trim()} onClick={send}>Send / Tuma / Enviar</Button></div>}</div>;
}
