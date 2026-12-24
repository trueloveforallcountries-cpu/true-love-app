// glide-ui: 47
//
// Card — the design system's card recipe as a component: bg-raised border
// border-panel-line rounded-lg (the panel stroke: the border rung, or none
// where the register edges panels with its shadow — clean; editorial rules the
// top edge only and squares the corner through --radius-panel). Padding reads the register's --panel-pad token
// (1rem in console; the design register's theme.css re-points it) — don't
// hand-tune padding per register, the token does it. That enforcement is the
// whole reason this is a component and not three classes you type: p-4 is the
// prior every model reaches for, and it ignores the register.
// Elevation is the border, plus the register's panel shadow
// (`--shadow-panel`: none in console, the register's own lift in a themed app,
// derived by the shell). Never add any other shadow on top of it.
//
// One part, deliberately. There is no CardHeader/CardTitle: a title slot next
// to a panel that wants a title is an invitation to wrap one, and a pod build
// took it — three DataTables and Lists boxed inside Cards purely to carry a
// heading, border inside a border. Title a card with a plain <h3> inside it,
// and title a DataTable/List/Kanban with an <h2> ABOVE it — those draw
// their own panel and must never be wrapped in this.
// <Card><h3 className="text-base font-semibold">Billing</h3>…</Card>

import React from "react";
import { cn } from "@glide/cn";

export function Card({
	className,
	...props
}: React.HTMLAttributes<HTMLDivElement>) {
	return (
		<div
			data-slot="card"
			className={cn(
				"rounded-[var(--radius-panel,var(--radius-lg))] border border-panel-line bg-raised shadow-[var(--shadow-panel)] p-[var(--panel-pad,1rem)]",
				className,
			)}
			{...props}
		/>
	);
}
