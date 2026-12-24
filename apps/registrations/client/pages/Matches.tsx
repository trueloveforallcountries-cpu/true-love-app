import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/Button";
import { List, ListItem } from "../components/List";
import { Media } from "../components/Media";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/Select";
import { EmptyState } from "../components/EmptyState";

type Match = { id: string; fullName: string; country: string; regionCity: string; paymentStatus: string | null };
type Member = { id: string; fullName: string };
export default function MatchesPage() {
 const navigate=useNavigate(); const [me,setMe]=useState("");
 const {data:members=[]}=useQuery<Member[]>({queryKey:["members"],queryFn:()=>fetch("/app-api/members").then(r=>r.json())});
 const {data:matches=[]}=useQuery<Match[]>({queryKey:["matches",me],enabled:me!=="",queryFn:()=>fetch(`/app-api/matches/${me}`).then(r=>r.json())});
 return <div className="space-y-4 md:space-y-6">
  <PageHeader title="Matches" />
  <Button className="w-full" variant="primary" disabled={!me || matches.length===0} onClick={()=>navigate(`/matches/${matches[0].id}/pay?me=${me}`)}>Continue chatting / Endelea kuongea / Seguir hablando</Button>
  <Select value={me} onValueChange={setMe}><SelectTrigger aria-label="Choose your name"><SelectValue placeholder="Choose your name"/></SelectTrigger><SelectContent>{members.map(m=><SelectItem key={m.id} value={m.id}>{m.fullName}</SelectItem>)}</SelectContent></Select>
  {!me ? <p className="text-sm text-secondary">Choose your name to see your matches.</p> : matches.length===0 ? <EmptyState title="No matches yet" description="A match appears when you and another member like each other."/> : <List>{matches.map(m=><ListItem key={m.id} leading={<Media initials={m.fullName} shape="circle"/>} title={m.fullName} description={[m.regionCity,m.country].filter(Boolean).join(", ")} trailing={<Button size="sm" variant="primary" onClick={()=>navigate(`/matches/${m.id}/pay?me=${me}`)}>Continue chatting</Button>}/>)}</List>}
 </div>;
}