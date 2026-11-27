"use client";

import React, { useState, useEffect } from "react";
import { cleanNumberString, parseCleanNumber } from "@/lib/numbers";

export interface NumericInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  value: number | string | undefined | null;
  onChangeValue?: (val: number) => void;
  onChangeText?: (val: string) => void;
  allowDecimal?: boolean;
  allowNegative?: boolean;
  min?: number;
  max?: number;
}

export const NumericInput = React.forwardRef<HTMLInputElement, NumericInputProps>(
  (
    {
      value,
      onChangeValue,
      onChangeText,
      allowDecimal = false,
      allowNegative = false,
      min,
      max,
      className,
      placeholder,
      onBlur,
      ...rest
    },
    ref
  ) => {
    // Keep local string state to allow natural typing without cursor jumping
    const [displayVal, setDisplayVal] = useState<string>(() => {
      if (value === undefined || value === null) return "";
      return cleanNumberString(value, allowDecimal, allowNegative);
    });

    useEffect(() => {
      const incoming =
        value === undefined || value === null
          ? ""
          : cleanNumberString(value, allowDecimal, allowNegative);
      
      const inNum = parseCleanNumber(incoming, 0, allowDecimal);
      const curNum = parseCleanNumber(displayVal, 0, allowDecimal);

      if (incoming !== displayVal && inNum !== curNum) {
        setDisplayVal(incoming);
      }
    }, [value, allowDecimal, allowNegative]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value;
      const cleaned = cleanNumberString(raw, allowDecimal, allowNegative);
      setDisplayVal(cleaned);
      onChangeText?.(cleaned);

      if (cleaned === "" || cleaned === "-" || cleaned === ".") {
        onChangeValue?.(0);
        return;
      }

      let num = parseCleanNumber(cleaned, 0, allowDecimal);
      if (max !== undefined && num > max) num = max;
      onChangeValue?.(num);
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      if (displayVal !== "") {
        let num = parseCleanNumber(displayVal, 0, allowDecimal);
        if (min !== undefined && num < min) num = min;
        if (max !== undefined && num > max) num = max;
        const normalized = String(num);
        setDisplayVal(normalized);
        onChangeValue?.(num);
        onChangeText?.(normalized);
      }
      onBlur?.(e);
    };

    return (
      <input
        ref={ref}
        type="text"
        inputMode={allowDecimal ? "decimal" : "numeric"}
        dir="ltr"
        value={displayVal}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={placeholder}
        className={className}
        {...rest}
      />
    );
  }
);

NumericInput.displayName = "NumericInput";

