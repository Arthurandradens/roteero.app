"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { MapPin, Calendar, Users, ArrowRight, Loader2 } from "lucide-react";
import { useTranslation } from "@/lib/i18n/context";
import { usePlaceAutocomplete } from "@/hooks/use-place-autocomplete";

interface WizardStep1Props {
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  onChange: (data: Partial<{ destination: string; startDate: string; endDate: string; travelers: number }>) => void;
  onNext: () => void;
}

export default function WizardStep1({ destination, startDate, endDate, travelers, onChange, onNext }: WizardStep1Props) {
  const { t } = useTranslation();
  const canProceed = destination.trim() && startDate && endDate;

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const { suggestions, loading, setSuggestions } = usePlaceAutocomplete(destination);

  useEffect(() => {
    if (suggestions.length > 0) {
      setOpen(true);
      setActiveIndex(-1);
    }
  }, [suggestions]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectSuggestion = useCallback((description: string) => {
    onChange({ destination: description });
    setOpen(false);
    setSuggestions([]);
  }, [onChange, setSuggestions]);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i < suggestions.length - 1 ? i + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i > 0 ? i - 1 : suggestions.length - 1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      selectSuggestion(suggestions[activeIndex].description);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="font-display text-2xl font-bold text-foreground">
          {t("wizard.step1Title")}
        </h2>
        <p className="text-muted-foreground font-body mt-2">
          {t("wizard.step1Subtitle")}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="destination" className="font-body flex items-center gap-2">
          <MapPin className="w-4 h-4 text-primary" />
          {t("wizard.destination")}
        </Label>
        <div ref={containerRef} className="relative">
          <div className="relative">
            <Input
              id="destination"
              value={destination}
              onChange={(e) => onChange({ destination: e.target.value })}
              onFocus={() => suggestions.length > 0 && setOpen(true)}
              onKeyDown={handleKeyDown}
              placeholder={t("wizard.destinationPlaceholder")}
              className="font-body h-12 text-base"
              autoComplete="off"
              role="combobox"
              aria-expanded={open}
              aria-autocomplete="list"
              aria-controls="destination-listbox"
              aria-activedescendant={activeIndex >= 0 ? `destination-option-${activeIndex}` : undefined}
            />
            {loading && (
              <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />
            )}
          </div>
          {open && suggestions.length > 0 && (
            <ul
              id="destination-listbox"
              role="listbox"
              className="absolute z-50 mt-1 w-full rounded-lg border bg-popover shadow-lg overflow-hidden"
            >
              {suggestions.map((s, i) => (
                <li
                  key={s.placeId}
                  id={`destination-option-${i}`}
                  role="option"
                  aria-selected={i === activeIndex}
                  className={`flex items-center gap-2 px-3 py-2.5 cursor-pointer font-body text-sm transition-colors ${
                    i === activeIndex
                      ? "bg-accent text-accent-foreground"
                      : "hover:bg-accent/50"
                  }`}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectSuggestion(s.description);
                  }}
                  onMouseEnter={() => setActiveIndex(i)}
                >
                  <MapPin className="w-4 h-4 text-muted-foreground shrink-0" />
                  {s.description}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="start_date" className="font-body flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            {t("wizard.startDate")}
          </Label>
          <Input
            id="start_date"
            type="date"
            value={startDate}
            onChange={(e) => onChange({ startDate: e.target.value })}
            className="font-body h-12"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end_date" className="font-body flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            {t("wizard.endDate")}
          </Label>
          <Input
            id="end_date"
            type="date"
            value={endDate}
            onChange={(e) => onChange({ endDate: e.target.value })}
            className="font-body h-12"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="travelers" className="font-body flex items-center gap-2">
          <Users className="w-4 h-4 text-primary" />
          {t("wizard.travelers")}
        </Label>
        <Input
          id="travelers"
          type="number"
          min={1}
          max={50}
          value={travelers}
          onChange={(e) => onChange({ travelers: parseInt(e.target.value) || 1 })}
          className="font-body h-12 w-24"
        />
      </div>

      <Button
        onClick={onNext}
        disabled={!canProceed}
        className="w-full h-12 rounded-xl font-body text-base"
      >
        {t("wizard.next")}
        <ArrowRight className="w-4 h-4 ml-2" />
      </Button>
    </div>
  );
}
