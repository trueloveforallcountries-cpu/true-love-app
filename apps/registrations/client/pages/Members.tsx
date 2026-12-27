import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/Button";
import { List,ListItem } from "../components/List";
import { Media } from "../components/Media";
import { Badge } from "../components/Badge";
import { toast } from "../components/Toast";
import { getMyMember, getMemberDirectory, getMyLikes, likeMember } from "../lib/memberData";

export default function MembersPage(){
 const navigate=useNavigate();const qc=useQueryClient();const [busy,setBusy]=useState<number|null>(null);
 const {data:me,error:meError}=useQuery({queryKey:["my-member"],queryFn:getMyMember,retry:false});
 const {data:members=[],isLoading}=useQuery({queryKey:["member-directory"],queryFn:getMemberDirectory,enabled:!!me});
 const {data:liked=[]}=useQuery({queryKey:["my-member-likes",me?.id],queryFn:()=>getMyLikes(me!.id),enabled:!!me});
 async function like(toMemberId:number){if(!me)return;setBusy(toMemberId);try{await likeMember(me.id,toMemberId);await qc.invalidateQueries({queryKey:["my-member-likes",me.id]});await qc.invalidateQueries({queryKey:["my-matches",me.id]});toast("Like saved");}catch(e){toast.error(e instanceof Error?e.message:"Could not save your like");}finally{setBusy(null);}}
 const others=members.filter(m=>m.id!==me?.id);
 return <div className="space-y-4 md:space-y-6"><PageHeader title="Members"/>
 {!me?<p className="text-sm text-secondary">{meError instanceof Error?meError.message:"Sign in to see members."}</p>:isLoading?<p className="text-sm text-secondary">Loading members…</p>:<List emptyState={<p className="p-6 text-center text-sm text-secondary">No other members yet.</p>}>{others.map(m=><ListItem key={m.id} leading={<Media initials={m.full_name} shape="circle"/>} title={m.full_name} description={[m.region_city,m.country].filter(Boolean).join(", ")} trailing={<><Button variant="secondary" size="sm" onClick={e=>{e.stopPropagation();navigate(`/matches/${m.id}/chat`)}}>Send SMS / Tuma SMS / Enviar SMS</Button>{liked.includes(m.id)?<Badge tone="success">Liked</Badge>:<Button variant="primary" size="sm" isLoading={busy===m.id} onClick={e=>{e.stopPropagation();like(m.id)}}>Like</Button>}</>}/>)}</List>}
 </div>;
}
