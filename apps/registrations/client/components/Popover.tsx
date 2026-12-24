// glide-ui: 47
//
// Popover — Radix-backed popover for interactive content (for short hover hints use Tooltip instead).
// Centered popover on desktop; vaul-powered bottom sheet on mobile. Same parts; the right primitive
// renders behind the scenes based on viewport.
// parts: Popover, PopoverTrigger, PopoverContent, PopoverAnchor
// PopoverContent props: side?, sideOffset? (default 6), align? (default "center"), alignOffset?, className (default w-72)
// <Popover><PopoverTrigger asChild><Button variant="tertiary">Open</Button></PopoverTrigger><PopoverContent>…</PopoverContent></Popover>

import React, { createContext, forwardRef, useContext, useEffect, useState } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Drawer as VaulDrawer } from "vaul";
import { cn } from "@glide/cn";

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

type PopoverRootProps = React.ComponentProps<typeof PopoverPrimitive.Root>;

export function Popover(props: PopoverRootProps) {
  const isDesktop = useIsDesktop();
  if (isDesktop) return <PopoverPrimitive.Root {...props} />;
  return (
    <MobileSheetContext.Provider value={true}>
      <VaulDrawer.Root {...props} />
    </MobileSheetContext.Provider>
  );
}

export const PopoverTrigger = forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Trigger>
>((props, ref) => {
  const isMobile = useContext(MobileSheetContext);
  return isMobile ? (
    <VaulDrawer.Trigger ref={ref} {...props} />
  ) : (
    <PopoverPrimitive.Trigger ref={ref} {...props} />
  );
});
PopoverTrigger.displayName = "PopoverTrigger";

// Anchor is a positioning hint only meaningful for the popover variant.
// On mobile the sheet pins to the bottom of the viewport so anchoring is
// a no-op — pass children through unchanged.
export const PopoverAnchor = forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Anchor>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Anchor>
>((props, ref) => {
  const isMobile = useContext(MobileSheetContext);
  if (isMobile) return <>{props.children}</>;
  return <PopoverPrimitive.Anchor ref={ref} {...props} />;
});
PopoverAnchor.displayName = "PopoverAnchor";

export const PopoverContent = forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, align = "center", sideOffset = 6, children, ...props }, ref) => {
  const isMobile = useContext(MobileSheetContext);

  if (!isMobile) {
    return (
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          ref={ref}
          data-slot="popover-content"
          align={align}
          sideOffset={sideOffset}
          style={{
            transformOrigin: "var(--radix-popover-content-transform-origin)",
          }}
          className={cn(
            "z-50 w-72 rounded-lg border border-border bg-raised p-4 text-primary shadow-md outline-none",
            "data-[state=open]:animate-popover-in data-[state=closed]:animate-popover-out",
            className,
          )}
          {...props}
        >
          {children}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    );
  }

  return (
    <VaulDrawer.Portal>
      <VaulDrawer.Overlay className="fixed inset-0 z-50 bg-black/60" />
      <VaulDrawer.Content
        ref={ref}
        data-slot="popover-content"
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 flex flex-col rounded-t-2xl border-t border-border-weak bg-raised text-primary shadow-lg outline-none",
          "max-h-[90dvh]",
          className,
          // Desktop popover widths (`w-72`, custom `max-w-…`) leak in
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
        {/* Vaul wraps Radix Dialog under the hood; Radix requires a Title
            for accessibility. Popover content is freeform so provide a
            screen-reader-only default. */}
        <VaulDrawer.Title className="sr-only">Popover</VaulDrawer.Title>
        <div
          className="min-h-0 overflow-y-auto overscroll-contain p-4"
          style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
        >
          {children}
        </div>
      </VaulDrawer.Content>
    </VaulDrawer.Portal>
  );
});
PopoverContent.displayName = "PopoverContent";
