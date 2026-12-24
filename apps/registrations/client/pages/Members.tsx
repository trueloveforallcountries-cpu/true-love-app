import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/Button";
import { List,ListItem } from "../components/List";
import { Media } from "../components/Media";
import { Badge } from "../components/Badge";
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue } from "../components/Select";
import { toast } from "../components/Toast";
type Member={id:string;fullName:string;country:string;regionCity:string;occupation:string};
export default function MembersPage(){
 const navigate=useNavigate();const qc=useQueryClient();const [me,setMe]=useState("");const [busy,setBusy]=useState<string|null>(null);
 const {data:members=[]}=useQuery<Member[]>({queryKey:["members"],queryFn:()=>fetch("/app-api/members").then(r=>r.json())});
 const {data:liked=[]}=useQuery<string[]>({queryKey:["members",me,"likes"],enabled:!!me,queryFn:()=>fetch(`/app-api/members/${me}/likes`).then(r=>r.json())});
 async function like(toMemberId:string){setBusy(toMemberId);const r=await fetch("/app-api/likes",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({fromMemberId:me,toMemberId})});setBusy(null);if(!r.ok)return toast.error("Could not save your like");const {matched}=await r.json();qc.invalidateQueries({queryKey:["members"]});qc.invalidateQueries({queryKey:["matches"]});toast(matched?"It's a match! See it in Matches.":"Like saved");}
 const others=members.filter(m=>m.id!==me);
 return <div className="space-y-4 md:space-y-6"><PageHeader title="Members"/><Select value={me} onValueChange={setMe}><SelectTrigger aria-label="Choose your name"><SelectValue placeholder="Choose your name"/></SelectTrigger><SelectContent>{members.map(m=><SelectItem key={m.id} value={m.id}>{m.fullName}</SelectItem>)}</SelectContent></Select>
 {!me?<p className="text-sm text-secondary">Choose your name to see other members.</p>:<List emptyState={<p className="p-6 text-center text-sm text-secondary">No other members yet.</p>}>{others.map(m=><ListItem key={m.id} leading={<Media initials={m.fullName} shape="circle"/>} title={m.fullName} description={[m.regionCity,m.country].filter(Boolean).join(", ")} trailing={<><Button variant="secondary" size="sm" onClick={e=>{e.stopPropagation();navigate(`/matches/${m.id}/chat?me=${me}`)}}>Send SMS / Tuma SMS / Enviar SMS</Button>{liked.includes(m.id)?<Badge tone="success">Liked</Badge>:<Button variant="primary" size="sm" isLoading={busy===m.id} onClick={e=>{e.stopPropagation();like(m.id)}}>Like</Button>}</>}/>)}</List>}
 </div>;
}