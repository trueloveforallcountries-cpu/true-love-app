// glide-ui: 47
//
// DataTable — tokened @tanstack/react-table wrapper: bordered panel, sortable
// headers, loading skeleton, empty slot, optional row navigation.
// props: columns (ColumnDef<T>[]), data (T[]),
//   getRowHref? (row => path — the FIRST cell renders as a real <Link> to it
//     and the whole row is clickable; put the row's identifying column first),
//   onRowClick? (row => void — prefer getRowHref for detail pages),
//   isLoading? (renders skeleton rows), emptyState? (ReactNode — rendered
//   inside the panel when data is empty; pass an <EmptyState />),
//   initialSort? (SortingState).
// Sorting is on by default per column; disable per column with enableSorting: false.
// Rows without getRowHref/onRowClick render static — no hover (a hover on a
// read-only row is a false affordance; don't add one for scanning).
// Navigation is an anchor, not a navigate() call on the <tr>: that is what
// keeps the row keyboard-reachable, announceable by assistive tech, and
// cmd/middle-clickable into a new tab. Same contract as List's `to`.
// The panel scrolls horizontally on overflow — never the page. Cells never
// wrap: a wide table on a phone scrolls inside its panel instead of crushing
// a column to one letter per line.
// <DataTable columns={cols} data={rows} getRowHref={(r) => `/items/${r.id}`} />

import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
	flexRender,
	getCoreRowModel,
	getSortedRowModel,
	useReactTable,
	type ColumnDef,
	type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { cn } from "@glide/cn";

export interface DataTableProps<T> {
	columns: ColumnDef<T, unknown>[];
	data: T[];
	/** Row → detail path. The first cell becomes a `<Link>` to it (the row's
	 *  keyboard/AT/new-tab route) and the whole row is clickable. */
	getRowHref?: (row: T) => string;
	/** Row-level action. Prefer `getRowHref` when the row opens a detail page. */
	onRowClick?: (row: T) => void;
	/** Render skeleton rows while data loads. */
	isLoading?: boolean;
	/** Shown inside the panel when `data` is empty — pass an <EmptyState />. */
	emptyState?: React.ReactNode;
	initialSort?: SortingState;
	className?: string;
}

export function DataTable<T>({
	columns,
	data,
	getRowHref,
	onRowClick,
	isLoading,
	emptyState,
	initialSort,
	className,
}: DataTableProps<T>) {
	const [sorting, setSorting] = useState<SortingState>(initialSort ?? []);
	const navigate = useNavigate();
	const table = useReactTable({
		data,
		columns,
		state: { sorting },
		onSortingChange: setSorting,
		getCoreRowModel: getCoreRowModel(),
		getSortedRowModel: getSortedRowModel(),
	});

	const interactive = Boolean(getRowHref || onRowClick);
	// A whole-row click is a mouse convenience; it is never the only route.
	// It must not fire when the click landed on something that handles its
	// own activation — including the first cell's Link, which would otherwise
	// navigate twice and push two history entries.
	const rowClick = (row: T) => (e: React.MouseEvent) => {
		if ((e.target as HTMLElement).closest("a,button,input,select,textarea,label"))
			return;
		if (getRowHref) navigate(getRowHref(row));
		else onRowClick?.(row);
	};

	return (
		<div
			data-slot="data-table"
			className={cn(
				"overflow-x-auto rounded-[var(--radius-panel,var(--radius-lg))] border border-panel-line bg-raised shadow-[var(--shadow-panel)]",
				className,
			)}
		>
			<table className="w-full text-sm">
				<thead>
					{table.getHeaderGroups().map((hg) => (
						<tr key={hg.id} className="border-b border-border">
							{hg.headers.map((header) => {
								const canSort = header.column.getCanSort();
								const dir = header.column.getIsSorted();
								return (
									<th
										key={header.id}
										className="whitespace-nowrap px-4 first:pl-[var(--row-pad-x,1rem)] last:pr-[var(--row-pad-x,1rem)] py-2.5 text-left text-xs font-medium text-secondary"
									>
										{canSort ? (
											<button
												type="button"
												className="inline-flex cursor-pointer items-center gap-1 hover:text-primary"
												onClick={header.column.getToggleSortingHandler()}
											>
												{flexRender(
													header.column.columnDef.header,
													header.getContext(),
												)}
												{dir === "asc" ? (
													<ArrowUp className="size-3" />
												) : dir === "desc" ? (
													<ArrowDown className="size-3" />
												) : (
													<ChevronsUpDown className="size-3 opacity-50" />
												)}
											</button>
										) : (
											flexRender(
												header.column.columnDef.header,
												header.getContext(),
											)
										)}
									</th>
								);
							})}
						</tr>
					))}
				</thead>
				<tbody className="divide-y divide-border-weak">
					{isLoading ? (
						Array.from({ length: 5 }, (_, i) => (
							<tr key={i}>
								{columns.map((_col, c) => (
									<td key={c} className="px-4 first:pl-[var(--row-pad-x,1rem)] last:pr-[var(--row-pad-x,1rem)] py-[var(--row-pad-y,0.75rem)]">
										<div className="h-3 w-4/5 animate-pulse rounded bg-inset" />
									</td>
								))}
							</tr>
						))
					) : table.getRowModel().rows.length === 0 ? (
						<tr>
							<td colSpan={columns.length}>
								{emptyState ?? (
									<p className="px-4 py-12 text-center text-sm text-secondary">
										Nothing here yet.
									</p>
								)}
							</td>
						</tr>
					) : (
						table.getRowModel().rows.map((row) => (
							<tr
								key={row.id}
								className={cn(
									interactive && "cursor-pointer hover:bg-inset",
									// Only the onRowClick row is focusable itself; a
									// getRowHref row is reached through its first cell's Link.
									!getRowHref &&
										onRowClick &&
										"focus-visible:outline-none focus-visible:inset-ring-2 focus-visible:inset-ring-focus-ring",
								)}
								tabIndex={!getRowHref && onRowClick ? 0 : undefined}
								onClick={interactive ? rowClick(row.original) : undefined}
								onKeyDown={
									!getRowHref && onRowClick
										? (e) => {
												if (e.key !== "Enter" && e.key !== " ") return;
												if (e.target !== e.currentTarget) return;
												e.preventDefault();
												onRowClick(row.original);
											}
										: undefined
								}
							>
								{row.getVisibleCells().map((cell, i) => {
									const content = flexRender(
										cell.column.columnDef.cell,
										cell.getContext(),
									);
									return (
										<td
											key={cell.id}
											className="whitespace-nowrap px-4 first:pl-[var(--row-pad-x,1rem)] last:pr-[var(--row-pad-x,1rem)] py-[var(--row-pad-y,0.75rem)]"
										>
											{i === 0 && getRowHref ? (
												// The row's real navigation control. An <a href>
												// is what makes the row keyboard-reachable, gives
												// assistive tech a link to announce, and keeps
												// cmd/middle-click opening a new tab — none of
												// which a navigate() on the <tr> can do.
												<Link
													to={getRowHref(row.original)}
													className="block rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
												>
													{content}
												</Link>
											) : (
												content
											)}
										</td>
									);
								})}
							</tr>
						))
					)}
				</tbody>
			</table>
		</div>
	);
}
