// glide-ui: 47
//
// Nav — responsive app nav. Desktop: sticky full-bleed top bar (translucent
// backdrop over the nav surface + hairline), or a fixed left sidebar (w-56)
// with layout="sidebar" — the page clears it with md:ml-56 (App.tsx's content surface).
// Mobile: floating pill at the bottom (both layouts).
// Surface and edge come from the nav role tokens (bg-nav, plus --shadow-nav
// on the top bar / border-nav-line on the sidebar), which the design register
// re-points — never restyle them here. The top bar draws its edge ONLY through
// --shadow-nav: a border under that shadow is a second rule (see the note on
// the bar below).
// items: { href, label, icon }[]. Brand mark + title are read from the page head
// (the app icon + the app name) so they stay in sync with the document / home-screen title.
// The mark is the icon's bare glyph (meta glide-nav-glyph / -dark, one per face,
// tinted for that face: accent edge by day, dark accent ink by night) — no tile. A custom-upload icon has no
// glyph, so it falls back to the favicon tile.
// Returns null when items.length <= 1 — single-page apps don't render a nav
// (they mount <ProfileMenu /> at the app root instead, floating bottom left).
// Desktop top bar is sticky (takes its own space in flow). Sidebar is fixed — the page
// clears it with md:ml-56. Mobile pill floats below md; the app shell pads #root for it
// automatically (keyed on data-slot="nav-mobile") — pages add no pb-* for the nav.
// Labels never wrap. Desktop item rows scroll horizontally (scrollbar hidden) on
// overflow. The mobile pill never scrolls at <= 5 items — they split the pill
// evenly, expanding to fill the screen up to 5rem each and truncating their
// labels below that, so all of them stay visible. Above 5 it scrolls, sized so
// the 5th item is exactly half-visible: the peek is what advertises the scroll,
// and whichever edge still has content behind it fades rather than hard-cutting.
// The ProfileMenu rides along: right end of the top bar, foot of the sidebar,
// last tab of the phone pill, labelled like the others (that tab only exists
// while there is someone to show: the signed-in person, or a visitor an
// optional-sign-in app offers Sign in; otherwise the pill is unchanged). At
// <= 5 items it is one more even share of the pill; when the row scrolls it
// stays pinned outside the scroller.
// <Nav items={[{ href: "/", label: "Home", icon: <Home /> }]} />
// <Nav layout="sidebar" items={...} />

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@glide/cn";
import { ProfileMenu, useAccount } from "./ProfileMenu";
import { haptic } from "./Haptic";

export interface NavItem {
	href: string;
	label: string;
	icon: React.ReactNode;
}

type BrandMark = { kind: "glyph"; light: string; dark: string } | { kind: "tile"; src: string };

function readBrandMark(): BrandMark | null {
	const meta = (name: string) =>
		document.querySelector(`meta[name="${name}"]`)?.getAttribute("content") || null;
	const light = meta("glide-nav-glyph");
	const dark = meta("glide-nav-glyph-dark");
	if (light && dark) return { kind: "glyph", light, dark };
	const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')?.href;
	return favicon ? { kind: "tile", src: favicon } : null;
}

export interface NavProps {
	items: NavItem[];
	layout?: "top" | "sidebar";
	className?: string;
}

export function Nav({ items, layout = "top", className }: NavProps) {
	const { pathname } = useLocation();
	const account = useAccount();
	const [mark, setMark] = useState<BrandMark | null>(null);

	useEffect(() => {
		setMark(readBrandMark());
	}, []);

	// Which ends of the mobile row still have content scrolled past them.
	// Starts "both clear" so a non-scrolling nav never flashes a fade.
	const rowRef = useRef<HTMLDivElement>(null);

	// The top bar can wear a different surface until the page scrolls
	// (--color-nav-rest). Written straight to the node as data-scrolled — a
	// scroll listener setting React state would re-render the nav on every
	// scroll frame. Re-applied after every render too, since a re-render (a
	// route change) would otherwise not see the live value.
	const barRef = useRef<HTMLElement>(null);
	// Captured on the document, so an app that scrolls an inner container
	// (rather than the window) moves the bar off its rest state too.
	const syncScrolled = useCallback((event?: Event) => {
		const target = event?.target;
		const inner = target instanceof Element ? target.scrollTop > 0 : false;
		if (barRef.current) barRef.current.dataset.scrolled = String(window.scrollY > 0 || inner);
	}, []);
	useEffect(() => {
		syncScrolled();
	});
	useEffect(() => {
		document.addEventListener("scroll", syncScrolled, { passive: true, capture: true });
		return () => document.removeEventListener("scroll", syncScrolled, { capture: true });
	}, [syncScrolled]);
	const [edges, setEdges] = useState({ atStart: true, atEnd: true });

	const syncEdges = useCallback(() => {
		const el = rowRef.current;
		if (!el) return;
		const atStart = el.scrollLeft <= 1;
		const atEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 1;
		setEdges((prev) =>
			prev.atStart === atStart && prev.atEnd === atEnd
				? prev
				: { atStart, atEnd },
		);
	}, []);

	useEffect(() => {
		syncEdges();
		window.addEventListener("resize", syncEdges);
		return () => window.removeEventListener("resize", syncEdges);
	}, [syncEdges, items.length]);

	if (items.length <= 1) return null;

	// Header label = the document title (set from the app's name), so it stays
	// in sync with the browser tab + home-screen title.
	const title = document.title || null;

	const isActive = (href: string) =>
		pathname === href || (href !== "/" && pathname.startsWith(href + "/"));

	const peeks = items.length > 5;
	// 4.5 items = 4 full + 4 gaps (1rem) + the half-item peek. min-w keeps a
	// long label from beating the automatic min-content floor and pushing its
	// item wider.
	const tabSize = peeks
		? "shrink-0 grow-0 basis-[calc((100%-1rem)/4.5)] min-w-0"
		: "flex-1 basis-0 min-w-[44px]";

	// Dissolve whichever edge still has content behind it, so the peeking item
	// reads as "scroll for more" rather than as layout cut off at the pill's
	// border. Both ends clear (the <= 5 case, which never scrolls) — no mask.
	const fadeMask =
		edges.atStart && edges.atEnd
			? undefined
			: `linear-gradient(to right, ${
					edges.atStart ? "black 0" : "transparent 0, black 2rem"
				}, ${
					edges.atEnd ? "black 100%" : "black calc(100% - 2rem), transparent 100%"
				})`;

	// max-w-full clamps the title to its container: the brand grid column in the
	// top bar (floored at 14rem by the grid template, so items can't crush it),
	// the w-56 rail in the sidebar. The span's truncate handles the rest.
	const brand = (
		<Link
			to="/"
			className="flex items-center gap-2 w-fit max-w-full outline-none focus-visible:ring-focus-ring/50 focus-visible:ring-[3px] rounded-md"
		>
			{/* The glyph render keeps ~20% transparent padding on each side; the
			    negative margins pull its visible edge back onto the column and the title. */}
			{mark?.kind === "glyph" && (
				<span className="shrink-0 size-9 -ml-[7px] -mr-[5px]">
					<img src={mark.light} alt="" className="size-full object-contain opacity-96 dark:hidden" />
					<img src={mark.dark} alt="" className="size-full object-contain opacity-96 hidden dark:block" />
				</span>
			)}
			{mark?.kind === "tile" && (
				<div className="flex items-center justify-center overflow-hidden shrink-0 size-8 rounded-lg">
					<img src={mark.src} alt="" className="size-full object-cover" />
				</div>
			)}
			{title && (
				<span className="text-base font-semibold text-primary truncate">
					{title}
				</span>
			)}
		</Link>
	);

	return (
		<>
			{layout === "top" ? (
				<nav
					ref={barRef}
					data-slot="nav"
					className={cn(
						"hidden md:block sticky top-0 z-50",
						// ONE edge, and it is the shadow — no `border-b` here. The bar
						// used to carry both, which in dark mode was visibly two rules:
						// the shadow rungs pack an `inset 0 0 0 1px rgb(255 255 255 /
						// 0.05)` light ring (what lets a floating panel read as raised
						// on a near-black page), an inset ring paints inside the border
						// box, and the border landed 1px under it — #2a2a2a over
						// #2e2e2e all the way across.
						//
						// `--shadow-nav` is that edge, and the shell owns it so the
						// choice can differ per register without a class here: console
						// resolves it to the seat shadow, and a themed app to its seat
						// PLUS its own hairline as a bottom-only shadow — which is how
						// the line registers (console-legacy and editorial seat nothing)
						// keep the rule that is their only edge, and studio (zero-alpha
						// line) keeps the shadow that is its only edge. Never add a
						// `border-*` or a `shadow-*` utility back on top of it.
						"bg-nav/90 backdrop-blur supports-[backdrop-filter]:bg-nav/80",
						"shadow-[var(--shadow-nav)]",
						// At rest (unscrolled) the bar wears --color-nav-rest: its own
						// surface by default, transparent in a register that wants the
						// bar see-through at the top. The edge stays either way.
						"transition-[background-color] duration-200",
						"data-[scrolled=false]:bg-nav-rest/90 data-[scrolled=false]:supports-[backdrop-filter]:bg-nav-rest/80",
						className,
					)}
				>
					<div className="grid grid-cols-[minmax(14rem,1fr)_minmax(0,auto)_1fr] items-center gap-4 min-h-[4rem] px-4 mx-auto max-w-nav">
						{brand}
						{/* p-1 -m-1: a horizontal scroller clips vertically too, so the
						    selected pill's shadow and the focus ring get room inside it
						    without moving the row. */}
						<div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden p-1 -m-1">
							{items.map((item) => {
								const active = isActive(item.href);
								return (
									<Link
										key={item.href}
										to={item.href}
										aria-current={active ? "page" : undefined}
										onClick={() => !active && haptic("selection")}
										className={cn(
											"px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap",
											"transition-colors duration-150",
											"outline-none focus-visible:ring-focus-ring/50 focus-visible:ring-[3px]",
											active
												? "bg-nav-selected text-nav-selected-text shadow-[var(--shadow-nav-selected)] font-semibold tracking-[-0.01em]"
												: "text-secondary hover:text-primary hover:bg-inset",
										)}
									>
										{item.label}
									</Link>
								);
							})}
						</div>
						<div className="flex justify-end">
							<ProfileMenu variant="avatar" />
						</div>
					</div>
				</nav>
			) : (
				<nav
					data-slot="nav"
					className={cn(
						"hidden md:flex flex-col fixed inset-y-0 left-0 z-50 w-56",
						// The rest surface: nothing scrolls under the sidebar, and
						// modern's transparent one leaves the sheet's shadow visible.
						"bg-nav-rest border-r border-nav-line",
						className,
					)}
				>
					<div className="p-4">{brand}</div>
					<div className="flex-1 overflow-y-auto px-3 pt-1 pb-4">
						<div className="flex flex-col gap-1">
							{items.map((item) => {
								const active = isActive(item.href);
								return (
									<Link
										key={item.href}
										to={item.href}
										aria-current={active ? "page" : undefined}
										onClick={() => !active && haptic("selection")}
										className={cn(
											"flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium",
											"transition-colors duration-150",
											"outline-none focus-visible:ring-focus-ring/50 focus-visible:ring-[3px]",
											"[&_svg]:size-4 [&_svg]:shrink-0",
											active
												? "bg-nav-selected text-nav-selected-text shadow-[var(--shadow-nav-selected)] font-semibold tracking-[-0.01em]"
												: "text-secondary hover:text-primary hover:bg-inset",
										)}
									>
										{item.icon}
										<span className="truncate">{item.label}</span>
									</Link>
								);
							})}
						</div>
					</div>
					<div className="p-3">
						<ProfileMenu variant="row" />
					</div>
				</nav>
			)}

			<nav
				data-slot="nav-mobile"
				style={
					{
						// The account tab counts as one more even share when it sits
						// in the row (never in the scrolling case, where it is pinned).
						"--nav-items": items.length + (account && !peeks ? 1 : 0),
					} as React.CSSProperties
				}
				className={cn(
					// Sits 0.5rem up, or — where a safe-area inset exists (standalone
					// on home-indicator iPhones) — tucked to ~8px above the home
					// indicator (13px = its 5px bar + 8px below it), the geometry
					// native floating tab bars ship.
					"md:hidden fixed bottom-[max(0.5rem,env(safe-area-inset-bottom,0px)_-_13px)] left-1/2 -translate-x-1/2 z-50",
					// The register's lift plus a wide soft spread of its own: a
					// register's shadow-lg alone can be too faint to edge a white
					// pill on a white sheet (modern's barely casts).
					"rounded-full bg-raised shadow-[var(--shadow-lg),0_4px_24px_0_rgb(0_0_0/0.12)]",
					"flex items-center gap-1 p-1 max-w-[calc(100%-16px)]",
					// The pill carries the per-item max width, not the items: it is
					// shrink-to-fit, and a shrink-to-fit container sizes to its items'
					// content, so items given a 5rem basis would just collapse back to
					// their labels. Sizing the pill to what N items at 5rem need (plus
					// gaps and padding) lets max-w cap it on narrow screens and the
					// even split below hand each item its share.
					!peeks &&
						"w-[calc(var(--nav-items)*5rem+(var(--nav-items)-1)*0.25rem+0.5rem)]",
				)}
			>
				<div
					ref={rowRef}
					onScroll={syncEdges}
					// py-1 -my-1: room for the selected pill's shadow, which the
					// scroller would otherwise clip (vertical only, so the pill's
					// width maths and edge fades are untouched).
					className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden py-1 -my-1"
					style={
						fadeMask !== undefined
							? { maskImage: fadeMask, WebkitMaskImage: fadeMask }
							: undefined
					}
				>
					{items.map((item) => {
						const active = isActive(item.href);
						return (
							<Link
								key={item.href}
								to={item.href}
								aria-current={active ? "page" : undefined}
								onClick={() => !active && haptic("selection")}
								className={cn(
									"flex flex-col items-center justify-center gap-0.5",
									"rounded-full px-2 py-1.5",
									tabSize,
									"text-[10px] font-medium",
									"transition-colors duration-150",
									"outline-none focus-visible:ring-focus-ring/50 focus-visible:ring-[3px]",
									"[&_svg]:size-6 [&_svg]:shrink-0",
									// Not bg-nav-selected: in modern that is a raised pill, the
									// same surface as this bar, so it would vanish. A wash of
									// the button colour reads on any bar — grey where buttons
									// are ink, the accent where they wear it.
									active
										? "bg-btn/10 text-nav-tab-text font-semibold tracking-[-0.01em]"
										: "text-secondary hover:text-primary",
								)}
							>
								{item.icon}
								{/* Needs a clamp to truncate at all, but max-w-full not
								    w-full: a percentage width contributes nothing to
								    intrinsic sizing, which the peek branch's pill needs. */}
								<span className="max-w-full text-center truncate">
									{item.label}
								</span>
							</Link>
						);
					})}
					{account && !peeks && <ProfileMenu variant="tab" className={tabSize} />}
				</div>
				{account && peeks && <ProfileMenu variant="tab" className="w-16 shrink-0" />}
			</nav>
		</>
	);
}
Nav.displayName = "Nav";
