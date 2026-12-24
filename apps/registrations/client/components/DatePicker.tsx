// glide-ui: 47
//
// DatePicker — a calendar-day field. Values are "YYYY-MM-DD" strings ("" when empty), never Date objects.
// With a mouse or trackpad it opens a react-day-picker calendar in a Popover, styled with the app's tokens
// (month and year dropdowns in the caption, prev/next as catalog Buttons).
// On a touch device it is the phone's own picker: a native <Input type="date">, and the calendar's code
// (react-day-picker + date-fns, ~26 KB gzipped) is never fetched: it loads the first time a calendar opens.
// props: value, onValueChange(value), min?, max? ("YYYY-MM-DD"), placeholder? (default "Pick a date"),
//        required? (hides Clear; an empty one stops a native form submit), disabled?, size? ("sm" | "default"), name?, id/aria-* pass through (FormControl wires them)
// <DatePicker value={fields.dueDate} onValueChange={(dueDate) => setFields({ ...fields, dueDate })} />

import React, { forwardRef, lazy, Suspense, useEffect, useRef, useState } from "react";
import { Calendar as CalendarIcon, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@glide/cn";
import { Button } from "./Button";
import { Input } from "./Input";
import { Popover, PopoverContent, PopoverTrigger } from "./Popover";

export interface DatePickerProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "value" | "defaultValue" | "onChange" | "type"> {
  /** The day, "YYYY-MM-DD"; "" (or undefined) when none is picked. */
  value?: string;
  /** Called with the new day, "YYYY-MM-DD", or "" when cleared. */
  onValueChange?: (value: string) => void;
  /** Earliest pickable day, "YYYY-MM-DD". */
  min?: string;
  /** Latest pickable day, "YYYY-MM-DD". */
  max?: string;
  /** Shown while no day is picked. */
  placeholder?: string;
  /** A day must stay picked: the calendar has no Clear. */
  required?: boolean;
  /** Submitted with a native <form> under this name. */
  name?: string;
  /** Height: matches Input / Select / Button `sm` and default. */
  size?: "sm" | "default";
  /** Forces the phone's own picker (true) or our calendar (false). Left out, a touch device gets its own. */
  native?: boolean;
}

/* ---------- calendar days: plain year/month/day, never an instant ---------- */

type Day = { y: number; m: number; d: number }; // m is 0–11

const pad = (n: number) => String(n).padStart(2, "0");
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const daysIn = (y: number, m: number) => [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m]!;

export function parseDay(value: string | undefined): Day | null {
  const r = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  if (!r) return null;
  const y = Number(r[1]);
  const m = Number(r[2]) - 1;
  const d = Number(r[3]);
  if (m < 0 || m > 11 || d < 1 || d > daysIn(y, m)) return null;
  return { y, m, d };
}
export const formatDay = ({ y, m, d }: Day) => `${String(y).padStart(4, "0")}-${pad(m + 1)}-${pad(d)}`;
/** The day as a local Date at noon: what DayPicker works in, and safe from DST-midnight gaps. */
const toDate = ({ y, m, d }: Day) => {
  const t = new Date(2000, 0, 1, 12);
  t.setFullYear(y, m, d);
  return t;
};
const fromDate = (t: Date): Day => ({ y: t.getFullYear(), m: t.getMonth(), d: t.getDate() });
const fmt = (a: Day, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(undefined, { ...opts, timeZone: "UTC" }).format(Date.UTC(a.y, a.m, a.d));
const intl = (date: Date, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(undefined, opts).format(date);

/** The locale's first weekday, 0 = Sunday. Falls back to Sunday where the browser can't say. */
function firstWeekday(): number {
  try {
    const locale = new Intl.Locale(navigator.language) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    const first = locale.getWeekInfo?.().firstDay ?? locale.weekInfo?.firstDay;
    return typeof first === "number" ? first % 7 : 0;
  } catch {
    return 0;
  }
}

/* ---------- which picker ---------- */

// The same switch as Select: our calendar wherever some input can hover and
// point finely (a laptop, a hybrid with a trackpad, a 600px desktop window);
// the OS picker on pure-touch phones and tablets, whose own is the better one.
const FINE_POINTER_QUERY = "(any-hover: hover) and (any-pointer: fine)";

function useCanHover(): boolean {
  const [canHover, setCanHover] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(FINE_POINTER_QUERY).matches
      : true,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(FINE_POINTER_QUERY);
    const onChange = () => setCanHover(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return canHover;
}

/* ---------- the field ---------- */

const fieldClass =
  "cursor-pointer flex w-full items-center gap-2 rounded-md border border-border bg-inset px-3 py-2 text-left text-sm " +
  "data-[size=default]:h-9 data-[size=sm]:h-8 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring " +
  "disabled:cursor-not-allowed disabled:opacity-50 " +
  "aria-invalid:border-error aria-invalid:ring-error/20";

export const DatePicker = forwardRef<HTMLButtonElement | HTMLInputElement, DatePickerProps>(
  (
    {
      value,
      onValueChange,
      min,
      max,
      placeholder = "Pick a date",
      required,
      disabled,
      name,
      size = "default",
      native,
      className,
      ...props
    },
    ref,
  ) => {
    const canHover = useCanHover();
    const [open, setOpen] = useState(false);
    // Set when a submit finds a required field empty; shown until a day is picked.
    const [invalid, setInvalid] = useState(false);
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const picked = parseDay(value);

    if (native ?? !canHover) {
      // FormControl hands id / aria-* to whichever element renders; the
      // button-only attributes they ride along with are harmless on an input.
      const inputProps = props as unknown as React.InputHTMLAttributes<HTMLInputElement>;
      return (
        <Input
          {...inputProps}
          ref={ref as React.Ref<HTMLInputElement>}
          type="date"
          data-slot="date-picker"
          size={size}
          className={className}
          value={picked ? formatDay(picked) : ""}
          onChange={(e) => onValueChange?.(e.target.value)}
          min={min}
          max={max}
          name={name}
          required={required}
          disabled={disabled}
        />
      );
    }

    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            ref={(node) => {
              triggerRef.current = node;
              if (typeof ref === "function") ref(node);
              else if (ref) (ref as React.MutableRefObject<HTMLButtonElement | HTMLInputElement | null>).current = node;
            }}
            type="button"
            data-slot="date-picker"
            data-size={size}
            aria-haspopup="dialog"
            aria-required={required || undefined}
            disabled={disabled}
            className={cn(fieldClass, className)}
            {...props}
            aria-invalid={(invalid && !picked) || props["aria-invalid"]}
          >
            <CalendarIcon aria-hidden="true" className="size-4 shrink-0 text-secondary" />
            <span className={cn("min-w-0 flex-1 truncate", !picked && "text-tertiary")}>
              {picked ? fmt(picked, { dateStyle: "medium" }) : placeholder}
            </span>
          </button>
        </PopoverTrigger>
        {name || required ? (
          // What a native <form> sees: it posts the day under `name`, and,
          // unlike a type="hidden" input, takes part in validation, so a
          // required field left empty stops the submit and the browser's own
          // message shows by the field. Invisible and out of the tab order.
          <input
            aria-hidden="true"
            tabIndex={-1}
            autoComplete="off"
            name={name}
            value={picked ? formatDay(picked) : ""}
            onChange={() => {}}
            // The browser would focus this hidden input and point its message
            // at it: send focus to the visible field instead, marked invalid.
            onInvalid={(e) => {
              e.preventDefault();
              setInvalid(true);
              triggerRef.current?.focus();
            }}
            required={required}
            disabled={disabled}
            className="pointer-events-none absolute size-px opacity-0"
          />
        ) : null}
        <PopoverContent
          align="start"
          // The sheet (Popover under 768px) brings its own padding; ours is for
          // the desktop popover only, or the handle sits 12px low.
          className="w-auto p-3 [&[data-vaul-drawer]]:p-0"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <Calendar
            value={picked}
            min={parseDay(min)}
            max={parseDay(max)}
            clearable={!required && !!picked}
            onPick={(day) => {
              onValueChange?.(day ? formatDay(day) : "");
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    );
  },
);
DatePicker.displayName = "DatePicker";

/* ---------- the calendar ---------- */

// Fetched the first time a calendar opens, so a phone, which only ever shows
// the OS picker, never downloads it.
// Typed here, not from the library: an app's type check sees the package as
// untyped, and a lazy component inferred from it would take no props.
type DayPickerComponent = React.ComponentType<Record<string, unknown>>;
const DayPicker = lazy(() =>
  import("react-day-picker").then((m) => ({ default: m.DayPicker as unknown as DayPickerComponent })),
);

/** "Today" in the viewer's language ("Aujourd'hui", "Heute"), from the browser's own words. */
function todayLabel(): string {
  try {
    const word = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }).format(0, "day");
    return word.charAt(0).toLocaleUpperCase() + word.slice(1);
  } catch {
    return "Today";
  }
}

// Every part of react-day-picker's markup, styled with the app's tokens. Its
// own stylesheet is never loaded. In a bottom sheet (Popover's face in a
// window under 768px, `[data-vaul-drawer]`) the grid fills the sheet's width,
// up to a phone's, with 44px-tall days, instead of a 252px island.
const dayPickerClassNames = {
  root: "relative w-fit select-none [[data-vaul-drawer]_&]:w-full",
  months: "relative flex flex-col",
  month: "flex flex-col gap-2",
  nav: "absolute inset-x-0 top-0 flex items-center justify-between",
  month_caption: "flex h-8 items-center justify-center px-9",
  caption_label: "flex h-8 items-center gap-1 rounded-md px-2 text-sm font-semibold whitespace-nowrap",
  dropdowns: "flex items-center gap-0.5",
  dropdown_root: "relative rounded-md hover:bg-inset has-[select:focus-visible]:ring-2 has-[select:focus-visible]:ring-focus-ring",
  dropdown: "absolute inset-0 w-full cursor-pointer appearance-none bg-raised text-primary text-sm opacity-0",
  chevron: "size-3.5 text-secondary",
  month_grid: "border-collapse [[data-vaul-drawer]_&]:w-full",
  weekdays: "flex",
  weekday: "flex h-8 w-9 [[data-vaul-drawer]_&]:w-auto [[data-vaul-drawer]_&]:flex-1 items-center justify-center text-xs font-medium text-secondary",
  week: "mt-0.5 flex",
  day: "group/day p-0 text-center [[data-vaul-drawer]_&]:flex-1",
  day_button: cn(
    "flex size-9 cursor-pointer items-center justify-center rounded-md text-sm tabular-nums transition-colors outline-none",
    "[[data-vaul-drawer]_&]:h-11 [[data-vaul-drawer]_&]:w-full [[data-vaul-drawer]_&]:text-base",
    "hover:bg-inset focus-visible:ring-2 focus-visible:ring-focus-ring",
    "group-data-[outside]/day:text-tertiary",
    "group-data-[today]/day:font-semibold group-data-[today]/day:text-accent-ink",
    "group-data-[selected]/day:bg-btn group-data-[selected]/day:text-btn-fg group-data-[selected]/day:hover:bg-btn-hover",
    "disabled:cursor-not-allowed disabled:text-tertiary disabled:line-through disabled:opacity-50 disabled:hover:bg-transparent",
  ),
  hidden: "invisible",
};

type NavButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement>;

function NavButton({ className: _className, children, ...props }: NavButtonProps) {
  // aria-disabled at a bound: the real Button greys out and stops taking clicks.
  const off = props["aria-disabled"] === true || props["aria-disabled"] === "true";
  return (
    <Button variant="ghost" size="icon" haptic={false} className="size-8" disabled={off} {...props}>
      {children}
    </Button>
  );
}

function Chevron({ orientation, className }: { orientation?: "up" | "down" | "left" | "right"; className?: string }) {
  const Icon = orientation === "left" ? ChevronLeft : orientation === "right" ? ChevronRight : ChevronDown;
  return <Icon aria-hidden="true" className={className} />;
}

function Calendar({
  value,
  min,
  max,
  clearable,
  onPick,
}: {
  value: Day | null;
  min: Day | null;
  max: Day | null;
  clearable: boolean;
  onPick: (day: Day | null) => void;
}) {
  const now = new Date();
  const today = fromDate(now);
  const selected = value ? toDate(value) : undefined;
  const outOfRange = (a: Day) =>
    (!!min && formatDay(a) < formatDay(min)) || (!!max && formatDay(a) > formatDay(max));
  // The year dropdown spans the bounds; unbounded, a century back (birthdays)
  // and ten years ahead, stretched to reach the picked day.
  const startYear = Math.min(min?.y ?? today.y - 100, value?.y ?? Infinity);
  const endYear = Math.max(max?.y ?? today.y + 10, value?.y ?? -Infinity);
  const [weekStartsOn] = useState(() => firstWeekday() as 0 | 1 | 2 | 3 | 4 | 5 | 6);

  return (
    <div data-slot="calendar" className="mx-auto w-fit [[data-vaul-drawer]_&]:w-full [[data-vaul-drawer]_&]:max-w-md">
      <Suspense fallback={<div aria-busy="true" className="h-[18.75rem] w-[15.75rem]" />}>
        <DayPicker
          mode="single"
          required={false}
          selected={selected}
          // A click on the picked day keeps it (DayPicker would deselect it):
          // emptying the field is Clear's job, and a required field has none.
          onSelect={(date: Date | undefined) => onPick(date ? fromDate(date) : value)}
          defaultMonth={
            selected ??
            (min && formatDay(today) < formatDay(min) ? toDate(min) : max && formatDay(today) > formatDay(max) ? toDate(max) : now)
          }
          startMonth={min ? toDate(min) : new Date(startYear, 0, 1)}
          endMonth={max ? toDate(max) : new Date(endYear, 11, 31)}
          disabled={[...(min ? [{ before: toDate(min) }] : []), ...(max ? [{ after: toDate(max) }] : [])]}
          captionLayout="dropdown"
          showOutsideDays
          fixedWeeks
          autoFocus
          weekStartsOn={weekStartsOn}
          classNames={dayPickerClassNames}
          formatters={{
            formatCaption: (month: Date) => intl(month, { month: "long", year: "numeric" }),
            formatMonthDropdown: (month: Date) => intl(month, { month: "short" }),
            formatWeekdayName: (weekday: Date) => intl(weekday, { weekday: "narrow" }),
          }}
          components={{ PreviousMonthButton: NavButton, NextMonthButton: NavButton, Chevron }}
        />
      </Suspense>
      <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
        <Button variant="ghost" size="sm" disabled={outOfRange(today)} onClick={() => onPick(today)}>
          {todayLabel()}
        </Button>
        {clearable ? (
          <Button variant="ghost" size="sm" onClick={() => onPick(null)} className="text-secondary">
            Clear
          </Button>
        ) : null}
      </div>
    </div>
  );
}
