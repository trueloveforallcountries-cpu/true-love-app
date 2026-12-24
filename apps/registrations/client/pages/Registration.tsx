import React from "react";
import {useParams,useNavigate} from "react-router-dom";
import {useRegistrations} from "../data";
import {Button} from "../components/Button";
import {Card} from "../components/Card";
import {PageHeader} from "../components/PageHeader";
import {DetailList,DetailItem} from "../components/DetailList";
import {Badge} from "../components/Badge";
import {EmptyState} from "../components/EmptyState";
import {Media} from "../components/Media";
import {UserRound} from "lucide-react";
export default function RegistrationPage(){
 const {id}=useParams();const navigate=useNavigate();const registrations=useRegistrations();const reg=registrations.find(r=>r.id===id);
 if(!reg)return <EmptyState icon={<UserRound/>} title="Registration not found" description="This registration may have been removed." action={<Button onClick={()=>navigate("/registrations")}>Back to registrations</Button>}/>;
 const parsed=new Date(reg.timestamp);const submitted=isNaN(parsed.getTime())?"—":parsed.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
 return <><PageHeader title={reg.fullName} breadcrumbs={[{label:"Registrations",to:"/registrations"}]} actions={<Button variant="secondary" onClick={()=>navigate(`/registrations/${id}/edit`)}>Edit</Button>}/><div className="flex items-center gap-3"><Media initials={reg.fullName} shape="circle"/><div className="min-w-0"><p className="text-sm text-secondary">Submitted {submitted}</p><Badge tone="info">{reg.country}</Badge></div></div><Card><DetailList title="Member profile"><DetailItem label="Full name">{reg.fullName}</DetailItem><DetailItem label="Gender">{reg.gender}</DetailItem><DetailItem label="Country">{reg.country}</DetailItem><DetailItem label="Region / City">{reg.regionCity}</DetailItem><DetailItem label="Occupation">{reg.occupation}</DetailItem><DetailItem label="Marital status">{reg.maritalStatus}</DetailItem></DetailList></Card><Card><h3 className="text-base font-semibold">Why they want to join</h3><p className="mt-2 whitespace-pre-line text-sm text-primary">{reg.whyJoin}</p></Card><Card><h3 className="text-base font-semibold">Declaration</h3><p className="mt-2 text-sm text-secondary">{reg.declaration}</p></Card></>;
}