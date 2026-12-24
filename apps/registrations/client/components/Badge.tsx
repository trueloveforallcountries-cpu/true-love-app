// glide-ui: 47
//
// Badge — the pill as a component: a tinted lozenge sized by its own text.
// What this component fixes is the ANATOMY, not the palette. `tone` takes the
// five SENTIMENT tones (which mean something, and are exactly the canvas
// Badge's `color` enum, so a drawn badge maps 1:1 — pinned in
// __tests__/canvas-parity.test.tsx), the eight IDENTITY tones (the
// categorical palette, which mean nothing, for telling tags and categories
// apart), or the six SERIES tones (a category also drawn on a chart or map,
// in the same hue as its marks). Anything else is a `className` away: it merges over the tint, so a
// bespoke colour still gets the one pill anatomy rather than a hand-rolled
// span beside it.
//
// This exists because the anatomy is four decisions the recipe kept losing when
// it was a string to retype. Three of them are sizing, and each defends a
// DIFFERENT container — `inline-flex` alone defends none:
//   - whitespace-nowrap — a two-word status ("In Progress") in a narrow table
//     column otherwise wraps INSIDE the lozenge, a two-line bubble taller than
//     its row.
//   - w-fit — as a flex or grid ITEM the pill is stretched to the container's
//     cross size, so a status above a stacked figure comes out as a full-width
//     band of tint with one word at its left. A card body is nearly always a
//     flex column, which is what made this the common one.
//   - h-fit — the same default on the other axis: across a flex ROW it
//     inflates to the tallest sibling, so a chip beside a two-line name/role
//     column grows as tall as both lines. A height that is not `auto` opts
//     out of stretch, so the pill SIZES itself and never ALIGNS itself: the
//     parent's items-center / items-baseline still places it. (It was
//     self-start, which pinned every badge to the top of a centered or
//     baseline row.)
// The fourth is that a pill is NEVER bordered: the tint is the whole signal,
// and the neutral tone has no solid-colour border to match, so one bordered
// pill beside a borderless grey one reads as two different components.
//
// <Badge tone="success">Active</Badge>
// <Badge tone="warning">Pending review</Badge>

import React from "react";
import { cn } from "@glide/cn";

/**
 * Sentiment tones — these MEAN something, and the five are exactly the design
 * canvas's badge colours, so a drawn badge maps onto one of them 1:1.
 */
export type BadgeSentimentTone = "neutral" | "info" | "success" | "warning" | "error";

/**
 * Identity tones — the design system's categorical palette, eight hues that
 * carry NO meaning at all. For telling categories apart (a plan name, a
 * department, a tag) where nothing is good or bad. Never reach for sentiment
 * to do this job: a category tinted `success` reads as a status, which is the
 * rule the identity palette exists to keep (`Media` hashes into the same eight
 * for avatars, so a person's chip and their initials agree).
 */
export type BadgeIdentityTone =
	| "identity-1"
	| "identity-2"
	| "identity-3"
	| "identity-4"
	| "identity-5"
	| "identity-6"
	| "identity-7"
	| "identity-8";

/**
 * Series tones — the app's data palette (`--color-series-N`, the accent first),
 * for a category that is ALSO drawn as a chart series or map pin, so the badge
 * and the mark share one hue. `series-N` is the same N the marks use.
 */
export type BadgeSeriesTone = "series-1" | "series-2" | "series-3" | "series-4" | "series-5" | "series-6";

export type BadgeTone = BadgeSentimentTone | BadgeIdentityTone | BadgeSeriesTone;

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
	/**
	 * The tint. A sentiment tone names the STATE's meaning, an identity tone
	 * is categorical and means nothing. Defaults to neutral (no signal).
	 *
	 * Neither list is a cage: `className` merges over the tint for any other
	 * token pair the design system offers (`bg-accent-soft text-accent-ink`
	 * for an accent-tinted pill), which is what keeps this component the one
	 * pill anatomy even where the colour is bespoke. Only the ANATOMY is fixed
	 * — the sizing classes and the no-border rule.
	 *
	 * NOT `bg-accent/10 text-accent`, which is what this example used to name:
	 * a hand-written alpha is invisible for a pale accent on the light face and
	 * for a deep one on dark, and bare `text-accent` is the raw brand colour
	 * rather than the readable ink. Both are now refused by the colour
	 * contract.
	 */
	tone?: BadgeTone;
}

/**
 * Tint per tone, as literal class strings — never interpolated
 * (`bg-identity-${n}-weak` is invisible to Tailwind's scanner and would ship
 * an untinted badge).
 *
 * Neutral is the inset fill rather than a `-weak` sentiment tint, because "no
 * signal" is the absence of colour, not a sixth colour.
 *
 * The text is the tone's `-ink` twin, never its strong sibling. A tint this
 * pale is a background, and the strong colour read on it does not clear AA —
 * `bg-warning-weak text-warning` measured 1.68:1, `bg-identity-6-weak
 * text-identity-6` 3.59:1. The ink is the same hue solved to 4.5:1 against
 * this exact tint on every register (see the shell's token block); the strong
 * token stays what it always was, a FILL.
 *
 * Exported for the canvas-parity test, which reads the SENTIMENT keys as the
 * pair the drawn badge maps onto.
 */
export const BADGE_TONE: Record<BadgeTone, string> = {
	neutral: "bg-inset text-secondary",
	info: "bg-info-weak text-info-ink",
	success: "bg-success-weak text-success-ink",
	warning: "bg-warning-weak text-warning-ink",
	error: "bg-error-weak text-error-ink",
	"identity-1": "bg-identity-1-weak text-identity-1-ink",
	"identity-2": "bg-identity-2-weak text-identity-2-ink",
	"identity-3": "bg-identity-3-weak text-identity-3-ink",
	"identity-4": "bg-identity-4-weak text-identity-4-ink",
	"identity-5": "bg-identity-5-weak text-identity-5-ink",
	"identity-6": "bg-identity-6-weak text-identity-6-ink",
	"identity-7": "bg-identity-7-weak text-identity-7-ink",
	"identity-8": "bg-identity-8-weak text-identity-8-ink",
	"series-1": "bg-series-1-weak text-series-1-ink",
	"series-2": "bg-series-2-weak text-series-2-ink",
	"series-3": "bg-series-3-weak text-series-3-ink",
	"series-4": "bg-series-4-weak text-series-4-ink",
	"series-5": "bg-series-5-weak text-series-5-ink",
	"series-6": "bg-series-6-weak text-series-6-ink",
};

/** The five that carry meaning — the canvas's badge vocabulary. */
export const BADGE_SENTIMENT_TONES = [
	"neutral",
	"info",
	"success",
	"warning",
	"error",
] as const satisfies readonly BadgeSentimentTone[];

export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
	return (
		<span
			data-slot="badge"
			className={cn(
				// The sizing set first, so a caller reading the class list sees
				// what holds the shape before what colours it.
				"inline-flex w-fit h-fit items-center whitespace-nowrap",
				"rounded-[var(--radius-tag,9999px)] px-2 py-0.5 text-xs font-medium",
				BADGE_TONE[tone],
				className,
			)}
			{...props}
		/>
	);
}
