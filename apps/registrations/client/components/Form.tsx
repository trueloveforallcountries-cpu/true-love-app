// glide-ui: 47
//
// Form — field primitive with auto-wired id / htmlFor / aria-describedby via context.
// parts: FormItem (error?), FormLabel, FormControl (wraps any control via asChild/Slot), FormDescription, FormMessage
// pass `error` on FormItem → wrapped control gets aria-invalid=true; FormMessage renders it if no children passed
// no react-hook-form coupling — works with any form state
// <FormItem error={errors.email}><FormLabel>Email</FormLabel><FormControl><Input type="email" /></FormControl><FormDescription>We'll never share your email.</FormDescription><FormMessage /></FormItem>

import React, { createContext, forwardRef, useContext, useId } from "react";
import { Slot } from "@radix-ui/react-slot";
import { Label } from "./Label";
import { cn } from "@glide/cn";

/*
 * A light, framework-agnostic form-field primitive. Matches shadcn's compound
 * naming exactly (FormItem / FormLabel / FormControl / FormDescription /
 * FormMessage) but without the react-hook-form coupling that shadcn's own
 * version carries.
 *
 * FormItem generates one id via useId and shares it with its children through
 * context, wiring htmlFor on the label, id on the control, and
 * aria-describedby pointing at the description + message.
 *
 * Works with any state management (RHF, Formik, raw state, none). If you want
 * RHF-specific ergonomics, wrap these in your own FormField component on top.
 */

type FormItemContextValue = {
  id: string;
  descriptionId: string;
  messageId: string;
  error?: React.ReactNode;
};

const FormItemContext = createContext<FormItemContextValue | null>(null);

function useFormItem(component: string): FormItemContextValue {
  const ctx = useContext(FormItemContext);
  if (!ctx) {
    throw new Error(`<${component}> must be used inside a <FormItem>.`);
  }
  return ctx;
}

export interface FormItemProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Error message for the field. When truthy, the FormControl's wrapped
   * child receives aria-invalid=true and FormMessage renders this as its
   * content (unless FormMessage has explicit children).
   */
  error?: React.ReactNode;
}

export const FormItem = forwardRef<HTMLDivElement, FormItemProps>(
  ({ className, error, ...props }, ref) => {
    const reactId = useId();
    const value: FormItemContextValue = {
      id: reactId,
      descriptionId: `${reactId}-description`,
      messageId: `${reactId}-message`,
      error,
    };
    return (
      <FormItemContext.Provider value={value}>
        <div
          ref={ref}
          data-slot="form-item"
          className={cn("space-y-2", className)}
          {...props}
        />
      </FormItemContext.Provider>
    );
  },
);
FormItem.displayName = "FormItem";

export const FormLabel = forwardRef<
  React.ElementRef<typeof Label>,
  React.ComponentPropsWithoutRef<typeof Label>
>(({ className, ...props }, ref) => {
  const { id } = useFormItem("FormLabel");
  return (
    <Label
      ref={ref}
      data-slot="form-label"
      htmlFor={id}
      className={className}
      {...props}
    />
  );
});
FormLabel.displayName = "FormLabel";

export const FormControl = forwardRef<
  HTMLElement,
  React.ComponentPropsWithoutRef<typeof Slot>
>(({ ...props }, ref) => {
  const { id, descriptionId, messageId, error } = useFormItem("FormControl");
  return (
    <Slot
      ref={ref}
      id={id}
      aria-describedby={`${descriptionId} ${messageId}`}
      aria-invalid={error ? true : undefined}
      {...props}
    />
  );
});
FormControl.displayName = "FormControl";

export const FormDescription = forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => {
  const { descriptionId } = useFormItem("FormDescription");
  return (
    <p
      ref={ref}
      data-slot="form-description"
      id={descriptionId}
      className={cn("text-xs text-secondary", className)}
      {...props}
    />
  );
});
FormDescription.displayName = "FormDescription";

export const FormMessage = forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, children, ...props }, ref) => {
  const { messageId, error } = useFormItem("FormMessage");
  // Children override the context error. Render nothing if neither is set
  // so the layout doesn't reserve space for an empty message.
  const body = children ?? error;
  if (!body) return null;
  return (
    <p
      ref={ref}
      data-slot="form-message"
      id={messageId}
      className={cn("text-xs font-medium text-error-ink", className)}
      {...props}
    >
      {body}
    </p>
  );
});
FormMessage.displayName = "FormMessage";
