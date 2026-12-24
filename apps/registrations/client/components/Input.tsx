// glide-ui: 47
//
// Input — styled native <input>, all native types supported (text, email, password, number, file, …).
// <Input type="email" placeholder="jane@…" value={email} onChange={e => setEmail(e.target.value)} />
// type="search" draws its own search icon (hidden when the app put its own beside the field); `className` then sizes the box around it.

import React, { forwardRef } from "react";
import { Search } from "lucide-react";
import { cn } from "@glide/cn";

// Override the native HTMLInputElement `size: number` attribute (controls
// visible character width and is rarely used) so this prop names the height
// variant, matching SelectTrigger's `size`.
export type InputProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "size"
> & {
  size?: "sm" | "default";
};

const inputClass =
  "flex w-full rounded-md border border-border bg-inset px-3 py-2 text-sm " +
  "data-[size=default]:h-9 data-[size=sm]:h-8 " +
  "file:border-0 file:bg-transparent file:text-xs file:font-medium file:text-primary " +
  "placeholder:text-tertiary " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring " +
  "disabled:cursor-not-allowed disabled:opacity-50 " +
  "aria-invalid:border-error aria-invalid:ring-error/20";

// A padding utility (`pl-9`, `md:px-4`, `!pl-10`): on the search box it would
// push the field past the icon, which stays put, so it goes to the field.
const PADDING_CLASS = /^(?:[^\s:]+:)*!?p[xytrblse]?-/;

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, size = "default", ...props }, ref) => {
    // A search box always carries its icon: apps wrote `type="search"` and
    // shipped a bare field, because the icon was theirs to hand-build. Apps
    // still pass the hand-built icon's `pl-9`; padding belongs on the field,
    // or the icon lands outside it. The field's own `pl-9` comes last, so the
    // icon is always cleared.
    if (type === "search") {
      const classes = className?.split(/\s+/) ?? [];
      const boxClass = classes.filter((c) => !PADDING_CLASS.test(c)).join(" ");
      const fieldPadding = classes.filter((c) => PADDING_CLASS.test(c)).join(" ");
      // Field and icon share one grid cell, both centered: the box can grow
      // taller than the field (stretched in a flex row, or an `h-11` that the
      // field's `data-[size]` height outranks), and an icon centered on the
      // box would then sit below the field's text.
      return (
        <div data-slot="input-search" className={cn("grid w-full items-center", boxClass)}>
          <input
            type="search"
            ref={ref}
            data-slot="input"
            data-size={size}
            className={cn(inputClass, fieldPadding, "col-start-1 row-start-1 pl-9")}
            {...props}
          />
          {/* Apps still hand-build their own magnifier beside the field, an absolute lucide `<Search>`
              (bare, or directly inside a span or div) in the same wrapper: two overlapped. Deeper (an EmptyState's icon) doesn't count. Then the app's icon stands and
              this one hides. Only a search icon counts (a spinner or filter icon beside the field doesn't),
              and not one inside a button. */}
          <Search
            aria-hidden="true"
            className={
              "pointer-events-none col-start-1 row-start-1 ml-3 size-4 text-secondary " +
              "[:has(>.lucide-search)>[data-slot=input-search]>&]:hidden " +
              "[:has(>:not([data-slot=input-search]):not(button)>.lucide-search)>[data-slot=input-search]>&]:hidden"
            }
          />
        </div>
      );
    }
    return (
      <input
        type={type}
        ref={ref}
        data-slot="input"
        data-size={size}
        className={cn(inputClass, className)}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";
