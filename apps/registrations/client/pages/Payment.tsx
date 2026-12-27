import React,{useState} from "react";
import {useParams} from "react-router-dom";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {PageHeader} from "../components/PageHeader";
import {Button} from "../components/Button";
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from "../components/Select";
import {Textarea} from "../components/Textarea";
import {toast} from "../components/Toast";
import {getMyMember} from "../lib/memberData";
import {requireSupabase} from "../lib/supabase";

type Request={id:number;member_a_id:number;member_b_id:number;method:string;proof:string;plan:string;status:string;submitted_at:string};
export default function PaymentPage(){
 const {id=""}=useParams();const otherId=Number(id);const [method,setMethod]=useState("Tigo Pesa");const [plan,setPlan]=useState("week");const [proof,setProof]=useState("");const [busy,setBusy]=useState(false);const qc=useQueryClient();
 const {data:me}=useQuery({queryKey:["my-member"],queryFn:getMyMember,retry:false});
 const a=me?Math.min(me.id,otherId):0,b=me?Math.max(me.id,otherId):0;
 const owner=useQuery<Request[]>({queryKey:["owner-payment-requests"],queryFn:async()=>{const {data,error}=await requireSupabase().from("match_payments").select("id,member_a_id,member_b_id,method,proof,plan,status,submitted_at").order("submitted_at",{ascending:false});if(error)throw error;return (data??[]) as Request[];},retry:false});
 async function submit(){if(!me||!proof.trim())return;setBusy(true);try{const {error}=await requireSupabase().from("match_payments").upsert({member_a_id:a,member_b_id:b,method,plan,proof:proof.trim(),status:"pending",approved_at:null,expires_at:null},{onConflict:"member_a_id,member_b_id"});if(error)throw error;setProof("");toast("Payment proof submitted. Chat unlocks after owner approval.");await qc.invalidateQueries({queryKey:["owner-payment-requests"]});}catch(e){toast.error(e instanceof Error?e.message:"Could not submit payment");}finally{setBusy(false);}}
 async function approve(r:Request){const expiry=new Date();expiry.setDate(expiry.getDate()+ (r.plan==="month"?30:7));const {error}=await requireSupabase().from("match_payments").update({status:"confirmed",approved_at:new Date().toISOString(),expires_at:expiry.toISOString()}).eq("id",r.id);if(error)return toast.error(error.message);toast("Payment approved. Chat is unlocked.");await qc.invalidateQueries({queryKey:["owner-payment-requests"]});await qc.invalidateQueries({queryKey:["pair-payment",r.member_a_id,r.member_b_id]});}
 return <div className="space-y-4 md:space-y-6"><PageHeader title="Payment" breadcrumbs={[{label:"Matches",to:"/matches"}]}/><div className="rounded-xl border border-border bg-surface p-4 sm:p-6"><div className="whitespace-pre-wrap break-words text-sm leading-7 text-primary">{String.raw`TRUE LOVE - PENZI LA DHATI
MALIPO / PAYMENT / PAGO
Kuona watu / Viewing people / Ver personas: BURE / FREE / GRATIS
Ku-like / Liking / Dar like: BURE / FREE / GRATIS
SMS 2 za kwanza / First 2 SMS / Primeros 2 SMS: BURE / FREE / GRATIS (1 kutuma, 1 kujibu / 1 to send, 1 to reply / 1 para enviar, 1 para responder)
Baada ya SMS 2, lipa ili uendelee kuongea / After 2 SMS, pay to continue chatting / Después de 2 SMS, paga para seguir hablando:

WANAWAKE / WOMEN / MUJERES
Wiki / Week / Semana: Tanzania 10,000 TZS, Kenya 500 KES, UK/Canada/Latino $4
Mwezi / Month / Mes: Tanzania 20,000 TZS, Kenya 1,000 KES, UK/Canada/Latino $8

WANAUME / MEN / HOMBRES
Wiki / Week / Semana: Tanzania 20,000 TZS, Kenya 1,000 KES, UK/Canada/Latino $8
Mwezi / Month / Mes: Tanzania 40,000 TZS, Kenya 2,000 KES, UK/Canada/Latino $16

Wiki au mwezi ukiisha, lipa tena ili uendelee kuongea / When the week or month ends, pay again to continue chatting / Cuando termine la semana o el mes, paga otra vez para seguir hablando

LIPA HAPA / PAY HERE / PAGA AQUÍ:
Tigo Pesa: 0709432077
CRDB: 0152793913900
Jina / Name / Nombre: Joyce M. Sasile
Baada ya kulipa, tuma uthibitisho kwenye WhatsApp customer care / After paying, send proof on WhatsApp customer care / Después de pagar, envía la prueba por WhatsApp customer care: 0765300077`}</div></div>
 {me&&otherId>0&&<section className="space-y-3 rounded-xl border border-border bg-surface p-4"><h2 className="font-semibold">Submit payment proof</h2><p className="text-sm text-secondary">Chat stays locked until the owner verifies and approves your payment.</p><Select value={method} onValueChange={setMethod}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Tigo Pesa">Tigo Pesa</SelectItem><SelectItem value="CRDB">CRDB</SelectItem></SelectContent></Select><Select value={plan} onValueChange={setPlan}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="week">Week / Wiki</SelectItem><SelectItem value="month">Month / Mwezi</SelectItem></SelectContent></Select><Textarea value={proof} onChange={e=>setProof(e.target.value)} placeholder="Payment transaction ID / proof details" rows={3}/><Button className="w-full" isLoading={busy} disabled={!proof.trim()} onClick={submit}>Submit payment proof</Button></section>}
 {owner.data&&<section className="space-y-3"><h2 className="text-lg font-semibold">Owner: payment approvals</h2>{owner.data.length===0?<p className="text-sm text-secondary">No payment requests.</p>:owner.data.map(r=><div key={r.id} className="space-y-2 rounded-xl border border-border bg-surface p-4"><p className="text-sm text-secondary">Member IDs {r.member_a_id} ↔ {r.member_b_id}</p><p className="text-sm text-secondary">{r.method} · {r.plan} · {r.status}</p><p className="text-sm">{r.proof}</p>{r.status==="pending"&&<Button onClick={()=>approve(r)}>Approve payment</Button>}</div>)}</section>}
 </div>;
}
