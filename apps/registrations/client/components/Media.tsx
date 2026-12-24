// glide-ui: 47
//
// Media — one box that is ALWAYS the size it claims, holding an image, an
// icon, or a muted fallback. The reserved-box guarantee, extracted so it is
// not something only Grid has: Grid's tiles use it at a ratio, List's rows use
// it at a fixed size, and a detail page's avatar or logo uses it directly.
//
// The box is drawn FIRST and the image fills it with object-cover. That is the
// entire point: a bare <img> is laid out at its natural size, so a row or tile
// jumps as it loads, and a URL that 404s either collapses the layout or paints
// the browser's broken-image glyph. Here a missing image, a failed image, and
// an image that simply has not arrived all render the same reserved box.
//
// So FOUR things fall out of one component, and only the first is about
// photos: `image` is a thumbnail, `icon` with no image is the icon-in-a-
// container chip (a muted tile with a glyph centred in it), `initials` is the
// person avatar, and none of them is a plain placeholder. Never hand-roll any
// of the four — an <img> with w-10 h-10 is the shape this replaces, and a
// `rounded-full` div holding two letters is the shape `initials` replaces.
//
// `initials` exists because that hand-rolled avatar kept getting built out of
// the SEMANTIC palette — the only colors in the theme — so people ended up
// tinted `success-weak` or `error-weak` and read as carrying a status. The
// identity palette this hashes into carries no meaning at all, and hashing
// the whole name (not its first letter) is what stops a ten-person roster
// from collapsing onto three colors. It is also the right avatar for rows
// that came FROM the user: it identifies a real person without depicting one.
//
// `alt` defaults to "" because media beside a title is decorative: the title
// already names the thing, and repeating it announces the row twice. Pass a
// real string only when the image carries something the text does not.
//
// `prompt` is the other way to fill the box, where image generation is
// available: the component builds the URL, which is why one image takes a
// short phrase rather than 150 characters of encoded URL typed out per use.
// Generated images cost the user no credits.
// `style` names one of the canonical looks — or carries a custom look phrase
// when the user asks for one no preset covers — and the component appends the
// fragment to the prompt itself; pass the same `style` everywhere in an app
// and every image shares one exact wording. A no-text clause is appended too,
// so a subject that naturally carries type (a book cover, a sleeve, a poster)
// comes back as the artifact WITHOUT the garbled letterforms the fast tier
// would otherwise paint on it — prompt for the thing, never for a substitute.
// See the `images` skill for when to reach for a prompt, how to write one, and
// which style fits a domain.
// <Media initials={m.name} shape="circle" />       // person, no photo
// <Media image={m.photo} initials={m.name} shape="circle" />  // photo if any
// <Media icon={<Wrench />} />                      // icon chip, no photo
// <Media image={p.photo} ratio="4:3" />            // tile media
// <Media prompt="matte black headphones on white" style="photo" ratio="4:3" />

import React, { useState } from "react";
import { ImageIcon } from "lucide-react";
import { cn } from "@glide/cn";

export type MediaRatio = "1:1" | "4:3" | "3:4" | "16:9";
// Slash form tolerated and normalized to the colon form. The colon form is
// canonical (docs, generated URLs); the alias exists because "4/3" is the one
// literal a writer reaches for after typing `aspect-[4/3]` all day, and a
// type error here has been observed to cost the whole component (the call
// gets deleted for a raw <img> instead of the one-character fix).
export type MediaRatioInput = MediaRatio | "1/1" | "4/3" | "3/4" | "16/9";
export type MediaSize = "sm" | "md" | "lg";
export type MediaStyle =
	| "clay"
	| "isometric"
	| "abstract"
	| "watercolor"
	| "photo"
	| "ambient";

// The canonical wording for each style, appended to every prompt — held here,
// not in prose, so images sharing a style share an EXACT fragment. Retyped by
// hand, a fragment drifts a word, and a drifted fragment is a different URL:
// a second, slow generation in a subtly different look. The stylized looks
// exist because they hide the artifacts fast-tier models produce on hands,
// faces, and fine detail; `photo` is the one that doesn't, for the domains
// where users expect photographs.
const STYLE_FRAGMENT: Record<MediaStyle, string> = {
	clay: "soft clay 3D render, pastel palette, studio lighting",
	isometric: "isometric illustration, clean lines, soft shadows",
	abstract: "abstract gradient composition, smooth color blends, no subjects",
	watercolor: "soft watercolor illustration, warm tones",
	photo: "professional photography, natural lighting",
	// The forced style for rows sourced from the user's own data (see the
	// `images` skill): a muted on-topic placeholder that reads as an
	// intentional empty state, never a depiction of the real entity. Prompts
	// on this style carry the entity's CATEGORY, never a row value.
	ambient: "minimal abstract composition, soft muted low-contrast tones, gentle geometric shapes, no text",
};

const RATIO_CLASS: Record<MediaRatio, string> = {
	"1:1": "aspect-square",
	"4:3": "aspect-[4/3]",
	"3:4": "aspect-[3/4]",
	"16:9": "aspect-video",
};

// Fixed sizes, with the glyph inside scaled to match. Full strings, not
// composed — Tailwind scans for complete class names.
const SIZE_CLASS: Record<MediaSize, string> = {
	sm: "size-8",
	md: "size-10",
	lg: "size-12",
};
const ICON_CLASS: Record<MediaSize, string> = {
	sm: "[&>svg]:size-4",
	md: "[&>svg]:size-5",
	lg: "[&>svg]:size-6",
};
const INITIALS_CLASS: Record<MediaSize, string> = {
	sm: "text-[0.625rem]",
	md: "text-xs",
	lg: "text-sm",
};

/** The identity palette: categorical, carrying NO meaning. Full class strings
 *  because Tailwind scans for complete names — a composed `bg-identity-${n}`
 *  is never generated.
 *
 *  These are deliberately NOT the semantic four. A person tinted with
 *  `error-weak` reads as a person with a problem, and next to a real status
 *  pill an identity chip in `success-weak` looks like a second status — which
 *  is exactly what hand-rolled initials avatars have shipped, because the
 *  semantic tokens were the only palette in the theme. Eight hues is enough
 *  that a team-sized list rarely repeats, and few enough that a repeat reads
 *  as coincidence rather than a grouping the viewer should decode. */
const IDENTITY_CLASS = [
	"bg-identity-1-weak text-identity-1-ink",
	"bg-identity-2-weak text-identity-2-ink",
	"bg-identity-3-weak text-identity-3-ink",
	"bg-identity-4-weak text-identity-4-ink",
	"bg-identity-5-weak text-identity-5-ink",
	"bg-identity-6-weak text-identity-6-ink",
	"bg-identity-7-weak text-identity-7-ink",
	"bg-identity-8-weak text-identity-8-ink",
];

/** Up to two letters: first letter of the first and last word. "Aisling
 *  O'Donnell" → "AO", "Cher" → "C". Already-short input passes through, so
 *  passing "AO" yourself works too. */
function toInitials(name: string): string {
	const words = name.trim().split(/\s+/).filter(Boolean);
	if (words.length === 0) return "";
	const first = words[0] ?? "";
	// A lone one- or two-character word is already an initials string, not a
	// name to reduce — so `initials="AO"` renders "AO", not "A". (Pass the
	// full name where you have it: the color hashes the string it is given,
	// so the name is what keeps one person one color across screens.)
	if (words.length === 1 && first.length <= 2) return first.toUpperCase();
	const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "";
	return ((first[0] ?? "") + last).toUpperCase();
}

/** djb2 over the WHOLE name, not its first character. The obvious
 *  `name.charCodeAt(0) % n` clusters hard on real rosters — consecutive
 *  initials collide (D, I and N all land together mod 5) and whole colors go
 *  unused because no name starts with the letters that reach them. Hashing
 *  every character spreads a small list evenly and keeps one entity on one
 *  color everywhere it appears. */
function identityIndex(key: string): number {
	let h = 5381;
	for (let i = 0; i < key.length; i++) h = ((h << 5) + h + key.charCodeAt(i)) | 0;
	return Math.abs(h) % IDENTITY_CLASS.length;
}

/** The generation endpoint. An image is a URL — there is no upload step and no
 *  key, so all one takes is the few characters that ask for it.
 *  Building it here rather than in the page is what makes that a short
 *  prompt instead of a 150-character encoded URL typed out per image, and it
 *  is why several rules stop being the caller's to remember:
 *
 *   - the fast tier is pinned; there is no way to ask for a slower one
 *   - aspect_ratio always matches the box this component already reserved
 *   - the style fragment is appended from a fixed table, so one `style` value
 *     is one exact wording — never a hand-retyped near-duplicate
 *   - the URL is derived, so it is byte-identical everywhere the same props
 *     appear — and the URL is the cache key, so that IS the caching rule.
 *     Nothing here reads a clock or a random, which would generate a new
 *     image on every render.
 */
const IMAGE_HOST = "https://glide-os.imagegpt.host/image";

function generatedImageUrl(
	prompt: string,
	opts: { style: string; seed?: number; ratio?: MediaRatio },
): string {
	// A preset name resolves through the table; any other string IS the
	// fragment — the custom-style path for a look no preset covers. The
	// caller keeps a custom phrase byte-identical across uses; a preset's
	// wording the table keeps for them.
	const preset = (STYLE_FRAGMENT as Record<string, string | undefined>)[
		opts.style
	];
	const fragment = (preset ?? opts.style).trim();
	// Appended to EVERY generated prompt, for the same reason the tier is
	// pinned: it cannot be got wrong if the caller never writes it.
	//
	// The fast tier cannot render legible type, so any subject that is
	// naturally a text-bearing artifact — a book cover, an album sleeve, a
	// poster, packaging, signage — comes back covered in letterform-shaped
	// noise, which reads as a broken image inside the user's app rather than
	// as a stylistic choice. Measured on one prompt at one seed: without this
	// clause a book cover rendered "HO JVEAD / ELERN NERA"; with it, the same
	// prompt returned a clean cover that still read as a book (board, spine,
	// proportions) with no lettering at all.
	//
	// Safe to apply unconditionally HERE specifically: legible text needs the
	// `text/*` route, and the route below is pinned to `quality/fast` or
	// `realistic/fast`, so no `Media` image can ever produce good type. A
	// hand-written URL (an og:image, an export) keeps the escape hatch and can
	// still choose `text/*` deliberately.
	const NO_TEXT = "no text, no lettering, no typography";
	// `ambient` already ends in "no text" — appending again would pay for a
	// second, near-duplicate generation of the same look.
	const styled = fragment ? `${prompt}, ${fragment}` : prompt;
	const full = /\bno text\b/i.test(styled) ? styled : `${styled}, ${NO_TEXT}`;
	// encodeURIComponent, not URLSearchParams: the latter encodes a space as
	// `+`, and this endpoint's documented shape is percent-encoded.
	const parts = [
		`prompt=${encodeURIComponent(full)}`,
		// Always `fast`. A grid of thumbnails on a slow tier loads slowly for
		// nothing: at these sizes the extra quality is not visible.
		`route=${opts.style === "photo" ? "realistic/fast" : "quality/fast"}`,
		// The generated shape follows the reserved box, so the image never
		// arrives needing a crop the layout did not plan for. A fixed-size box
		// is square (or a circle inscribed in one), whatever its size.
		`aspect_ratio=${opts.ratio ?? "1:1"}`,
	];
	if (seedIsUsable(opts.seed)) parts.push(`seed=${opts.seed}`);
	return `${IMAGE_HOST}?${parts.join("&")}`;
}

/** Guards the one way a caller could make this non-deterministic — a seed
 *  derived from a clock or a random, which would break the cache on every
 *  render and pay for a fresh generation each time. */
function seedIsUsable(seed: number | undefined): seed is number {
	return seed !== undefined && Number.isSafeInteger(seed);
}

export interface MediaProps {
	/** Image URL. Absent or broken, the box still renders — holding `icon`. */
	image?: string;
	/** Subject to generate an image of, when there is no URL for one. Under
	 *  ~50 words, concrete about subject and setting — and subject ONLY:
	 *  never describe a look ("watercolor", "flat illustration") here,
	 *  because `style` appends the canonical look and a second one written
	 *  into the prompt doubles against it. `image` wins if both are given: a
	 *  real asset always beats a generated one. */
	prompt?: string;
	/** One of the canonical looks — or, when the user asks for a look no
	 *  preset covers, a custom phrase written like the presets: comma-
	 *  separated look descriptors, no subject. The component appends the
	 *  fragment to the prompt so images sharing a style share an exact
	 *  wording; a custom phrase must be defined once and passed identically
	 *  everywhere, since its wording is part of the cache key. Pick ONE per
	 *  app — the `images` skill's style menu maps domains to styles. Default
	 *  `photo`, the only style on the realistic route (a custom phrase
	 *  renders as illustration). */
	style?: MediaStyle | (string & {});
	/** Same prompt, different seed, different image — how a handful of prompt
	 *  shapes cover a long table without one generation per row. */
	seed?: number;
	/** Defaults to "" — media beside a title is decorative. Pass a real
	 *  string only when the image says something the text does not. */
	alt?: string;
	/** Fills the box with no image. Defaults to a muted image glyph; pass a
	 *  domain icon to make this an icon chip. */
	icon?: React.ReactNode;
	/** A person's name — renders their initials on a color hashed from the
	 *  whole name, and outranks `icon` when there is no image. This is the
	 *  avatar for a real person: it identifies without depicting, so it is
	 *  what a directory built from the user's own rows should use rather than
	 *  a generated face. Pass the full name (`initials={member.name}`); the
	 *  component reduces it to at most two letters and keeps the same person
	 *  the same color on every screen. `image` still wins when a real photo
	 *  exists. */
	initials?: string;
	/** Fixed box. Ignored when `ratio` is set. */
	size?: MediaSize;
	/** Fill the container's width at this aspect instead of a fixed size.
	 *  "4:3" is canonical; "4/3" is accepted and reads the same. */
	ratio?: MediaRatioInput;
	shape?: "square" | "circle";
	className?: string;
}

export function Media({
	image,
	prompt,
	style = "photo",
	seed,
	alt,
	icon,
	initials,
	size = "md",
	ratio,
	shape = "square",
	className,
}: MediaProps) {
	// A URL that 404s is the common case once generated or uploaded images age
	// out; falling back to the icon keeps the box whole.
	//
	// The failed URL is held, not a boolean, so the failure is scoped to the
	// src that actually failed. A boolean survives a src change, and React
	// reuses this instance whenever the caller keys by index (`key={i}` is the
	// model's default) — so one dead thumbnail in a list would poison that
	// SLOT: every later row landing there renders the muted icon even with a
	// good URL, and a transient 5xx from the generation host would never
	// recover for the rest of the session.
	const [failedSrc, setFailedSrc] = useState<string | undefined>(undefined);
	// Normalize the tolerated slash form once; everything downstream (the
	// aspect class, the generated URL's aspect_ratio) reads the canonical form,
	// so "4/3" and "4:3" are the same box AND the same cache key.
	const ratioNorm = ratio ? (ratio.replace("/", ":") as MediaRatio) : undefined;
	// A real asset always beats a generated one — that is the source hierarchy,
	// not a preference.
	const src =
		image ?? (prompt ? generatedImageUrl(prompt, { style, seed, ratio: ratioNorm }) : undefined);
	const showImage = Boolean(src) && failedSrc !== src;
	// Initials only stand in for a MISSING image — a real photo still wins, so
	// a directory can carry both and each row shows whichever it has.
	const initialsText = initials ? toInitials(initials) : "";
	const showInitials = !showImage && initialsText.length > 0;

	return (
		<div
			data-slot="media"
			className={cn(
				"shrink-0 overflow-hidden",
				// The identity tint replaces the neutral box rather than
				// layering on it: one flat chip, no tint-over-inset muddle.
				showInitials
					? IDENTITY_CLASS[identityIndex(initials ?? "")]
					: "bg-inset",
				// At a ratio the box is a panel's worth of image and takes its
				// corners from whatever contains it, so it stays square-cornered
				// here; at a fixed size it is a thumbnail and rounds itself.
				ratioNorm
					? cn("w-full", RATIO_CLASS[ratioNorm])
					: cn(SIZE_CLASS[size], shape === "circle" ? "rounded-full" : "rounded-md"),
				className,
			)}
		>
			{showImage ? (
				<img
					src={src}
					alt={alt ?? ""}
					loading="lazy"
					onError={() => setFailedSrc(src)}
					className="size-full object-cover"
				/>
			) : showInitials ? (
				// Not aria-hidden and not a muted glyph: the letters ARE the
				// identification when there is no photo, and they inherit the
				// hue set on the box so the pair can never drift apart.
				<div
					className={cn(
						"flex size-full items-center justify-center font-semibold",
						ratioNorm ? "text-base" : INITIALS_CLASS[size],
					)}
				>
					{initialsText}
				</div>
			) : (
				<div
					aria-hidden="true"
					className={cn(
						"flex size-full items-center justify-center text-tertiary",
						ratioNorm ? "[&>svg]:size-8" : ICON_CLASS[size],
					)}
				>
					{icon ?? <ImageIcon />}
				</div>
			)}
		</div>
	);
}
