// glide-ui: 47
//
// DropdownMenu — Radix menu on desktop, vaul bottom-sheet action menu on mobile.
// Includes items, checkbox/radio items, labels, separators, shortcuts, and submenus.
// parts: DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem (inset?, variant="default"|"destructive"), DropdownMenuCheckboxItem, DropdownMenuRadioGroup + DropdownMenuRadioItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuSub + DropdownMenuSubTrigger + DropdownMenuSubContent
// DropdownMenuContent props: sideOffset? (default 4), className; Radix props pass through
// On mobile, the menu morph covers Root, Trigger, Content, Item, Separator, Label, Group,
// CheckboxItem, and RadioItem; mobile item and radio selections are drawer button rows that close
// the drawer via VaulDrawer.Close (checkbox items stay open). Submenus are not rendered as nested Radix menus on mobile:
// SubTrigger opens a nested bottom sheet stacked over the parent. Shortcut remains presentational.
// <DropdownMenu><DropdownMenuTrigger>Actions</DropdownMenuTrigger><DropdownMenuContent><DropdownMenuItem>Edit</DropdownMenuItem></DropdownMenuContent></DropdownMenu>

import React, { createContext, forwardRef, useContext, useEffect, useState } from "react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { Drawer as VaulDrawer } from "vaul";
import { Check, ChevronRight, Circle } from "lucide-react";
import { cn } from "@glide/cn";
import { haptic } from "./Haptic";

const DESKTOP_QUERY = "(min-width: 768px)";

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia(DESKTOP_QUERY).matches
      : true,
  );
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => setIsDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return isDesktop;
}

const MobileSheetContext = createContext(false);

// Mobile RadioGroup needs to broadcast selected value + setter to its
// child RadioItems. On desktop, Radix's own RadioGroup handles this via
// its internal context — but on mobile the entire menu is a vaul drawer
// (no Radix Menu context), so we provide our own.
interface MobileRadioGroupCtxValue {
  value: string | undefined;
  onValueChange: ((value: string) => void) | undefined;
}
const MobileRadioGroupContext = createContext<MobileRadioGroupCtxValue | null>(
  null,
);

type DropdownRootProps = React.ComponentProps<typeof DropdownMenuPrimitive.Root>;

export function DropdownMenu(props: DropdownRootProps) {
  const isDesktop = useIsDesktop();
  if (isDesktop) return <DropdownMenuPrimitive.Root {...props} />;
  return (
    <MobileSheetContext.Provider value={true}>
      <VaulDrawer.Root {...props} />
    </MobileSheetContext.Provider>
  );
}

export const DropdownMenuTrigger = forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Trigger>
>((props, ref) => {
  const isMobile = useContext(MobileSheetContext);
  return isMobile ? (
    <VaulDrawer.Trigger ref={ref} {...props} />
  ) : (
    <DropdownMenuPrimitive.Trigger ref={ref} {...props} />
  );
});
DropdownMenuTrigger.displayName = "DropdownMenuTrigger";

export const DropdownMenuPortal = ({
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Portal>) => {
  const isMobile = useContext(MobileSheetContext);
  return isMobile ? (
    <VaulDrawer.Portal {...props}>{children}</VaulDrawer.Portal>
  ) : (
    <DropdownMenuPrimitive.Portal {...props}>{children}</DropdownMenuPrimitive.Portal>
  );
};
DropdownMenuPortal.displayName = "DropdownMenuPortal";

// Group: Radix uses it for accessibility grouping. On mobile we render a
// plain div — vaul's drawer doesn't need (or benefit from) the role.
export const DropdownMenuGroup = forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Group>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Group>
>((props, ref) => {
  const isMobile = useContext(MobileSheetContext);
  if (isMobile) return <div ref={ref as React.Ref<HTMLDivElement>} {...props} />;
  return <DropdownMenuPrimitive.Group ref={ref} {...props} />;
});
DropdownMenuGroup.displayName = "DropdownMenuGroup";

// RadioGroup: on desktop, Radix's RadioGroup primitive (managed via Menu
// context). On mobile, a plain wrapper providing MobileRadioGroupContext
// so child RadioItems can read/write the selected value.
type RadioGroupProps = React.ComponentProps<
  typeof DropdownMenuPrimitive.RadioGroup
>;
export function DropdownMenuRadioGroup({
  value,
  onValueChange,
  children,
  ...props
}: RadioGroupProps) {
  const isMobile = useContext(MobileSheetContext);
  const changed = (next: string) => {
    haptic("selection");
    onValueChange?.(next);
  };
  if (!isMobile) {
    return (
      <DropdownMenuPrimitive.RadioGroup
        value={value}
        onValueChange={changed}
        {...props}
      >
        {children}
      </DropdownMenuPrimitive.RadioGroup>
    );
  }
  return (
    <MobileRadioGroupContext.Provider value={{ value, onValueChange: changed }}>
      <div {...(props as React.HTMLAttributes<HTMLDivElement>)}>{children}</div>
    </MobileRadioGroupContext.Provider>
  );
}
DropdownMenuRadioGroup.displayName = "DropdownMenuRadioGroup";

// Sub*: nested popover on desktop; drilldown push-sheet on mobile via
// vaul's `NestedRoot`. SubTrigger becomes a button that opens the nested
// drawer; SubContent renders as its own bottom sheet stacked over the
// parent. Swipe-down on the inner sheet returns to the parent.
export function DropdownMenuSub({
  children,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Sub>) {
  const isMobile = useContext(MobileSheetContext);
  if (isMobile) return <VaulDrawer.NestedRoot>{children}</VaulDrawer.NestedRoot>;
  return <DropdownMenuPrimitive.Sub {...props}>{children}</DropdownMenuPrimitive.Sub>;
}
DropdownMenuSub.displayName = "DropdownMenuSub";

export const DropdownMenuSubTrigger = forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.SubTrigger>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubTrigger> & {
    inset?: boolean;
  }
>(({ className, inset, children, ...props }, ref) => {
  const isMobile = useContext(MobileSheetContext);
  if (isMobile) {
    return (
      <VaulDrawer.Trigger asChild>
        <button
          ref={ref as React.Ref<HTMLButtonElement>}
          type="button"
          data-slot="dropdown-menu-sub-trigger"
          data-inset={inset || undefined}
          className={cn(
            "relative flex w-full cursor-pointer select-none items-center gap-3 rounded-md px-3 py-3 text-left text-sm outline-none transition-colors",
            "[&>svg]:size-5 [&>svg]:shrink-0",
            "active:bg-inset focus:bg-inset focus:text-primary",
            "data-[inset]:pl-10",
            className,
          )}
        >
          {children}
          <ChevronRight className="ml-auto opacity-50" aria-hidden />
        </button>
      </VaulDrawer.Trigger>
    );
  }
  return (
    <DropdownMenuPrimitive.SubTrigger
      ref={ref}
      data-slot="dropdown-menu-sub-trigger"
      className={cn(
        "flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none",
        "[&>svg]:size-4 [&>svg]:shrink-0",
        "focus:bg-inset focus:text-primary",
        "data-[state=open]:bg-inset data-[state=open]:text-primary",
        inset && "pl-8",
        className,
      )}
      {...props}
    >
      {children}
      <ChevronRight className="ml-auto" />
    </DropdownMenuPrimitive.SubTrigger>
  );
});
DropdownMenuSubTrigger.displayName = "DropdownMenuSubTrigger";

export const DropdownMenuSubContent = forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.SubContent>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubContent>
>(({ className, children, ...props }, ref) => {
  const isMobile = useContext(MobileSheetContext);
  if (isMobile) {
    return (
      <VaulDrawer.Portal>
        <VaulDrawer.Overlay className="fixed inset-0 z-50 bg-black/60" />
        <VaulDrawer.Content
          ref={ref}
          data-slot="dropdown-menu-sub-content"
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 flex flex-col rounded-t-2xl border-t border-border-weak bg-raised text-primary shadow-lg outline-none",
            "max-h-[90dvh]",
            className,
            "w-full max-w-full min-w-0",
          )}
        >
          <div
            aria-hidden
            className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-border-strong"
          />
          <VaulDrawer.Title className="sr-only">Submenu</VaulDrawer.Title>
          <div
            className="flex min-h-0 flex-col gap-1 overflow-y-auto overscroll-contain px-2 py-2"
            style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
          >
            {children}
          </div>
        </VaulDrawer.Content>
      </VaulDrawer.Portal>
    );
  }
  return (
    <DropdownMenuPrimitive.SubContent
      ref={ref}
      data-slot="dropdown-menu-sub-content"
      className={cn(
        "z-50 min-w-[8rem] overflow-hidden rounded-lg border bg-raised p-1 text-primary shadow-lg",
        "data-[state=open]:animate-popover-in data-[state=closed]:animate-popover-out",
        className,
      )}
      {...props}
    >
      {children}
    </DropdownMenuPrimitive.SubContent>
  );
});
DropdownMenuSubContent.displayName = "DropdownMenuSubContent";

export const DropdownMenuContent = forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>
>(({ className, sideOffset = 4, children, ...props }, ref) => {
  const isMobile = useContext(MobileSheetContext);

  if (!isMobile) {
    return (
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          ref={ref}
          data-slot="dropdown-menu-content"
          sideOffset={sideOffset}
          className={cn(
            "z-50 min-w-[8rem] overflow-hidden rounded-lg border bg-raised p-1 text-primary shadow-md",
            "data-[state=open]:animate-popover-in data-[state=closed]:animate-popover-out",
            className,
          )}
          {...props}
        >
          {children}
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    );
  }

  return (
    <VaulDrawer.Portal>
      <VaulDrawer.Overlay className="fixed inset-0 z-50 bg-black/60" />
      <VaulDrawer.Content
        ref={ref}
        data-slot="dropdown-menu-content"
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 flex flex-col rounded-t-2xl border-t border-border-weak bg-raised text-primary shadow-lg outline-none",
          "max-h-[90dvh]",
          className,
          // Desktop dropdown widths (`w-56`, `min-w-[8rem]`, …) leak in
          // through className and would pin the mobile sheet to a left-
          // anchored stripe. Override last so the sheet always spans the
          // viewport.
          "w-full max-w-full min-w-0",
        )}
      >
        <div
          aria-hidden
          className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-border-strong"
        />
        {/* Vaul wraps Radix Dialog; Radix needs a Title for a11y. The
            menu is freeform — sr-only default keeps the contract. */}
        <VaulDrawer.Title className="sr-only">Menu</VaulDrawer.Title>
        <div
          className="flex min-h-0 flex-col gap-1 overflow-y-auto overscroll-contain px-2 py-2"
          style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
        >
          {children}
        </div>
      </VaulDrawer.Content>
    </VaulDrawer.Portal>
  );
});
DropdownMenuContent.displayName = "DropdownMenuContent";

export const DropdownMenuItem = forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> & {
    inset?: boolean;
    variant?: "default" | "destructive";
  }
>(({ className, inset, variant = "default", onSelect, onClick, children, ...props }, ref) => {
  const isMobile = useContext(MobileSheetContext);

  if (!isMobile) {
    return (
      <DropdownMenuPrimitive.Item
        ref={ref}
        data-slot="dropdown-menu-item"
        data-inset={inset || undefined}
        data-variant={variant}
        onSelect={(event) => {
          haptic("selection");
          onSelect?.(event);
        }}
        onClick={onClick}
        className={cn(
          "relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors",
          "[&>svg]:size-4 [&>svg]:shrink-0",
          "focus:bg-inset focus:text-primary",
          "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
          "data-[inset]:pl-8",
          "data-[variant=destructive]:text-error-ink data-[variant=destructive]:focus:bg-error/10 data-[variant=destructive]:focus:text-error-ink",
          "data-[variant=destructive]:[&_svg]:!text-error-ink",
          className,
        )}
        {...props}
      >
        {children}
      </DropdownMenuPrimitive.Item>
    );
  }

  // Mobile: button wrapped in Drawer.Close so a tap selects + dismisses.
  // onSelect's Radix signature is `(event: Event) => void`; we pass the
  // native click event through. Callers that don't read the arg (almost
  // all) are unaffected.
  return (
    <VaulDrawer.Close asChild>
      <button
        ref={ref as React.Ref<HTMLButtonElement>}
        type="button"
        data-slot="dropdown-menu-item"
        data-inset={inset || undefined}
        data-variant={variant}
        onClick={(e) => {
          haptic("selection");
          (onClick as React.MouseEventHandler<HTMLButtonElement> | undefined)?.(e);
          onSelect?.(e.nativeEvent);
        }}
        className={cn(
          "relative flex w-full cursor-pointer select-none items-center gap-3 rounded-md px-3 py-3 text-left text-sm outline-none transition-colors",
          "[&>svg]:size-5 [&>svg]:shrink-0",
          "active:bg-inset focus:bg-inset focus:text-primary",
          "disabled:pointer-events-none disabled:opacity-50",
          "data-[inset]:pl-10",
          "data-[variant=destructive]:text-error-ink",
          "data-[variant=destructive]:[&_svg]:!text-error-ink",
          className,
        )}
        {...(props as React.ButtonHTMLAttributes<HTMLButtonElement>)}
      >
        {children}
      </button>
    </VaulDrawer.Close>
  );
});
DropdownMenuItem.displayName = "DropdownMenuItem";

export const DropdownMenuCheckboxItem = forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.CheckboxItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.CheckboxItem>
>(({ className, children, checked, onCheckedChange, disabled, ...props }, ref) => {
  const isMobile = useContext(MobileSheetContext);
  if (!isMobile) {
    return (
      <DropdownMenuPrimitive.CheckboxItem
        ref={ref}
        data-slot="dropdown-menu-checkbox-item"
        className={cn(
          "relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none transition-colors",
          "focus:bg-inset focus:text-primary",
          "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
          className,
        )}
        checked={checked}
        onCheckedChange={(next) => {
          haptic("selection");
          onCheckedChange?.(next);
        }}
        disabled={disabled}
        {...props}
      >
        <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
          <DropdownMenuPrimitive.ItemIndicator>
            <Check className="h-4 w-4" />
          </DropdownMenuPrimitive.ItemIndicator>
        </span>
        {children}
      </DropdownMenuPrimitive.CheckboxItem>
    );
  }
  // Mobile: button row. Toggles via onCheckedChange. Does NOT auto-
  // dismiss — checkboxes are inherently multi-select.
  const isChecked = checked === true; // ignore "indeterminate" on mobile
  return (
    <button
      ref={ref as React.Ref<HTMLButtonElement>}
      type="button"
      role="menuitemcheckbox"
      aria-checked={isChecked}
      disabled={disabled}
      data-slot="dropdown-menu-checkbox-item"
      onClick={() => {
        haptic("selection");
        onCheckedChange?.(!isChecked);
      }}
      className={cn(
        "relative flex w-full select-none items-center rounded-md py-3 pl-10 pr-3 text-left text-sm outline-none transition-colors",
        "active:bg-inset focus:bg-inset focus:text-primary",
        "disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
    >
      {isChecked && (
        <Check className="absolute left-3 h-4 w-4" aria-hidden />
      )}
      {children}
    </button>
  );
});
DropdownMenuCheckboxItem.displayName = "DropdownMenuCheckboxItem";

export const DropdownMenuRadioItem = forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.RadioItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.RadioItem>
>(({ className, children, value, disabled, ...props }, ref) => {
  const isMobile = useContext(MobileSheetContext);
  // Read both contexts unconditionally to keep hook order stable across
  // renders. The radio-group context is null on desktop (no provider
  // above) and we ignore it there.
  const radioCtx = useContext(MobileRadioGroupContext);
  if (!isMobile) {
    return (
      <DropdownMenuPrimitive.RadioItem
        ref={ref}
        data-slot="dropdown-menu-radio-item"
        className={cn(
          "relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none transition-colors",
          "focus:bg-inset focus:text-primary",
          "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
          className,
        )}
        value={value}
        disabled={disabled}
        {...props}
      >
        <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
          <DropdownMenuPrimitive.ItemIndicator>
            <Circle className="h-2 w-2 fill-current" />
          </DropdownMenuPrimitive.ItemIndicator>
        </span>
        {children}
      </DropdownMenuPrimitive.RadioItem>
    );
  }
  // Mobile: selecting an item updates the group AND dismisses the sheet
  // (single-select).
  const isSelected = radioCtx?.value === value;
  return (
    <VaulDrawer.Close asChild>
      <button
        ref={ref as React.Ref<HTMLButtonElement>}
        type="button"
        role="menuitemradio"
        aria-checked={isSelected}
        disabled={disabled}
        data-slot="dropdown-menu-radio-item"
        onClick={() => radioCtx?.onValueChange?.(value)}
        className={cn(
          "relative flex w-full select-none items-center rounded-md py-3 pl-10 pr-3 text-left text-sm outline-none transition-colors",
          "active:bg-inset focus:bg-inset focus:text-primary",
          "disabled:pointer-events-none disabled:opacity-50",
          className,
        )}
      >
        {isSelected && (
          <Circle
            className="absolute left-3 h-2 w-2 fill-current"
            aria-hidden
          />
        )}
        {children}
      </button>
    </VaulDrawer.Close>
  );
});
DropdownMenuRadioItem.displayName = "DropdownMenuRadioItem";

export const DropdownMenuLabel = forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label> & {
    inset?: boolean;
  }
>(({ className, inset, ...props }, ref) => {
  const isMobile = useContext(MobileSheetContext);
  if (isMobile) {
    return (
      <div
        ref={ref as React.Ref<HTMLDivElement>}
        data-slot="dropdown-menu-label"
        className={cn(
          "px-3 pt-3 pb-1 text-xs font-medium text-secondary",
          inset && "pl-10",
          className,
        )}
        {...(props as React.HTMLAttributes<HTMLDivElement>)}
      />
    );
  }
  return (
    <DropdownMenuPrimitive.Label
      ref={ref}
      data-slot="dropdown-menu-label"
      className={cn(
        "px-2 py-1.5 text-xs font-semibold",
        inset && "pl-8",
        className,
      )}
      {...props}
    />
  );
});
DropdownMenuLabel.displayName = "DropdownMenuLabel";

export const DropdownMenuSeparator = forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
>(({ className, ...props }, ref) => {
  const isMobile = useContext(MobileSheetContext);
  if (isMobile) {
    return (
      <div
        ref={ref as React.Ref<HTMLDivElement>}
        role="separator"
        data-slot="dropdown-menu-separator"
        className={cn("my-1 h-px bg-border", className)}
        {...(props as React.HTMLAttributes<HTMLDivElement>)}
      />
    );
  }
  return (
    <DropdownMenuPrimitive.Separator
      ref={ref}
      data-slot="dropdown-menu-separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
});
DropdownMenuSeparator.displayName = "DropdownMenuSeparator";

export const DropdownMenuShortcut = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) => (
  <span
    data-slot="dropdown-menu-shortcut"
    className={cn("ml-auto text-xs tracking-widest opacity-60", className)}
    {...props}
  />
);
DropdownMenuShortcut.displayName = "DropdownMenuShortcut";
