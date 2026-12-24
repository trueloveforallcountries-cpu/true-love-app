// glide-ui: 47
//
// PageHeader — the page's h1 row: title, optional right-aligned actions,
// optional breadcrumbs above.
// props: title (string), actions? (ReactNode, right-aligned),
//   breadcrumbs? (the parent pages as { label, to }[] — drawn as a trail
//   that ends at the title — or any ReactNode, rendered as given).
// Deliberately NO subtitle/description slot: pages don't get subtitles —
// a sentence under the h1 restates it. Text that changes what the user
// does (a filter note, a caveat) belongs in the page body near the thing
// it qualifies.
// The h1's size/leading/weight come from the design register's theme.css
// (--type-title / --type-title-lh / --weight-title) with text-2xl
// font-semibold as the fallbacks — never hardcode them here or per call site,
// or console-legacy/editorial can't express their page-title treatment.
// Marginless — the page's space-y-* owns the rhythm.
// <PageHeader title="Routes" actions={<Button>New route</Button>} />
// <PageHeader title={route.name} breadcrumbs={[{ label: "Routes", to: "/routes" }]} />

import React from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { cn } from "@glide/cn";

export interface Breadcrumb {
	label: string;
	to: string;
}

export interface PageHeaderProps
	extends React.HTMLAttributes<HTMLDivElement> {
	title: string;
	/** Right-aligned action row — usually one primary Button. */
	actions?: React.ReactNode;
	/** The parent pages, outermost first; the trail ends at `title`. A ReactNode renders as given. */
	breadcrumbs?: Breadcrumb[] | React.ReactNode;
}

/** An array of `{ label, to }` objects, not a ReactNode array of elements (which renders as given). */
function isTrail(value: unknown): value is Breadcrumb[] {
	return Array.isArray(value) && value.every((item) => item !== null && typeof item === "object" && !React.isValidElement(item) && "to" in item);
}

function Trail({ items, current }: { items: Breadcrumb[]; current: string }) {
	return (
		<nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-sm text-secondary">
			{items.map((item) => (
				<React.Fragment key={item.to}>
					<Link to={item.to} className="min-w-0 truncate hover:text-primary">
						{item.label}
					</Link>
					<ChevronRight aria-hidden className="size-3.5 shrink-0" />
				</React.Fragment>
			))}
			<span aria-current="page" className="min-w-0 truncate text-primary">
				{current}
			</span>
		</nav>
	);
}

export function PageHeader({
	title,
	actions,
	breadcrumbs,
	className,
	...props
}: PageHeaderProps) {
	const trail = isTrail(breadcrumbs)
		? breadcrumbs.length
			? <Trail items={breadcrumbs} current={title} />
			: null
		: breadcrumbs;
	return (
		<div data-slot="page-header" className={cn(className)} {...props}>
			{trail ? <div className="mb-2">{trail}</div> : null}
			<div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
				<h1 className="min-w-0 text-[length:var(--type-title,1.5rem)] leading-[var(--type-title-lh,2rem)] [font-weight:var(--weight-title,600)] tracking-tight">
					{title}
				</h1>
				{actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
			</div>
		</div>
	);
}
