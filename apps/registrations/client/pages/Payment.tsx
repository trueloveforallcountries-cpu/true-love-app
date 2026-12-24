import React,{useState} from "react";
import {useParams,useSearchParams} from "react-router-dom";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {PageHeader} from "../components/PageHeader";
import {Button} from "../components/Button";
import {Input} from "../components/Input";
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from "../components/Select";
import {Textarea} from "../components/Textarea";
import {toast} from "../components/Toast";
type Request={memberAId:string;memberBId:string;memberAName:string;memberBName:string;method:string;proof:string;plan:string;status:string;submittedAt:string};
export default function PaymentPage(){
 const {id=""}=useParams();const [params]=useSearchParams();const me=params.get("me")??"";const [method,setMethod]=useState("Tigo Pesa");const [plan,setPlan]=useState("week");const [proof,setProof]=useState("");const [busy,setBusy]=useState(false);const qc=useQueryClient();
 const owner=useQuery<Request[]>({queryKey:["owner-payment-requests"],queryFn:()=>fetch("/app-api/owner/payment-requests").then(async r=>{if(!r.ok)throw new Error("Owner only");return r.json();}),retry:false});
 async function submit(){setBusy(true);const r=await fetch("/app-api/payments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({memberId:me,otherMemberId:id,method,plan,proof})});const j=await r.json();setBusy(false);if(!r.ok)return toast.error(j.error||"Could not submit payment");setProof("");toast("Payment proof submitted. Chat unlocks after owner approval.");qc.invalidateQueries({queryKey:["owner-payment-requests"]});}
 async function approve(a:string,b:string){const r=await fetch(`/app-api/owner/payment-requests/${a}/${b}/approve`,{method:"POST"});if(!r.ok)return toast.error("Could not approve payment");toast("Payment approved. Chat is unlocked.");qc.invalidateQueries({queryKey:["owner-payment-requests"]});}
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
 {me&&id&&<section className="space-y-3 rounded-xl border border-border bg-surface p-4"><h2 className="font-semibold">Submit payment proof</h2><p className="text-sm text-secondary">Chat stays locked until the owner verifies and approves your payment.</p><Select value={method} onValueChange={setMethod}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Tigo Pesa">Tigo Pesa</SelectItem><SelectItem value="CRDB">CRDB</SelectItem></SelectContent></Select><Select value={plan} onValueChange={setPlan}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="week">Week / Wiki</SelectItem><SelectItem value="month">Month / Mwezi</SelectItem></SelectContent></Select><Textarea value={proof} onChange={e=>setProof(e.target.value)} placeholder="Payment transaction ID / proof details" rows={3}/><Button className="w-full" isLoading={busy} onClick={submit}>Submit payment proof</Button></section>}
 {owner.data&&<section className="space-y-3"><h2 className="text-lg font-semibold">Owner: payment approvals</h2>{owner.data.length===0?<p className="text-sm text-secondary">No payment requests.</p>:owner.data.map((r,i)=><div key={i} className="space-y-2 rounded-xl border border-border bg-surface p-4"><p className="font-medium">{r.memberAName} ↔ {r.memberBName}</p><p className="text-sm text-secondary">{r.method} · {r.plan} · {r.status}</p><p className="text-sm">{r.proof}</p>{r.status==="pending"&&<Button onClick={()=>approve(r.memberAId,r.memberBId)}>Approve payment</Button>}</div>)}</section>}
 </div>;
}