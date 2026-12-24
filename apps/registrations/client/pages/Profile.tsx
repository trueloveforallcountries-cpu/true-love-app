import React from "react";
import { useNavigate } from "react-router-dom";
import { useAccount } from "../components/ProfileMenu";
import { useMyProfile, type Registration } from "../data";
import { PageHeader } from "../components/PageHeader";
import { Card } from "../components/Card";
import { Button } from "../components/Button";

const fields: Array<[string, keyof Registration]> = [
  ["Full name", "fullName"], ["WhatsApp phone", "whatsapp"], ["Gender", "gender"],
  ["Date of birth", "date"], ["Email", "email"], ["Country", "country"],
  ["Region / City", "regionCity"], ["Occupation", "occupation"],
  ["Marital status", "maritalStatus"], ["Why join", "whyJoin"],
  ["Emergency contact", "emergencyContact"], ["Declaration", "declaration"],
];

export default function ProfilePage() {
  const account = useAccount();
  const navigate = useNavigate();
  const email = account?.user?.email ?? "";
  const profile = useMyProfile();
  return <div className="space-y-4 md:space-y-6">
    <PageHeader title="My Profile" />
    {!email ? <Card className="p-4"><p>Please sign in to view your profile.</p></Card> :
      !profile ? <Card className="p-4 space-y-3"><p>No registration was found for {email}.</p><p className="text-sm text-secondary">Your profile is matched against the email on your signed-in account. Your existing registration has not been changed.</p></Card> :
      <Card className="p-4 space-y-4">
        <div><h2 className="text-lg font-semibold">{profile.fullName || "Member profile"}</h2><p className="text-sm text-secondary">{profile.email}</p></div>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {fields.map(([label, key]) => <div key={key} className="min-w-0 border-b border-border pb-2">
            <dt className="text-xs font-medium text-secondary">{label}</dt>
            <dd className="mt-1 whitespace-pre-wrap break-words text-sm">{profile[key] || "Not provided"}</dd>
          </div>)}
        </dl>
        <p className="text-xs text-secondary">Your saved registration details are shown here. No new form submission is needed.</p>
      </Card>}
    <Button variant="secondary" onClick={() => navigate("/")}>Back to Home</Button>
  </div>;
}
