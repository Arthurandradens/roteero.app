"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { MapPin, Calendar, ChevronDown, CheckCircle2, Crown } from "lucide-react";

const TRIP_DATE = new Date("2026-08-08T00:00:00");

const participants = [
  { name: "Arthur Nunes", isHost: true },
  { name: "Rodrigo Del Castilo", isHost: true },
  { name: "Carol Maues", isHost: false },
  { name: "Caio Tiago", isHost: false },
  { name: "Rodrigo Queiroz", isHost: false },
  { name: "Gabriel Ecker", isHost: false },
];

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

const HeroSection = () => {
  const countdown = useCountdown(TRIP_DATE);

  const scrollToSchedule = () => {
    document.getElementById("schedule")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background image + gradient overlay */}
      <div className="absolute inset-0">
        <Image src="/hero-beach.jpg" alt="Florianópolis coastline" fill className="object-cover" priority />
        <div className="absolute inset-0 bg-gradient-to-b from-[hsl(210_30%_10%/0.65)] via-[hsl(210_30%_10%/0.45)] to-[hsl(210_30%_10%/0.75)]" />
        {/* Subtle warm tint at bottom */}
        <div className="absolute inset-0 bg-gradient-to-t from-[hsl(var(--ocean-deep)/0.3)] to-transparent" />
      </div>

      {/* Content */}
      <div className="relative z-10 text-center px-4 py-20 max-w-3xl mx-auto">
        {/* Location badge */}
        <div
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 backdrop-blur-md px-4 py-1.5 mb-8 opacity-0 animate-fade-in-up"
          style={{ animationDelay: "0.1s" }}
        >
          <MapPin className="w-3.5 h-3.5 text-[hsl(var(--coral))]" />
          <span className="text-xs font-medium tracking-[0.15em] uppercase text-white/80 font-body">
            Florianópolis, Brasil
          </span>
        </div>

        {/* Title */}
        <h1
          className="text-5xl md:text-7xl font-display font-bold text-white mb-3 opacity-0 animate-fade-in-up [text-shadow:_0_2px_40px_rgba(0,0,0,0.3)]"
          style={{ animationDelay: "0.2s" }}
        >
          Trip Floripa 2026
        </h1>

        {/* Date */}
        <div
          className="flex items-center justify-center gap-2 text-white/50 font-body text-sm mb-12 opacity-0 animate-fade-in-up"
          style={{ animationDelay: "0.35s" }}
        >
          <Calendar className="w-4 h-4" />
          <span>08 de Agosto – 15 de Agosto, 2026</span>
        </div>

        {/* Countdown — glassmorphism cards */}
        <div
          className="grid grid-cols-4 gap-3 md:gap-5 max-w-sm mx-auto mb-14 opacity-0 animate-fade-in-up"
          style={{ animationDelay: "0.4s" }}
        >
          {[
            { value: countdown.days, label: "Dias" },
            { value: countdown.hours, label: "Horas" },
            { value: countdown.minutes, label: "Min" },
            { value: countdown.seconds, label: "Seg" },
          ].map((item) => (
            <div
              key={item.label}
              className="group rounded-2xl border border-white/10 bg-white/[0.07] backdrop-blur-xl p-3 md:p-4 transition-colors hover:bg-white/[0.12]"
            >
              <div className="text-3xl md:text-4xl font-display font-bold text-white tabular-nums animate-count-pulse">
                {String(item.value).padStart(2, "0")}
              </div>
              <div className="text-[10px] uppercase tracking-[0.15em] text-white/40 font-body mt-1.5">
                {item.label}
              </div>
            </div>
          ))}
        </div>

        {/* Participants */}
        <div
          className="flex flex-wrap items-center justify-center gap-2 mb-12 opacity-0 animate-fade-in-up"
          style={{ animationDelay: "0.5s" }}
        >
          {participants.map((p) => (
            <div
              key={p.name}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 backdrop-blur-md border font-body text-sm transition-all duration-200 hover:scale-[1.03] cursor-default ${
                p.isHost
                  ? "bg-[hsl(var(--ocean)/0.25)] border-[hsl(var(--ocean)/0.4)] text-white shadow-lg shadow-[hsl(var(--ocean)/0.15)]"
                  : "bg-white/[0.08] border-white/[0.12] text-white/90"
              }`}
            >
              <span className="font-medium">{p.name}</span>
              {p.isHost && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[hsl(var(--ocean)/0.4)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                  <Crown className="w-3 h-3" />
                  Host
                </span>
              )}
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400/80 shrink-0" aria-hidden />
            </div>
          ))}
          <span className="w-full text-center text-xs text-white/40 font-body mt-3">
            {participants.length} participantes confirmados
          </span>
        </div>

        {/* CTA */}
        <button
          onClick={scrollToSchedule}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.12] backdrop-blur-xl px-8 py-3.5 font-body font-semibold text-white transition-all duration-300 hover:bg-white/[0.2] hover:shadow-lg hover:shadow-white/10 opacity-0 animate-fade-in-up"
          style={{ animationDelay: "0.6s" }}
        >
          Ver Cronograma
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-sand-light to-transparent" />
    </section>
  );
};

export default HeroSection;
