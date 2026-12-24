import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Heart, Users, MessageCircle, CreditCard } from "lucide-react";
import { PageHeader } from "../components/PageHeader";
import { Grid, GridItem } from "../components/Grid";
import { EmptyState } from "../components/EmptyState";
import { Button } from "../components/Button";

type Member = {
  id: string;
  fullName: string;
  country: string | null;
  regionCity: string | null;
  occupation: string | null;
  likesGiven: number;
};

async function loadMembers(): Promise<Member[]> {
  const response = await fetch("/app-api/members");
  if (!response.ok) throw new Error("Could not load members");
  const data: unknown = await response.json();
  if (!Array.isArray(data)) throw new Error("Unexpected members response");
  return data as Member[];
}

export default function HomePage() {
  const members = useQuery({ queryKey: ["home-members"], queryFn: loadMembers });
  const latest = (members.data ?? []).slice(0, 6);

  return (
    <div className="space-y-6">
      <PageHeader title="True Love — Penzi la Dhati" />
      <section className="rounded-2xl border border-border bg-surface p-5 md:p-8">
        <div className="max-w-2xl space-y-3">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent-ink">
            <Heart className="size-6" />
          </div>
          <h2 className="text-2xl font-semibold">Find a meaningful connection</h2>
          <p className="text-sm leading-6 text-secondary">
            Meet members, like people you are interested in, and see your mutual matches.
            Your first two messages are free. Continued chatting opens through Payment
            after the owner approves your payment proof.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Button asChild><Link to="/members"><Users className="mr-2 size-4" />Browse members</Link></Button>
            <Button variant="secondary" asChild><Link to="/matches"><MessageCircle className="mr-2 size-4" />My matches</Link></Button>
            <Button variant="tertiary" asChild><Link to="/payment"><CreditCard className="mr-2 size-4" />Payment</Link></Button>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Recently joined members</h2>
          <Link to="/members" className="text-sm font-medium text-accent-ink underline">See all</Link>
        </div>
        {members.isLoading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-inset" />)}
          </div>
        ) : members.isError ? (
          <p className="rounded-xl border border-border p-4 text-sm text-secondary">
            Members are temporarily unavailable. Please try again.
          </p>
        ) : (
          <Grid columns={3} ratio="none" frame="card" emptyState={
            <EmptyState icon={<Users />} title="No members yet" description="New members will appear here." />
          }>
            {latest.map((member) => (
              <GridItem
                key={member.id}
                to="/members"
                title={member.fullName || "Member"}
                description={[member.regionCity, member.country].filter(Boolean).join(" · ") || "Member"}
              />
            ))}
          </Grid>
        )}
      </section>
    </div>
  );
}
