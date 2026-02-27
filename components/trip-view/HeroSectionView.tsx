"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { MapPin, Calendar, ChevronDown } from "lucide-react";
import { useTranslation } from "@/lib/i18n/context";

function useCountdown(target: Date) {
  const calc = () => {
    const diff = target.getTime() - Date.now();
    if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    return {
      days: Math.floor(diff / 86400000),
      hours: Math.floor((diff % 86400000) / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      seconds: Math.floor((diff % 60000) / 1000),
    };
  };
  const [time, setTime] = useState(calc);
  useEffect(() => {
    const id = setInterval(() => setTime(calc), 1000);
    return () => clearInterval(id);
  }, []);
  return time;
}

function formatDateRange(startDate: string | null, endDate: string | null, locale: string): string {
  if (!startDate) return "";
  const dateLocale = locale === "pt-BR" ? "pt-BR" : "en-US";
  const fmt = (d: string) => {
    const date = new Date(d + "T00:00:00");
    return date.toLocaleDateString(dateLocale, {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };
  if (!endDate || startDate === endDate) return fmt(startDate);
  const start = new Date(startDate + "T00:00:00");
  const end = new Date(endDate + "T00:00:00");
  if (start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()) {
    return `${start.toLocaleDateString(dateLocale, { month: "long" })} ${start.getDate()} – ${end.getDate()}, ${start.getFullYear()}`;
  }
  return `${fmt(startDate)} – ${fmt(endDate)}`;
}

interface HeroSectionViewProps {
  title: string;
  destination: string;
  startDate: string | null;
  endDate: string | null;
  coverImageUrl: string | null;
}

export default function HeroSectionView({
  title,
  destination,
  startDate,
  endDate,
  coverImageUrl,
}: HeroSectionViewProps) {
  const { t, locale } = useTranslation();
  const tripDate = startDate ? new Date(startDate + "T00:00:00") : null;
  const countdown = useCountdown(tripDate ?? new Date());
  const isFuture = tripDate ? tripDate.getTime() > Date.now() : false;

  const scrollToSchedule = () => {
    document.getElementById("schedule")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        {coverImageUrl ? (
          <Image
            src={coverImageUrl}
            alt={`${destination} cover`}
            fill
            className="object-cover"
            priority
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-ocean-deep via-ocean to-palm" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-foreground/60 via-foreground/40 to-foreground/70" />
      </div>

      {/* Content */}
      <div className="relative z-10 text-center px-4 py-20 max-w-3xl mx-auto">
        <div
          className="flex items-center justify-center gap-2 mb-6 opacity-0 animate-fade-in-up"
          style={{ animationDelay: "0.1s" }}
        >
          <MapPin className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium tracking-widest uppercase text-primary-foreground/80 font-body">
            {destination}
          </span>
        </div>

        <h1
          className="text-5xl md:text-7xl font-display font-bold text-primary-foreground mb-4 opacity-0 animate-fade-in-up"
          style={{ animationDelay: "0.2s" }}
        >
          {title}
        </h1>

        {startDate && (
          <div
            className="flex items-center justify-center gap-2 text-primary-foreground/60 font-body text-sm mb-10 opacity-0 animate-fade-in-up"
            style={{ animationDelay: "0.35s" }}
          >
            <Calendar className="w-4 h-4" />
            <span>{formatDateRange(startDate, endDate, locale)}</span>
          </div>
        )}

        {/* Countdown */}
        {isFuture && (
          <div
            className="grid grid-cols-4 gap-3 md:gap-6 max-w-md mx-auto mb-12 opacity-0 animate-fade-in-up"
            style={{ animationDelay: "0.4s" }}
          >
            {[
              { value: countdown.days, label: t("tripView.countdown.days") },
              { value: countdown.hours, label: t("tripView.countdown.hours") },
              { value: countdown.minutes, label: t("tripView.countdown.min") },
              { value: countdown.seconds, label: t("tripView.countdown.sec") },
            ].map((item) => (
              <div
                key={item.label}
                className="bg-primary-foreground/10 backdrop-blur-md rounded-xl p-3 md:p-4 border border-primary-foreground/10"
              >
                <div className="text-3xl md:text-4xl font-display font-bold text-primary-foreground animate-count-pulse">
                  {String(item.value).padStart(2, "0")}
                </div>
                <div className="text-xs uppercase tracking-wider text-primary-foreground/60 font-body mt-1">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* CTA */}
        <button
          onClick={scrollToSchedule}
          className="inline-flex items-center gap-2 bg-primary hover:bg-ocean-deep text-primary-foreground font-body font-semibold px-8 py-3.5 rounded-full transition-all hover:shadow-lg hover:shadow-primary/30 opacity-0 animate-fade-in-up"
          style={{ animationDelay: "0.5s" }}
        >
          {t("tripView.viewSchedule")}
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
