"use client";

import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";

interface DateRangePickerProps {
  startDate: string | null;
  endDate: string | null;
  onRangeChange: (range: { start_date: string | null; end_date: string | null }) => void;
  startLabel?: string;
  endLabel?: string;
  className?: string;
}

export function DateRangePicker({
  startDate,
  endDate,
  onRangeChange,
  startLabel = "Start",
  endLabel = "End",
  className,
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);

  const selected: DateRange | undefined =
    startDate || endDate
      ? {
          from: startDate ? new Date(startDate + "T00:00:00") : undefined,
          to: endDate ? new Date(endDate + "T00:00:00") : undefined,
        }
      : undefined;

  const handleSelect = (range: DateRange | undefined) => {
    const start = range?.from ? format(range.from, "yyyy-MM-dd") : null;
    const end = range?.to ? format(range.to, "yyyy-MM-dd") : null;
    onRangeChange({ start_date: start, end_date: end });
  };

  const displayText = () => {
    if (startDate && endDate) {
      return `${format(new Date(startDate + "T00:00:00"), "MMM d")} – ${format(new Date(endDate + "T00:00:00"), "MMM d, yyyy")}`;
    }
    if (startDate) {
      return format(new Date(startDate + "T00:00:00"), "MMM d, yyyy");
    }
    return `${startLabel} – ${endLabel}`;
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "w-full justify-start text-left font-body text-sm h-10",
            !startDate && "text-muted-foreground",
            className
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
          {displayText()}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="range"
          selected={selected}
          onSelect={handleSelect}
          numberOfMonths={2}
          defaultMonth={selected?.from}
        />
      </PopoverContent>
    </Popover>
  );
}
