// glide-ui: 47
//
// List / ListItem — a bordered panel of rows (the Collection archetype's list).
// List wraps children in bg-raised + border + row dividers.
// Interactivity is derived: a row with `to`/`onClick` gets hover:bg-inset +
// cursor-pointer; a row with neither renders static — no hover, no cursor
// (a hover state on a dead row is a false affordance). Don't add your own.
// Pass `to` whenever the record has a detail page — the ROW is the link.
// <List isLoading={isLoading} emptyState={<EmptyState title="No jobs yet" />}>
//   <ListItem to={`/jobs/${job.id}`} title={job.name} description={job.site} trailing={<span …>pill</span>} />
// </List>
//
// isLoading and emptyState are the collection's, exactly as on DataTable and
// Grid. The states belong to the surface that knows its own row metrics.

import React from "react";
import { Link } from "react-router-dom";
import { cn } from "@glide/cn";
import { Media } from "./Media";

export interface ListProps extends React.HTMLAttributes<HTMLDivElement> {
	/** Render skeleton rows while data loads. */
	isLoading?: boolean;
	/** Shown inside the panel when there are no rows — pass an <EmptyState />. */
	emptyState?: React.ReactNode;
}

export function List({
	children,
	isLoading,
	emptyState,
	className,
	...props
}: ListProps) {
	// The dividers are composed in rather than switched off with `divide-y-0`
	// on the empty branch: both compile at the same specificity, so which one
	// wins is generated-CSS order, not class order in the string.
	const panel = (dividers: boolean) =>
		cn(
			"overflow-hidden rounded-[var(--radius-panel,var(--radius-lg))] border border-panel-line bg-raised shadow-[var(--shadow-panel)]",
			dividers && "divide-y divide-border-weak",
			className,
		);

	if (isLoading) {
		return (
			<div data-slot="list" className={panel(true)} {...props}>
				{Array.from({ length: 5 }, (_, i) => (
					<ListSkeleton key={i} />
				))}
			</div>
		);
	}

	// `toArray`, not `count`: `count` counts a rendered-nothing child as one
	// (`Children.count(false) === 1`), so the near-universal conditional form
	// `{items.length > 0 && items.map(…)}` would report a row on an empty list
	// and render a bare bordered strip. `toArray` drops null/false/undefined,
	// which is the question being asked. Same reasoning as Grid.
	if (React.Children.toArray(children).length === 0) {
		// The empty state sits INSIDE the panel — unlike Grid, whose tiles were
		// the surfaces, List's own border is the surface and dropping it would
		// make an empty list read as a missing one.
		return (
			<div data-slot="list" className={panel(false)} {...props}>
				{emptyState ?? (
					<p className="px-4 py-12 text-center text-sm text-secondary">
						Nothing here yet.
					</p>
				)}
			</div>
		);
	}

	return (
		<div data-slot="list" className={panel(true)} {...props}>
			{children}
		</div>
	);
}

/** One skeleton row, on ListItem's own metrics so the panel doesn't jump when
 *  the data lands. Two bars, matching Grid's tile skeleton: `description` is
 *  what a list row is FOR, and the exemplar and both shipped shapes carry it. */
function ListSkeleton() {
	return (
		<div
			data-slot="list-skeleton"
			className="flex w-full items-center gap-3 px-[var(--row-pad-x,1rem)] py-[var(--row-pad-y,0.75rem)]"
		>
			<span className="min-w-0 flex-1">
				<span className="block h-3 w-2/5 animate-pulse rounded bg-inset" />
				<span className="mt-2 block h-3 w-3/5 animate-pulse rounded bg-inset" />
			</span>
		</div>
	);
}

export interface ListItemProps {
	title: React.ReactNode;
	/** Muted second line under the title. */
	description?: React.ReactNode;
	/** Row's leading slot. A bare icon renders inline and muted; a `<Media>`
	 *  renders as itself — that is the thumbnail, avatar, and icon-chip route,
	 *  and it reserves its box whether or not an image arrives. */
	leading?: React.ReactNode;
	/** Pill, metadata, or chevron at the row's end. */
	trailing?: React.ReactNode;
	/** Route path — renders the row as a Link (navigation, back-button friendly). */
	to?: string;
	/** Row-level action. Prefer `to` when the row opens a detail page. */
	onClick?: () => void;
	className?: string;
}

export function ListItem({
	title,
	description,
	leading,
	trailing,
	to,
	onClick,
	className,
}: ListItemProps) {
	const interactive = Boolean(to || onClick);
	// A <Media> leading slot is passed through untouched; anything else is
	// treated as a bare inline icon, which is what `leading` used to be.
	const leadingIsMedia =
		React.isValidElement(leading) && leading.type === Media;
	const rowClass = cn(
		"flex w-full flex-wrap items-center gap-x-3 gap-y-2 px-[var(--row-pad-x,1rem)] py-[var(--row-pad-y,0.75rem)] text-left",
		interactive && "cursor-pointer hover:bg-inset",
		className,
	);
	const body = (
		<>
			{leadingIsMedia ? (
				// Media sizes, shrinks and hides itself, and its `alt` is its own
				// call — wrapping it in the decorative icon span would force the
				// row's inline-icon sizing onto a thumbnail and swallow that alt.
				leading
			) : leading ? (
				<span
					aria-hidden="true"
					className="shrink-0 text-secondary [&>svg]:size-4"
				>
					{leading}
				</span>
			) : null}
			{/* `contain: inline-size` takes the text out of the row's intrinsic
			    width. `truncate` alone still reports the full one-line text as the
			    row's min-content, so a List inside a grid column or a flex child
			    (any page that does not add `min-w-0` itself) grew to the longest
			    title and pushed the page past a 390 px phone. Now the text column
			    takes what is left beside `leading` and `trailing` and truncates.
			    Its floor is 9rem: when `leading` + 9rem + `trailing` do not fit
			    (a badge AND a button on a phone, or a List in a narrow column),
			    the row wraps and `trailing` drops to its own line instead of
			    crushing the title to "Hanr". */}
			<span className="min-w-[min(9rem,100%)] flex-1 [contain:inline-size]">
				<span className="block truncate text-sm font-medium">{title}</span>
				{description ? (
					<span className="mt-0.5 block truncate text-xs text-secondary">
						{description}
					</span>
				) : null}
			</span>
			{trailing ? (
				<span
					data-slot="list-item-trailing"
					className="ml-auto flex max-w-full shrink-0 flex-wrap items-center justify-end gap-2 text-xs text-secondary"
				>
					{trailing}
				</span>
			) : null}
		</>
	);

	if (to) {
		return (
			<Link data-slot="list-item" to={to} className={rowClass}>
				{body}
			</Link>
		);
	}
	if (onClick) {
		return (
			<button
				data-slot="list-item"
				type="button"
				onClick={onClick}
				className={rowClass}
			>
				{body}
			</button>
		);
	}
	return (
		<div data-slot="list-item" className={rowClass}>
			{body}
		</div>
	);
}
