// glide-ui: 47
//
// Toast — imperative toast notifications (sonner-backed). Mount <Toaster /> once at app root; emit from anywhere via toast(...).
// exports: Toaster (component), toast (function with .success/.error/.warning/.info/.promise/.message)
// Toaster props: position? (default "bottom-center"), visibleToasts? (default 3), ToasterProps from sonner
// toast("Saved")   toast.success("Done")   toast.error("Failed")   toast.promise(p, { loading, success, error })
// toast.success / .warning / .error also tap the phone (see Haptic)

import React, { useEffect, useState } from "react";
import { Toaster as Sonner, toast as sonnerToast, type ToasterProps } from "sonner";
import { cn } from "@glide/cn";
import { haptic, type HapticKind } from "./Haptic";

type ToastFn = typeof sonnerToast.success;

/** A toast method that taps the phone as it shows. */
const felt =
  (show: ToastFn, kind: HapticKind): ToastFn =>
  (...args) => {
    haptic(kind);
    return show(...args);
  };

/** sonner's `toast`, with a haptic on `success`, `warning` and `error`
 *  (plain, info, loading and promise toasts stay silent). Same call shapes,
 *  same return values. */
export const toast: typeof sonnerToast = Object.assign(
  (...args: Parameters<typeof sonnerToast>) => sonnerToast(...args),
  sonnerToast,
  {
    success: felt(sonnerToast.success, "success"),
    warning: felt(sonnerToast.warning, "warning"),
    error: felt(sonnerToast.error, "error"),
  },
);

/** The resolved color scheme, read from either mechanism that sets one on
 *  `<html>`: the deployed shell's `data-scheme` attribute, and the `.dark`
 *  class Storybook's `withThemeByClassName` toolbar applies. Absent from both
 *  only before the shell's own probe runs on a system-mode app, where light is
 *  the right first guess. */
function readScheme(): "light" | "dark" {
  if (typeof document === "undefined") return "light";
  const root = document.documentElement;
  return root.getAttribute("data-scheme") === "dark" ||
    root.classList.contains("dark")
    ? "dark"
    : "light";
}

/**
 * Toast notification host. Mount once at the root of your app. Toasts are
 * emitted imperatively from anywhere via `toast(...)` / `toast.success(...)` /
 * `toast.error(...)` / etc. Theme follows the app's resolved scheme.
 *
 * Reads `data-scheme` on `<html>` — the attribute the deployed shell switches
 * every token on. This used to read ONLY a `.dark` class, which nothing in a
 * deployed app has ever set, so sonner rendered its light chrome over a dark
 * app in every mode. The class is still honoured because Storybook themes by
 * exactly that mechanism (`.storybook/preview.tsx`, `withThemeByClassName`) —
 * narrowing to the attribute alone would just move the same light-chrome-on-
 * dark defect from the deployed app into the component catalog. The observer
 * watches both, and still matters for `system` apps, where the shell
 * re-resolves the attribute when the viewer's OS flips.
 */
export function Toaster({ className, ...props }: ToasterProps) {
  const [theme, setTheme] = useState<"light" | "dark">(readScheme);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const observer = new MutationObserver(() => setTheme(readScheme()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-scheme", "class"],
    });
    return () => observer.disconnect();
  }, []);

  return (
    <Sonner
      data-slot="toaster"
      theme={theme}
      position="bottom-center"
      visibleToasts={3}
      className={cn("toaster group", className)}
      style={
        {
          // Sonner styles toasts via CSS custom properties — overriding
          // them here is the documented way to re-theme. Default/variant
          // bg + text are inverted so toasts stand out on any surface.
          "--border-radius": "var(--radius-xl)",
          "--normal-bg": "var(--color-primary)",
          "--normal-text": "var(--color-background)",
          "--normal-border": "transparent",
          "--success-bg": "var(--color-success)",
          "--success-text": "var(--color-background)",
          "--success-border": "transparent",
          "--error-bg": "var(--color-error)",
          "--error-text": "var(--color-background)",
          "--error-border": "transparent",
          "--warning-bg": "var(--color-warning)",
          "--warning-text": "var(--color-background)",
          "--warning-border": "transparent",
          "--info-bg": "var(--color-info)",
          "--info-text": "var(--color-background)",
          "--info-border": "transparent",
        } as React.CSSProperties
      }
      // Sonner's own selectors (`[data-sonner-toast][data-styled=true]
      // [data-description]` etc.) outrank a plain utility, and no toast
      // carries a `.toast` class for a `group-[.toast]:` variant to match —
      // the description used to keep sonner's #3f3f3f, unreadable on the
      // inverted bg. Hence `!`.
      toastOptions={{
        classNames: {
          description: "!text-background/70",
          actionButton: "!bg-background !text-primary",
          cancelButton: "!bg-background/20 !text-background",
        },
      }}
      {...props}
    />
  );
}
Toaster.displayName = "Toaster";
