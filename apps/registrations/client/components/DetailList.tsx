// glide-ui: 47
//
// DetailList — the fields of one record as label/value rows: labels in one
// muted column, values beside them, hairlines between rows. A record page's
// "details" block, and the body of a record sheet. No surface of its own, so it
// sits on the page, in a Card, or in a Dialog.
// props: DetailList (title?, children: DetailItem rows, className?);
//   DetailItem (label, children: the value, href?: a tel:/mailto:/URL that
//   makes the value a link, className?). A missing value renders as "—".
// Label and value share a row at every width (a 7.5rem label column on a
// phone, 10rem from sm): stacking them doubled a record page's length.
// <DetailList title="Details"><DetailItem label="Phone" href="tel:+14155550142">(415) 555-0142</DetailItem></DetailList>

import React from "react";
import { cn } from "@glide/cn";

export interface DetailListProps extends React.HTMLAttributes<HTMLDListElement> {
	title?: string;
}

export interface DetailItemProps {
	label: React.ReactNode;
	children?: React.ReactNode;
	href?: string;
	className?: string;
}

export function DetailList({ title, className, children, ...props }: DetailListProps) {
	return (
		<section className="min-w-0">
			{title && <h2 className="pb-2 text-lg font-semibold text-primary">{title}</h2>}
			<dl data-slot="detail-list" className={cn("divide-y divide-border-weak border-y border-border-weak", className)} {...props}>
				{children}
			</dl>
		</section>
	);
}

export function DetailItem({ label, children, href, className }: DetailItemProps) {
	const empty = children === undefined || children === null || children === "";
	const value = empty ? <span className="text-secondary">—</span> : children;
	return (
		<div data-slot="detail-item" className={cn("grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)] gap-3 py-2.5 text-sm sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] sm:gap-4", className)}>
			<dt className="text-secondary">{label}</dt>
			<dd className="min-w-0 break-words font-medium text-primary">
				{href && !empty ? (
					<a href={href} className="text-accent-ink hover:underline">
						{value}
					</a>
				) : (
					value
				)}
			</dd>
		</div>
	);
}
