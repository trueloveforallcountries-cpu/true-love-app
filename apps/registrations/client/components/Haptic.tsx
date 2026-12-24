// glide-ui: 47
//
// Haptic — the one place a Glide app asks the phone for a tap. A function, not a component.
// exports: haptic(kind), HapticKind
// kinds: light | medium | heavy | selection | success | warning | error
// Button, Checkbox, Switch, Tabs, Nav, DropdownMenu and Toast call it already; call it yourself for a custom action.
// haptic("success")
// Paths: the Glide iOS app's bridge; navigator.vibrate (Android Chrome); a hidden `<input switch>` toggle (iOS Safari 17.4+, installed web apps).
// Never throws, never needs a guard: it does nothing on a desktop browser, during SSR, in a hidden tab, or on a phone with no vibration motor.

export type HapticKind =
  | "light"
  | "medium"
  | "heavy"
  | "selection"
  | "success"
  | "warning"
  | "error";

type NativeShell = {
  capabilities?: unknown;
  haptic?: (args: { type: HapticKind }) => unknown;
};

// navigator.vibrate patterns (ms) for browsers that have it (Android Chrome).
// iOS Safari and WKWebView do not implement it: on an iPhone the shell bridge
// below is the first path, and Safari's switch tick (iosTicks) the second.
const VIBRATE: Record<HapticKind, number | number[]> = {
  light: 10,
  selection: 8,
  medium: 20,
  heavy: 35,
  success: [12, 50, 20],
  warning: [20, 60, 20],
  error: [24, 60, 24, 60, 24],
};

// Two haptics inside this window are one gesture (a Switch inside a Button, a
// Nav tap that also changes a Tab), so only the first plays.
const MIN_GAP_MS = 50;
let lastAt = -Infinity;

// How many switch ticks, and how far apart (ms), stand in for each kind on iOS
// Safari, which has one tick and no way to change its strength.
const IOS_TICKS: Record<HapticKind, number> = {
  light: 1,
  selection: 1,
  medium: 1,
  heavy: 1,
  success: 2,
  warning: 2,
  error: 3,
};
const IOS_TICK_GAP_MS = 120;

let iosSwitch: HTMLLabelElement | null = null;

/**
 * iOS Safari 17.4+ plays the system's light tick when an `<input type=checkbox
 * switch>` flips, and a click on its label flips it. That only counts when it
 * runs inside a user gesture, so call haptic() from the event handler. Older
 * iOS flips the box and nothing plays.
 */
function iosTick(): void {
  if (!iosSwitch || !iosSwitch.isConnected) {
    const label = document.createElement("label");
    label.setAttribute("aria-hidden", "true");
    label.style.display = "none";
    const box = document.createElement("input");
    box.type = "checkbox";
    box.setAttribute("switch", "");
    box.tabIndex = -1;
    label.append(box);
    document.body.append(label);
    iosSwitch = label;
  }
  iosSwitch.click();
}

/** WebKit on a touch screen: an iPhone, or an iPad (which reports itself as a Mac). Desktop Safari has no
 *  touch points, so it gets no switch ticks. */
function isIosWebKit(): boolean {
  const touch = typeof navigator !== "undefined" && (navigator.maxTouchPoints ?? 0) > 0;
  return touch && typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("-webkit-touch-callout", "none");
}

function iosTicks(kind: HapticKind): void {
  const n = IOS_TICKS[kind];
  iosTick();
  for (let i = 1; i < n; i++) setTimeout(() => { try { iosTick(); } catch {} }, i * IOS_TICK_GAP_MS);
}

/** The native shell's bridge when this page runs inside the Glide iOS app. */
function shell(): NativeShell | null {
  const s = (window as unknown as { glideNative?: NativeShell }).glideNative;
  if (!s || typeof s.haptic !== "function") return null;
  // An older shell build lists the methods it has; trust the list when there is one.
  if (Array.isArray(s.capabilities) && !s.capabilities.includes("haptic")) return null;
  return s;
}

export function haptic(kind: HapticKind = "light"): void {
  try {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    if (document.visibilityState === "hidden") return;

    const now = Date.now();
    if (now - lastAt < MIN_GAP_MS) return;

    const native = shell();
    if (native) {
      lastAt = now;
      // The bridge answers with a promise; a rejection must not surface as an
      // unhandled one. A haptic is advisory, so a failure is just silence.
      Promise.resolve(native.haptic!({ type: kind })).catch(() => {});
      return;
    }

    const canVibrate = typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
    if (!canVibrate && !isIosWebKit()) return;
    // Vibration is device motion; leave it off for people who asked for less.
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    lastAt = now;
    if (canVibrate) navigator.vibrate(VIBRATE[kind]);
    else iosTicks(kind);
  } catch {
    // never let a tap feel break the tap
  }
}
