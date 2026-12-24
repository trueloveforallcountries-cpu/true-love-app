// glide-ui: 47
//
// Dialog — modal dialog with responsive morph. Centered Radix modal on
// desktop; vaul-powered bottom sheet (drag-to-dismiss, velocity-aware,
// momentum-aware) on mobile. Same JSX surface for both: consumers write
// the Radix-style parts and the right primitive renders behind the
// scenes based on viewport.
// `sheet` on the root is the record-details / form surface: the same
// bottom sheet on a phone, and from md a panel docked to the right edge
// with NO veil — the page stays visible and usable beside it, so picking
// another row swaps the panel's record in place (a click on a button, link
// or row outside does not close it; Escape, the close button or a click on
// empty page space does). One sheet per record: never also render the same
// details in a side column.
// parts: Dialog, DialogTrigger, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription, DialogClose, DialogPortal, DialogOverlay
// Dialog props: Radix Root props + sheet? (side panel from md, bottom sheet below)
// DialogContent props: className, hideCloseButton? — default max-w-lg (sheet: max-w-md), override via className
// <Dialog><DialogTrigger>Open</DialogTrigger><DialogContent><DialogHeader><DialogTitle>…</DialogTitle></DialogHeader>…</DialogContent></Dialog>
// <Dialog sheet open={selected !== null} onOpenChange={(o) => !o && setSelected(null)}><DialogContent>…</DialogContent></Dialog>

import React, { createContext, forwardRef, useContext, useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Drawer as VaulDrawer } from "vaul";
import { X } from "lucide-react";
import { cn } from "@glide/cn";

// Tailwind `md` breakpoint. Below this, Dialog uses vaul's Drawer; at/
// above, the classic Radix-centered modal.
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

// Each Dialog render chooses its primitive from the current viewport
// (desktop vs. mobile) and broadcasts the mobile/desktop mode through
// context so child parts know whether to render Radix or vaul. Viewport
// changes mid-flight can switch the primitive — uncommon, and acceptable
// given the same controlled open state survives the swap.
const MobileSheetContext = createContext(false);
// Whether the root asked for `sheet` — read by DialogContent to draw the
// desktop side panel instead of the centered modal.
const SideSheetContext = createContext(false);

export interface DialogProps extends React.ComponentProps<typeof DialogPrimitive.Root> {
  /** A record's details or a form: a bottom sheet on a phone, a panel on the right from md, with no veil over the page. */
  sheet?: boolean;
}

export function Dialog({ sheet = false, ...props }: DialogProps) {
  const isDesktop = useIsDesktop();
  if (isDesktop) {
    return (
      <SideSheetContext.Provider value={sheet}>
        {/* Non-modal as a side panel: no veil, no focus trap, no scroll
            lock — the page beside it stays usable. `modal` still wins
            when the caller passes it. */}
        <DialogPrimitive.Root {...(sheet ? { modal: false } : {})} {...props} />
      </SideSheetContext.Provider>
    );
  }
  return (
    <MobileSheetContext.Provider value={true}>
      <VaulDrawer.Root {...props} />
    </MobileSheetContext.Provider>
  );
}

// A press outside the side panel on something the user acts with (another
// row, a filter, a button) keeps the panel open — that press usually picks
// the next record to show in it. A press on empty page space closes it.
const KEEPS_SHEET_OPEN =
  'a, button, input, select, textarea, label, summary, [role="button"], [role="link"], [role="option"], [role="combobox"], [role="tab"], [data-slot="list-item"], [data-slot="grid-item"], tr';

// Spelled out, not derived from Radix's prop types: an app's type check
// resolves `@radix-ui/*` to `any`, where a derived type collapses to
// `unknown` and fails the app's preview on every `e.type` below.
type OutsideEvent = { type: string; target: EventTarget | null; preventDefault(): void };

function keepSheetOpen(e: OutsideEvent) {
  // Focus leaving a non-modal panel (a click on a row focuses the row) is never a reason to close it.
  if (e.type === "dismissableLayer.focusOutside") return e.preventDefault();
  const target = e.target instanceof Element ? e.target : null;
  if (target?.closest(KEEPS_SHEET_OPEN)) e.preventDefault();
}

export const DialogTrigger = forwardRef<
  React.ElementRef<typeof DialogPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Trigger>
>((props, ref) => {
  const isMobile = useContext(MobileSheetContext);
  return isMobile ? (
    <VaulDrawer.Trigger ref={ref} {...props} />
  ) : (
    <DialogPrimitive.Trigger ref={ref} {...props} />
  );
});
DialogTrigger.displayName = "DialogTrigger";

export const DialogPortal = ({
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Portal>) => {
  const isMobile = useContext(MobileSheetContext);
  return isMobile ? (
    <VaulDrawer.Portal {...props}>{children}</VaulDrawer.Portal>
  ) : (
    <DialogPrimitive.Portal {...props}>{children}</DialogPrimitive.Portal>
  );
};
DialogPortal.displayName = "DialogPortal";

export const DialogClose = forwardRef<
  React.ElementRef<typeof DialogPrimitive.Close>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Close>
>((props, ref) => {
  const isMobile = useContext(MobileSheetContext);
  return isMobile ? (
    <VaulDrawer.Close ref={ref} {...props} />
  ) : (
    <DialogPrimitive.Close ref={ref} {...props} />
  );
});
DialogClose.displayName = "DialogClose";

export const DialogOverlay = forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => {
  const isMobile = useContext(MobileSheetContext);
  const Cmp = isMobile ? VaulDrawer.Overlay : DialogPrimitive.Overlay;
  return (
    <Cmp
      ref={ref}
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-black/60",
        "data-[state=open]:animate-overlay-in data-[state=closed]:animate-overlay-out",
        className,
      )}
      {...props}
    />
  );
});
DialogOverlay.displayName = "DialogOverlay";

export type DialogContentProps = React.ComponentPropsWithoutRef<
  typeof DialogPrimitive.Content
> & {
  /** Hide the built-in close button (useful for dialogs that control their own dismissal). */
  hideCloseButton?: boolean;
};

export const DialogContent = forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  DialogContentProps
>(({ className, children, hideCloseButton, onInteractOutside, ...props }, ref) => {
  const isMobile = useContext(MobileSheetContext);
  const sideSheet = useContext(SideSheetContext);

  if (!isMobile && sideSheet) {
    return (
      <DialogPortal>
        <DialogPrimitive.Content
          ref={ref}
          data-slot="dialog-content"
          data-sheet=""
          onInteractOutside={(e) => {
            onInteractOutside?.(e);
            if (!e.defaultPrevented) keepSheetOpen(e);
          }}
          className={cn(
            "fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col gap-4 overflow-y-auto",
            "border-l border-border bg-raised p-6 shadow-lg outline-none",
            "data-[state=open]:animate-sheet-in data-[state=closed]:animate-sheet-out",
            className,
          )}
          {...props}
        >
          {children}
          {!hideCloseButton && (
            <DialogPrimitive.Close
              data-slot="dialog-close"
              className={cn(
                "absolute right-4 top-4 rounded-sm opacity-70 transition-opacity",
                "hover:opacity-100",
                "outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                "disabled:pointer-events-none",
              )}
            >
              <X className="size-5" />
              <span className="sr-only">Close</span>
            </DialogPrimitive.Close>
          )}
        </DialogPrimitive.Content>
      </DialogPortal>
    );
  }

  if (!isMobile) {
    return (
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          ref={ref}
          data-slot="dialog-content"
          onInteractOutside={onInteractOutside}
          className={cn(
            "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%]",
            // A form taller than a short viewport (landscape tablet, a
            // zoomed desktop window) scrolls inside the modal rather than
            // clipping its top and bottom edges past the viewport.
            "max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain",
            "gap-4 border bg-raised p-6 shadow-lg sm:rounded-xl",
            "data-[state=open]:animate-dialog-in data-[state=closed]:animate-dialog-out",
            className,
          )}
          {...props}
        >
          {children}
          {!hideCloseButton && (
            <DialogPrimitive.Close
              data-slot="dialog-close"
              className={cn(
                "absolute right-4 top-4 rounded-sm opacity-70 transition-opacity",
                "hover:opacity-100",
                "outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                "disabled:pointer-events-none",
                "data-[state=open]:bg-inset data-[state=open]:text-secondary",
              )}
            >
              <X className="size-5" />
              <span className="sr-only">Close</span>
            </DialogPrimitive.Close>
          )}
        </DialogPrimitive.Content>
      </DialogPortal>
    );
  }

  return (
    <DialogPortal>
      <DialogOverlay />
      <VaulDrawer.Content
        ref={ref}
        data-slot="dialog-content"
        onInteractOutside={onInteractOutside}
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 mt-24 flex h-auto max-h-[90dvh] flex-col",
          "rounded-t-2xl border-t border-border-weak bg-raised shadow-lg",
          "outline-none",
          className,
        )}
        {...props}
      >
        {/* Drag handle. Vaul attaches its pointer handlers to Content,
            so this is purely visual — the whole sheet is draggable. */}
        <div
          aria-hidden
          className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-border-strong"
        />
        {/* The body is the sheet's scroll container: once content outgrows
            the 90dvh cap it scrolls here instead of overflowing off-screen
            and burying the footer's actions. Vaul hands touch moves to a
            scrollable descendant that isn't at its top, so drag-to-dismiss
            still works from the top of the scroll. */}
        <div
          data-slot="dialog-body"
          className="flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain px-6 pt-4 pb-6"
          style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
        >
          {children}
        </div>
        {!hideCloseButton && (
          <VaulDrawer.Close
            data-slot="dialog-close"
            className={cn(
              "absolute right-4 top-4 rounded-sm opacity-70 transition-opacity",
              "hover:opacity-100",
              "outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
              "disabled:pointer-events-none",
            )}
          >
            <X className="size-5" />
            <span className="sr-only">Close</span>
          </VaulDrawer.Close>
        )}
      </VaulDrawer.Content>
    </DialogPortal>
  );
});
DialogContent.displayName = "DialogContent";

export const DialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    data-slot="dialog-header"
    className={cn(
      "flex flex-col space-y-1.5 text-center sm:text-left",
      className,
    )}
    {...props}
  />
);
DialogHeader.displayName = "DialogHeader";

export const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    data-slot="dialog-footer"
    className={cn(
      "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
      className,
    )}
    {...props}
  />
);
DialogFooter.displayName = "DialogFooter";

export const DialogTitle = forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => {
  const isMobile = useContext(MobileSheetContext);
  const Cmp = isMobile ? VaulDrawer.Title : DialogPrimitive.Title;
  return (
    <Cmp
      ref={ref}
      data-slot="dialog-title"
      className={cn(
        "text-base font-semibold leading-none tracking-tight",
        className,
      )}
      {...props}
    />
  );
});
DialogTitle.displayName = "DialogTitle";

export const DialogDescription = forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => {
  const isMobile = useContext(MobileSheetContext);
  const Cmp = isMobile ? VaulDrawer.Description : DialogPrimitive.Description;
  return (
    <Cmp
      ref={ref}
      data-slot="dialog-description"
      className={cn("text-sm text-secondary", className)}
      {...props}
    />
  );
});
DialogDescription.displayName = "DialogDescription";
