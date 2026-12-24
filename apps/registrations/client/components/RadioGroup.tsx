// glide-ui: 47
//
// RadioGroup — Radix radio group + item. Selection is an accent fill with an inner dot, matching Checkbox.
// parts: RadioGroup (defaultValue?, value?, onValueChange?), RadioGroupItem (value, id?)
// pair each RadioGroupItem with a Label (htmlFor matching the item's id)
// <RadioGroup defaultValue="x"><RadioGroupItem value="x" id="opt-x" /><Label htmlFor="opt-x">Option X</Label></RadioGroup>

import React, { forwardRef } from "react";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { cn } from "@glide/cn";

export const RadioGroup = forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>
>(({ className, ...props }, ref) => (
  <RadioGroupPrimitive.Root
    ref={ref}
    data-slot="radio-group"
    className={cn("grid gap-2", className)}
    {...props}
  />
));
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName;

export const RadioGroupItem = forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(({ className, ...props }, ref) => (
  <RadioGroupPrimitive.Item
    ref={ref}
    data-slot="radio-group-item"
    className={cn(
      "cursor-pointer aspect-square h-4 w-4 shrink-0 rounded-full border border-border-strong",
      "transition-colors duration-100 hover:border-primary",
      "outline-none focus-visible:border-focus-ring",
      "focus-visible:ring-focus-ring/50 focus-visible:ring-[3px]",
      // Checked: the same accent FILL Checkbox uses, with the dot below playing
      // the part its checkmark plays. This replaced a 5px `accent-edge` ring
      // and no dot — colour was then the only channel for checked, which had
      // two costs: with a pale accent the checked ring went FAINTER than the
      // unchecked one, so selection read inverted; and the two sibling controls
      // said "selected" in two different visual languages. A fill that carries
      // a foreground can use the raw accent, because `--color-accent-fg` flips
      // against it — the ring could not, which is why it needed `accent-edge`.
      // `not-aria-invalid` on the CHECKED border, because Tailwind emits
      // `data-*` AFTER `aria-*` at equal specificity (0,2,0), so a plain
      // `data-[state=checked]:border-accent` outranks `aria-invalid:border-error`
      // below and a checked INVALID control loses its error border entirely —
      // `aria-invalid:ring-error/20` sets a ring colour with no width utility,
      // so nothing else marks it either. This was safe before only because the
      // accent border sat on the BASE layer (0,1,0) and correctly lost.
      "data-[state=checked]:not-aria-invalid:border-accent",
      "data-[state=checked]:bg-accent",
      "disabled:cursor-not-allowed disabled:opacity-50",
      "aria-invalid:border-error aria-invalid:ring-error/20",
      className,
    )}
    {...props}
  >
    {/* The dot, drawn by the COMPONENT rather than left to the caller — the
        recipe used to tell an agent not to hand-roll one, which is still the
        rule; it is just satisfied by shipping it. `bg-accent-fg` is the same
        token Checkbox's glyph takes, so both controls put a readable mark on
        an accent fill at any lightness. */}
    <RadioGroupPrimitive.Indicator
      data-slot="radio-group-indicator"
      className="flex h-full w-full items-center justify-center"
    >
      <span className="block size-1.5 rounded-full bg-accent-fg" />
    </RadioGroupPrimitive.Indicator>
  </RadioGroupPrimitive.Item>
));
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName;
