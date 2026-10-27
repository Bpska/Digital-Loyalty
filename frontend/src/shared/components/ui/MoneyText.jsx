import React from "react";
import { cn } from "@/lib/utils";

/**
 * MoneyText formats monetary figures strictly according to the Indian Rupee system
 * with OpenType tabular numerals (tnum) to maintain vertical alignment in tables.
 */
export function MoneyText({
  amount = 0,
  showSign = false,
  colorSign = false,
  fractionDigits = 2,
  className,
  ...props
}) {
  const num = typeof amount === "number" ? amount : Number(amount) || 0;
  const isNegative = num < 0;
  const isPositive = num > 0;

  const formatted = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(Math.abs(num));

  let signPrefix = "";
  if (showSign) {
    if (isNegative) signPrefix = "- ";
    else if (isPositive) signPrefix = "+ ";
  } else if (isNegative) {
    signPrefix = "- ";
  }

  const textColor = colorSign
    ? isNegative
      ? "text-destructive"
      : isPositive
      ? "text-emerald-600 dark:text-emerald-400"
      : "text-foreground"
    : "";

  return (
    <span
      className={cn(
        "font-mono tabular-nums font-semibold tracking-tight inline-block",
        textColor,
        className
      )}
      {...props}
    >
      {signPrefix}{formatted}
    </span>
  );
}

export default MoneyText;
