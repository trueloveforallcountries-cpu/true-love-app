import React from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/Button";
import { List, ListItem } from "../components/List";
import { Media } from "../components/Media";
import { EmptyState } from "../components/EmptyState";
import { getMyMember, getMyMatches } from "../lib/memberData";

export default function MatchesPage() {
 const navigate=useNavigate();
 const {data:me,error:meError}=useQuery({queryKey:["my-member"],queryFn:getMyMember,retry:false});
 const {data:matches=[],isLoading}=useQuery({queryKey:["my-matches",me?.id],enabled:!!me,queryFn:()=>getMyMatches(me!.id)});
 return <div className="space-y-4 md:space-y-6">
  <PageHeader title="Matches" />
  <Button className="w-full" variant="primary" disabled={!me || matches.length===0} onClick={()=>navigate(`/matches/${matches[0].id}/pay`)}>Continue chatting / Endelea kuongea / Seguir hablando</Button>
  {!me ? <p className="text-sm text-secondary">{meError instanceof Error?meError.message:"Sign in to see your matches."}</p> : isLoading ? <p className="text-sm text-secondary">Loading matches…</p> : matches.length===0 ? <EmptyState title="No matches yet" description="A match appears when you and another member like each other."/> : <List>{matches.map(m=><ListItem key={m.id} leading={<Media initials={m.full_name} shape="circle"/>} title={m.full_name} description={[m.region_city,m.country].filter(Boolean).join(", ")} trailing={<Button size="sm" variant="primary" onClick={()=>navigate(`/matches/${m.id}/pay`)}>Continue chatting</Button>}/>)}</List>}
 </div>;
}
