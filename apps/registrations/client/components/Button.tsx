// glide-ui: 47
//
// Button — primary action with variants, sizes, loading state, asChild.
// variants: primary | primary-neutral | primary-destructive | secondary | secondary-destructive | tertiary | ghost | ghost-destructive
// sizes: xs (h-6) | sm (h-8) | md (h-9, default) | lg (h-10) | xl (h-11) | 2xl (h-12) | icon (size-9)
// md/sm match Input + Select default/sm heights, so default-with-default composes flush in a row
// haptic: a tap on a phone, on by default (light; medium for primary-destructive). haptic="success" picks the kind, haptic={false} turns it off
// <Button variant="primary" isLoading>Save</Button>

import React, { forwardRef } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@glide/cn";
import { haptic as tap, type HapticKind } from "./Haptic";

const buttonVariants = cva(
  "cursor-pointer inline-flex items-center justify-center whitespace-nowrap rounded-btn " +
    "text-sm font-semibold transition-all " +
    "data-[disabled]:pointer-events-none data-[disabled]:opacity-50 " +
    "outline-none focus-visible:border-focus-ring " +
    "focus-visible:ring-focus-ring/50 focus-visible:ring-[3px] " +
    "aria-invalid:ring-error/20 aria-invalid:border-error " +
    "shrink-0 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:m-0 " +
    "[&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary: "bg-btn text-btn-fg hover:bg-btn-hover",
        "primary-neutral":
          "bg-primary text-background hover:bg-primary/90",
        "primary-destructive":
          "bg-error text-white hover:bg-error/90 focus-visible:ring-error/20",
        secondary: "bg-inset text-primary hover:bg-border",
        "secondary-destructive":
          "bg-error/10 text-error-ink hover:bg-error/20",
        tertiary:
          "border border-border bg-raised hover:bg-inset",
        ghost: "hover:bg-inset",
        "ghost-destructive": "text-error-ink hover:bg-error/10",
      },
      size: {
        xs: "h-6 gap-1 px-2 has-[>svg:not(.animate-spin)]:px-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        sm: "h-8 gap-1.5 px-3 has-[>svg:not(.animate-spin)]:px-2.5",
        md: "h-9 gap-2 px-4 has-[>svg:not(.animate-spin)]:px-3",
        lg: "h-10 gap-2 px-5 has-[>svg:not(.animate-spin)]:px-4",
        xl: "h-11 gap-2 px-6 has-[>svg:not(.animate-spin)]:px-5",
        "2xl": "h-12 gap-2.5 px-8 has-[>svg:not(.animate-spin)]:px-6",
        icon: "size-9",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /**
   * When true, disables the button and overlays a spinner on top of the
   * children (which are rendered invisibly to preserve the button's width).
   * Not supported with `asChild` — loading UI is skipped in that case.
   */
  isLoading?: boolean;
  /**
   * The tap felt on a press, on a phone: `light` by default, `medium` for
   * `primary-destructive`. Pass another kind to change it, `false` to turn it
   * off. Does nothing where the device has no haptics.
   */
  haptic?: HapticKind | false;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      isLoading,
      disabled,
      type,
      children,
      onClick,
      haptic,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    const isDisabled = disabled || isLoading;
    // asChild + isLoading can't both show the loading UI because Slot
    // requires exactly one child element; fall back to just disabling.
    const showLoadingUI = isLoading && !asChild;
    // Default to type="button" on the native element to prevent accidental
    // form submission. When asChild is used, the child decides its own
    // semantics (<a>, <Link>, etc.) so we don't emit type at all.
    const buttonType = asChild ? undefined : (type ?? "button");
    // asChild may render <a>/<Link>, which ignore the native `disabled`
    // attribute and the `disabled:*` Tailwind variants. data-disabled drives
    // the cva styles (data-[disabled]:*), aria-disabled drives a11y, and
    // the click guard blocks activation from pointer and keyboard.
    const handleClick = isDisabled
      ? (event: React.MouseEvent<HTMLButtonElement>) => {
          event.preventDefault();
          event.stopPropagation();
        }
      : (event: React.MouseEvent<HTMLButtonElement>) => {
          if (haptic !== false) {
            tap(haptic ?? (variant === "primary-destructive" ? "medium" : "light"));
          }
          onClick?.(event);
        };
    return (
      <Comp
        ref={ref}
        data-slot="button"
        type={buttonType}
        className={cn(
          buttonVariants({ variant, size, className }),
          showLoadingUI && "relative",
        )}
        disabled={asChild ? undefined : isDisabled}
        data-disabled={isDisabled || undefined}
        aria-disabled={isDisabled || undefined}
        aria-busy={isLoading || undefined}
        onClick={handleClick}
        {...props}
      >
        {showLoadingUI ? (
          <>
            <span className="invisible inline-flex items-center gap-2">
              {children}
            </span>
            <Loader2 className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 animate-spin" />
            <span className="sr-only">Loading...</span>
          </>
        ) : (
          children
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";

