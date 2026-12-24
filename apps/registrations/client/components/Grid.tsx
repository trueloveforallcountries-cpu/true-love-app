// glide-ui: 47
//
// Grid / GridItem — the Collection archetype laid out as tiles, the third
// shape after DataTable (column scanning) and List (identifier + metadata
// rows). Reach for it when the set reads better as a field of things than as
// a stack of rows: a storefront, a listing page, people, categories, presets.
// props (Grid): columns? (2–6, default 4 — the count at the WIDEST
//   breakpoint; the ramp below it is fixed), ratio? ("1:1" | "4:3" | "3:4" |
//   "16:9" | "none", default "4:3"), frame? ("card" | "bare", default
//   "card"), isLoading? (skeleton tiles), emptyState? (ReactNode rendered
//   INSTEAD of the grid when there are no children — pass an <EmptyState />).
// props (GridItem): title, description?, image? (URL), imageAlt?,
//   placeholder? (ReactNode for the no-image state), trailing? (pill or
//   metadata), to?, onClick?, plus ratio?/frame? which default from the Grid.
//
// `ratio` and `frame` are the GRID's to set, because a tile that is shaped or
// framed differently from the one beside it is the defect this component
// exists to prevent. The Grid injects both into every direct GridItem child
// that hasn't set them, so you configure the surface once at the top; an item
// that passes its own still wins. Deliberately not context — the injection is
// one hop, visible in the DOM, and survives being read in isolation.
//
// THREE THINGS ARE INDEPENDENT, and the defaults only describe the common
// case (a framed grid of 4:3 photos):
//
//   ratio="none"   — no media box at all. A grid of text tiles is a real
//                    collection, not a degraded image grid, and it must not
//                    reserve a box it will never fill.
//   image absent   — media box RESERVED, holding a muted placeholder. This is
//                    the "should have a photo, hasn't got one" state:
//                    generation is conditional in the build environment, an
//                    upload can lag, a URL can 404 (onError falls back here
//                    too). Reserving is what keeps a half-illustrated grid
//                    flush instead of ragged.
//   frame="bare"   — no card around the tile. The image sits on the page and
//                    the caption sits under it, which is how a gallery or a
//                    storefront actually reads: at four or six across, a
//                    border around every tile is a page of boxes, and the
//                    image is already its own edge.
//
// Tiles are 2-up from the smallest screen (1-up only at columns={2}, whose
// tiles are meant to be large), so the tile label takes the type scale's HOLD
// pair — text-xs md:text-sm is 14px at every width. Without it the label
// would inflate a step exactly where the tiles are narrowest. Pinned at md,
// matching the scale's own breakpoint (see the design-system skill).
//
// Interactivity is derived as in ListItem: a tile with `to`/`onClick` gets a
// pointer, one with neither renders static. A framed tile takes its hover on
// the BORDER (it is bg-raised on the page background, so the hover:bg-inset
// rows use would push it darker than the page rather than lift it — same
// treatment as Kanban's cards); a bare tile has no border to take it, so its
// media dims instead.
// <Grid columns={4} ratio="1:1" frame="bare">
//   {products.map((p) => (
//     <GridItem key={p.id} to={`/products/${p.id}`} image={p.photo}
//       title={p.name} description={p.price} />
//   ))}
// </Grid>

import React from "react";
import { Link } from "react-router-dom";
import { cn } from "@glide/cn";
import { Card } from "./Card";
import { Media, type MediaRatioInput, type MediaStyle } from "./Media";

/** `Media`'s aspect set — which is the canvas's `Image` set, so a drawn ratio
 *  maps 1:1 — plus the text-only tile. Accepts Media's slash aliases too. */
export type GridRatio = MediaRatioInput | "none";

/** `card` draws the tile as a panel; `bare` drops the chrome and lets the
 *  media be its own edge. */
export type GridFrame = "card" | "bare";

// Full strings, not composed — Tailwind scans for complete class names, and
// the shell pre-seeds candidates from this file's string literals.
//
// Only columns={2} stays 1-up on a phone; its tiles are the large ones. Every
// denser grid is 2-up from the start, because a single column of small tiles
// is a list with pictures, and List already does that better.
const COLUMNS_CLASS: Record<2 | 3 | 4 | 5 | 6, string> = {
	2: "grid-cols-1 sm:grid-cols-2",
	3: "grid-cols-2 md:grid-cols-3",
	4: "grid-cols-2 md:grid-cols-4",
	5: "grid-cols-2 md:grid-cols-3 lg:grid-cols-5",
	6: "grid-cols-2 md:grid-cols-4 lg:grid-cols-6",
};

/** The gutter tightens as the tiles get smaller. Both values are on the
 *  spacing scale; nothing here is per-caller. */
const gapClass = (columns: number) => (columns >= 5 ? "gap-3" : "gap-4");

export interface GridProps {
	children?: React.ReactNode;
	/** Tiles across at the widest breakpoint (2–6). The ramp below is fixed. */
	columns?: 2 | 3 | 4 | 5 | 6;
	/** Media shape for every tile. `"none"` renders text-only tiles. */
	ratio?: GridRatio;
	/** `"card"` frames each tile as a panel; `"bare"` drops the chrome. */
	frame?: GridFrame;
	/** Render skeleton tiles while data loads. */
	isLoading?: boolean;
	/** Rendered instead of the grid when empty — pass an <EmptyState />. */
	emptyState?: React.ReactNode;
	className?: string;
}

export function Grid({
	children,
	columns = 4,
	ratio = "4:3",
	frame = "card",
	isLoading,
	emptyState,
	className,
}: GridProps) {
	const grid = cn(
		"grid",
		gapClass(columns),
		COLUMNS_CLASS[columns],
		className,
	);

	if (isLoading) {
		return (
			<div data-slot="grid" className={grid}>
				{Array.from({ length: columns * 2 }, (_, i) => (
					<GridSkeleton key={i} ratio={ratio} frame={frame} />
				))}
			</div>
		);
	}

	// `toArray`, not `count`: `count` counts a rendered-nothing child as one
	// (`Children.count(false) === 1`), so the near-universal conditional form
	// `{items.length > 0 && items.map(…)}` would report a child on an empty
	// list and render a bare grid div — no empty state, no fallback copy.
	// `toArray` drops null/false/undefined, which is the question being asked.
	if (React.Children.toArray(children).length === 0) {
		// Nothing to render the empty state inside — the tiles were the
		// surfaces — so it sits on the page the way EmptyState expects.
		return (
			<div data-slot="grid" className={className}>
				{emptyState ?? (
					<p className="px-6 py-12 text-center text-sm text-secondary">
						Nothing here yet.
					</p>
				)}
			</div>
		);
	}

	return (
		<div data-slot="grid" className={grid}>
			{React.Children.map(children, (child) => {
				if (!React.isValidElement(child) || child.type !== GridItem)
					return child;
				const item = child as React.ReactElement<GridItemProps>;
				return React.cloneElement(item, {
					ratio: item.props.ratio ?? ratio,
					frame: item.props.frame ?? frame,
				});
			})}
		</div>
	);
}

function GridSkeleton({ ratio, frame }: { ratio: GridRatio; frame: GridFrame }) {
	const bars = (
		<>
			<div className="h-3 w-3/5 animate-pulse rounded bg-inset" />
			<div className="mt-2 h-3 w-2/5 animate-pulse rounded bg-inset" />
		</>
	);
	const media =
		ratio === "none" ? null : (
			// The skeleton borrows Media purely for the reserved box — no image,
			// no glyph, just the shape the tile will settle into.
			<Media
				ratio={ratio}
				icon={<span />}
				className={cn("animate-pulse", frame === "bare" && "rounded-lg")}
			/>
		);

	if (frame === "bare") {
		return (
			<div data-slot="grid-skeleton">
				{media}
				<div className={cn(media && "pt-2")}>{bars}</div>
			</div>
		);
	}
	return (
		<Card data-slot="grid-skeleton" className="overflow-hidden p-0">
			{media}
			<div className="p-[var(--panel-pad,1rem)]">{bars}</div>
		</Card>
	);
}

export interface GridItemProps {
	title: React.ReactNode;
	/** Muted second line under the title. */
	description?: React.ReactNode;
	/** Image URL. Omit it and the reserved box holds the placeholder. */
	image?: string;
	/** Subject to generate an image of when there is no URL — forwarded to the
	 *  tile's `Media`, so a data row can carry a short subject phrase instead
	 *  of a stored URL. `image` wins when both are given. See `Media.prompt`. */
	prompt?: string;
	/** Style for a generated image — one canonical look per app, forwarded to
	 *  `Media`. See `Media.style`. */
	style?: MediaStyle | (string & {});
	/** Seed for a generated image — vary it (e.g. the row id) so pooled prompt
	 *  shapes still differ tile to tile. See `Media.seed`. */
	seed?: number;
	/** Alt text. Defaults to "" — the title already names the thing, so the
	 *  image is decorative and a repeat would announce it twice. Pass a
	 *  string only when the image carries information the title does not. */
	imageAlt?: string;
	/** Defaults from the Grid. Set it here only to override one tile. */
	ratio?: GridRatio;
	/** Defaults from the Grid. Set it here only to override one tile. */
	frame?: GridFrame;
	/** Shown in the media box with no image — defaults to a muted icon. */
	placeholder?: React.ReactNode;
	/** Pill or metadata, aligned to the title's right. */
	trailing?: React.ReactNode;
	/** Route path — renders the tile as a Link (navigation, back-button friendly). */
	to?: string;
	/** Tile-level action. Prefer `to` when the tile opens a detail page. */
	onClick?: () => void;
	className?: string;
}

export function GridItem({
	title,
	description,
	image,
	prompt,
	style,
	seed,
	imageAlt,
	ratio = "4:3",
	frame = "card",
	placeholder,
	trailing,
	to,
	onClick,
	className,
}: GridItemProps) {
	const interactive = Boolean(to || onClick);
	const bare = frame === "bare";

	const media =
		ratio === "none" ? null : (
			<Media
				image={image}
				prompt={prompt}
				style={style}
				seed={seed}
				alt={imageAlt}
				icon={placeholder}
				ratio={ratio}
				className={cn(
					// Framed, the card's own overflow-hidden rounds the media with
					// it; bare, the media has to carry the radius itself.
					bare && "rounded-lg",
					interactive && bare && "transition-opacity group-hover:opacity-90",
				)}
			/>
		);

	const body = (
		<div
			className={cn(
				"flex items-start gap-3",
				// Framed, the body carries the register's panel padding. Bare, the
				// caption hangs under the media on the page's own margins — padding
				// there would indent it away from the image edge it aligns to.
				bare ? (media ? "pt-2" : undefined) : "p-[var(--panel-pad,1rem)]",
			)}
		>
			<span className="min-w-0 flex-1">
				{/* Held at 14px: the tiles are 2-up on a phone, where an unpinned
				    step would inflate exactly where they are narrowest. */}
				<span className="block truncate text-xs font-medium md:text-sm">
					{title}
				</span>
				{description ? (
					// Truncated, not wrapped: every tile keeps the same body height,
					// so the grid's rows stay flush instead of going ragged.
					<span className="mt-0.5 block truncate text-xs text-secondary">
						{description}
					</span>
				) : null}
			</span>
			{trailing ? (
				<span className="shrink-0 text-xs text-secondary">{trailing}</span>
			) : null}
		</div>
	);

	const inner = (
		<>
			{media}
			{body}
		</>
	);
	const control = to ? (
		<Link to={to} className="block focus-visible:outline-none">
			{inner}
		</Link>
	) : onClick ? (
		<button
			type="button"
			onClick={onClick}
			className="block w-full cursor-pointer text-left focus-visible:outline-none"
		>
			{inner}
		</button>
	) : (
		inner
	);

	const shared = cn(
		interactive && "cursor-pointer",
		// The ring lives on the tile, not the inner control, because a framed
		// control is clipped by overflow-hidden and its own ring would be cut
		// off at the tile's edges.
		interactive &&
			"has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-focus-ring",
		className,
	);

	if (bare) {
		return (
			<div data-slot="grid-item" className={cn("group", shared)}>
				{control}
			</div>
		);
	}
	return (
		<Card
			data-slot="grid-item"
			className={cn(
				// p-0 + overflow-hidden: the media is full-bleed to the card's edges
				// and clipped by its radius; the padding moves onto the body below,
				// still reading the register's --panel-pad.
				"overflow-hidden p-0",
				interactive && "transition-colors hover:border-border-strong",
				shared,
			)}
		>
			{control}
		</Card>
	);
}
