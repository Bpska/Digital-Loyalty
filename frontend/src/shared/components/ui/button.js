const _jsxFileName = "src\\components\\ui\\button.tsx";import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:bg-primary/40 disabled:text-white/70 active:scale-[0.98]",
  {
    variants: {
      variant: {
        default: "bg-primary text-white hover:bg-primary-hover shadow-sm",
        destructive:
          "bg-danger text-white hover:bg-danger/90 shadow-sm",
        outline:
          "border border-primary text-primary bg-surface hover:bg-primary-container disabled:bg-surface disabled:text-slate-500 disabled:border-slate-300",
        secondary:
          "bg-surface text-text-primary border border-border hover:bg-canvas disabled:bg-surface disabled:text-slate-500",
        ghost: "text-text-secondary hover:bg-canvas hover:text-text-primary disabled:bg-transparent disabled:text-slate-400",
        link: "text-primary underline-offset-4 hover:underline",
        glass: "bg-surface/80 backdrop-blur-md text-text-primary border border-border hover:bg-canvas shadow-xs",
      },
      size: {
        default: "h-11 px-4 py-2",
        sm: "h-9 rounded-md px-3 text-xs",
        lg: "h-12 rounded-lg px-8 text-base",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);







const LoadingSpinner = () =>
  React.createElement(
    "svg",
    {
      className: "mr-2 h-4 w-4 animate-spin",
      xmlns: "http://www.w3.org/2000/svg",
      fill: "none",
      viewBox: "0 0 24 24",
      "aria-hidden": "true",
    },
    React.createElement("circle", {
      className: "opacity-25",
      cx: "12",
      cy: "12",
      r: "10",
      stroke: "currentColor",
      strokeWidth: "4",
    }),
    React.createElement("path", {
      className: "opacity-75",
      fill: "currentColor",
      d: "M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z",
    })
  );

const Button = React.forwardRef(
  ({ className, variant, size, asChild = false, loading = false, loadingText, disabled, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    const isDisabled = Boolean(disabled || loading);
    const content = asChild
      ? children
      : React.createElement(
          React.Fragment,
          null,
          loading ? React.createElement(LoadingSpinner) : null,
          loading && loadingText ? loadingText : children
        );
    return (
      React.createElement(Comp, {
        className: cn(buttonVariants({ variant, size, className })),
        ref: ref,
        disabled: isDisabled,
        "aria-busy": loading ? "true" : undefined,
        ...props, __self: this, __source: {fileName: _jsxFileName, lineNumber: 46}},
        content
      )
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
