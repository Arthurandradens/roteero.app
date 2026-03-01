import { MapPin, Clock, ExternalLink } from "lucide-react";
import Image from "next/image";

interface Activity {
  time: string;
  title: string;
  location: string;
  description: string;
  mapsQuery: string;
  photoName?: string;
}

interface DaySchedule {
  day: string;
  date: string;
  activities: Activity[];
}

const schedule: DaySchedule[] = [
  {
    day: "Dia 1",
    date: "08 de Agosto (Sábado) – Chegada + Centro de Floripa",
    activities: [
      { time: "09:50", title: "Chegada no aeroporto", location: "Aeroporto Hercílio Luz", description: "Chegada da Carol e do Caio em Floripa.", mapsQuery: "Aeroporto+Hercílio+Luz+Florianópolis" },
      { time: "10:30", title: "Retirada do carro na locadora", location: "Aeroporto", description: "Buscar o carro para a road trip.", mapsQuery: "Locadora+de+Carros+Florianópolis+Aeroporto" },
      { time: "12:00", title: "Almoço no Mercadinho", location: "Centro de Florianópolis", description: "Almoço tradicional no Mercadinho.", mapsQuery: "Mercadinho+Centro+Florianópolis" },
      { time: "13:30", title: "Passeio pelo Centro Histórico", location: "Centro de Florianópolis", description: "Explorar o centro e arredores.", mapsQuery: "Centro+Histórico+Florianópolis" },
      { time: "15:30", title: "Ponte Hercílio Luz", location: "Ponte Hercílio Luz", description: "Fotos no cartão postal da cidade.", mapsQuery: "Ponte+Hercílio+Luz" },
      { time: "16:30", title: "Passeio na Beira-Mar Norte", location: "Beira-Mar Norte", description: "Caminhada com vista para o mar.", mapsQuery: "Beira-Mar+Norte+Florianópolis" },
      { time: "18:00", title: "Supermercado", location: "Florianópolis", description: "Compra de suprimentos para a viagem.", mapsQuery: "Supermercado+Florianópolis" },
      { time: "20:00", title: "Descanso", location: "Hospedagem", description: "Organizar malas para saída cedo no domingo.", mapsQuery: "Florianópolis" },
    ],
  },
  {
    day: "Dia 2",
    date: "09 de Agosto (Domingo) – Rancho Queimado + Aniversário do Caio 🎂",
    activities: [
      { time: "06:00", title: "Saída para Rancho Queimado", location: "Florianópolis", description: "Início da road trip no aniversário do Caio.", mapsQuery: "Rancho+Queimado+SC" },
      { time: "07:30", title: "Café Colonial", location: "Rancho Queimado", description: "Café colonial reforçado.", mapsQuery: "Café+Colonial+Rancho+Queimado" },
      { time: "09:00", title: "Morangão", location: "Rancho Queimado", description: "Parada para fotos.", mapsQuery: "Morangão+Rancho+Queimado" },
      { time: "09:45", title: "Casa do Governador", location: "Rancho Queimado", description: "Visita histórica.", mapsQuery: "Casa+do+Governador+Rancho+Queimado" },
      { time: "10:45", title: "Colha e Pague Morango", location: "Rancho Queimado", description: "Experiência local.", mapsQuery: "Colha+e+Pague+Morango+Rancho+Queimado" },
      { time: "12:30", title: "Almoço na Praça Central", location: "Rancho Queimado", description: "Almoço no centrinho.", mapsQuery: "Praça+Central+Rancho+Queimado" },
      { time: "14:00", title: "Bergkaffe Café", location: "Rancho Queimado", description: "Café da tarde especial.", mapsQuery: "Bergkaffe+Café+Rancho+Queimado" },
      { time: "15:30", title: "Posto Texaco", location: "Rancho Queimado", description: "Parada estratégica.", mapsQuery: "Posto+Texaco+Rancho+Queimado" },
      { time: "16:30", title: "Mirante Serra da Boa Vista", location: "Rancho Queimado", description: "Vista panorâmica da serra.", mapsQuery: "Mirante+Serra+da+Boa+Vista" },
      { time: "18:30", title: "Saída para Urubici", location: "Rancho Queimado", description: "Rumo ao Airbnb.", mapsQuery: "Urubici+SC" },
      { time: "20:15", title: "Check-in no Airbnb", location: "Urubici", description: "Acomodação na serra.", mapsQuery: "Urubici+SC" },
      { time: "21:00", title: "Aniversário do Caio 🎂", location: "Airbnb em Urubici", description: "Comemoração especial com bolo no Airbnb.", mapsQuery: "Urubici+SC" },
    ],
  },
  {
    day: "Dia 3",
    date: "10 de Agosto (Segunda) – Urubici Full Day",
    activities: [
      { time: "09:00", title: "Café da manhã", location: "Urubici", description: "Manhã tranquila na serra.", mapsQuery: "Urubici+SC" },
      { time: "10:00", title: "Morro da Igreja", location: "Urubici", description: "Ponto mais alto do sul.", mapsQuery: "Morro+da+Igreja+Urubici" },
      { time: "13:00", title: "Almoço serrano", location: "Urubici", description: "Restaurante típico.", mapsQuery: "Urubici+SC" },
      { time: "14:30", title: "Cascata Véu da Noiva", location: "Urubici", description: "Cachoeira imperdível.", mapsQuery: "Cascata+Véu+da+Noiva+Urubici" },
      { time: "17:30", title: "Pôr do sol na serra", location: "Urubici", description: "Encerramento do dia com vista incrível.", mapsQuery: "Urubici+SC" },
      { time: "20:00", title: "Jantar e noite na serra", location: "Urubici", description: "Noite fria com vinho.", mapsQuery: "Urubici+SC" },
    ],
  },
  {
    day: "Dia 4",
    date: "11 de Agosto (Terça) – Retorno + Jurerê + Santo Antônio",
    activities: [
      { time: "08:30", title: "Café da manhã", location: "Urubici", description: "Última manhã na serra.", mapsQuery: "Urubici+SC" },
      { time: "10:00", title: "Check-out", location: "Urubici", description: "Preparação para retorno.", mapsQuery: "Urubici+SC" },
      { time: "10:30", title: "Saída para Florianópolis", location: "Urubici", description: "Retorno para a ilha.", mapsQuery: "Florianópolis" },
      { time: "13:00", title: "Almoço em casa", location: "Hospedagem", description: "Almoço tranquilo após a viagem.", mapsQuery: "Florianópolis" },
      { time: "15:30", title: "Passeio em Jurerê Internacional", location: "Jurerê Internacional", description: "Caminhada pela orla.", mapsQuery: "Jurerê+Internacional+Florianópolis" },
      { time: "17:45", title: "Pôr do sol em Santo Antônio de Lisboa", location: "Santo Antônio de Lisboa", description: "Um dos melhores pores do sol da ilha.", mapsQuery: "Santo+Antônio+de+Lisboa+Florianópolis" },
    ],
  },
  {
    day: "Dia 5",
    date: "12 de Agosto (Quarta) – Beto Carrero",
    activities: [
      { time: "07:00", title: "Saída para Penha", location: "Florianópolis", description: "Rumo ao Beto Carrero World.", mapsQuery: "Beto+Carrero+World" },
      { time: "08:30", title: "Chegada ao parque", location: "Beto Carrero World", description: "Preparação para o dia.", mapsQuery: "Beto+Carrero+World" },
      { time: "09:00", title: "Aproveitar atrações", location: "Beto Carrero World", description: "Brinquedos e shows.", mapsQuery: "Beto+Carrero+World" },
      { time: "13:00", title: "Almoço no parque", location: "Beto Carrero World", description: "Pausa estratégica.", mapsQuery: "Beto+Carrero+World" },
      { time: "18:00", title: "Saída do parque", location: "Penha", description: "Encerramento do dia.", mapsQuery: "Penha+SC" },
      { time: "19:30", title: "Retorno para Floripa", location: "Florianópolis", description: "Volta para casa.", mapsQuery: "Florianópolis" },
    ],
  },
  {
    day: "Dia 6",
    date: "13 de Agosto (Quinta) – Balneário Camboriú",
    activities: [
      { time: "08:00", title: "Saída para Balneário", location: "Florianópolis", description: "Rumo a BC.", mapsQuery: "Balneário+Camboriú" },
      { time: "09:30", title: "Unipraias", location: "Parque Unipraias", description: "Bondinho com vista panorâmica.", mapsQuery: "Parque+Unipraias+Balneário+Camboriú" },
      { time: "12:30", title: "Almoço em Balneário", location: "Balneário Camboriú", description: "Almoço na cidade.", mapsQuery: "Balneário+Camboriú" },
      { time: "14:00", title: "Passarela da Barra", location: "Passarela da Barra", description: "Passeio pela passarela.", mapsQuery: "Passarela+da+Barra+Balneário+Camboriú" },
      { time: "15:30", title: "Caminhada na orla", location: "Orla de Balneário Camboriú", description: "Passeio pela praia central.", mapsQuery: "Orla+Balneário+Camboriú" },
      { time: "16:30", title: "Roda Gigante", location: "FG Big Wheel", description: "Vista panorâmica da cidade.", mapsQuery: "FG+Big+Wheel+Balneário+Camboriú" },
      { time: "17:30", title: "Rua Torta", location: "Rua Torta", description: "Parada divertida para fotos.", mapsQuery: "Rua+Torta+Balneário+Camboriú" },
      { time: "18:30", title: "Retorno para Floripa", location: "Florianópolis", description: "Volta para a ilha.", mapsQuery: "Florianópolis" },
    ],
  },
  {
    day: "Dia 7",
    date: "14 de Agosto (Sexta) – Natureza + Despedida",
    activities: [
      { time: "09:00", title: "Trilha Lagoinha do Leste ou Praia Mole", location: "Florianópolis", description: "Último dia de natureza.", mapsQuery: "Lagoinha+do+Leste+Florianópolis" },
      { time: "14:30", title: "Almoço especial", location: "Florianópolis", description: "Almoço marcante.", mapsQuery: "Florianópolis" },
      { time: "17:30", title: "Pôr do sol na Lagoa", location: "Lagoa da Conceição", description: "Despedida da ilha.", mapsQuery: "Lagoa+da+Conceição+Florianópolis" },
      { time: "20:00", title: "Jantar de despedida", location: "Florianópolis", description: "Última noite juntos.", mapsQuery: "Florianópolis" },
    ],
  },
  {
    day: "Dia 8",
    date: "15 de Agosto (Sábado) – Volta",
    activities: [
      { time: "08:00", title: "Café da manhã", location: "Hospedagem", description: "Último café na ilha.", mapsQuery: "Florianópolis" },
      { time: "09:00", title: "Saída para o aeroporto", location: "Aeroporto Hercílio Luz", description: "Rumo ao aeroporto.", mapsQuery: "Aeroporto+Hercílio+Luz+Florianópolis" },
      { time: "11:05", title: "Voo de retorno", location: "Aeroporto Hercílio Luz", description: "Até a próxima, Floripa! ✈️", mapsQuery: "Aeroporto+Hercílio+Luz+Florianópolis" },
    ],
  },
];

const ScheduleSection = () => (
  <section id="schedule" className="py-20 md:py-28 bg-sand-light grain-overlay">
    <div className="relative z-10 max-w-4xl mx-auto px-4">
      <h2 className="text-3xl md:text-5xl font-display font-bold text-foreground text-center mb-3">
        Cronograma
      </h2>
      <p className="text-center text-muted-foreground font-body mb-16 max-w-md mx-auto">
        Oito dias de praias, trilhas, serra e momentos inesquecíveis.
      </p>

      {/* Timeline layout */}
      <div className="relative space-y-6 timeline-connector">
        {schedule.map((day, dayIndex) => (
          <div key={day.day} className="relative pl-12 md:pl-14">
            {/* Timeline dot */}
            <div className="absolute left-0 top-5 z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[hsl(var(--ocean)/0.3)] bg-card shadow-sm">
              <span className="font-display text-sm font-bold text-[hsl(var(--ocean))]">
                {dayIndex + 1}
              </span>
            </div>

            {/* Day card */}
            <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden transition-shadow hover:shadow-md">
              <div className="px-6 py-4 bg-gradient-to-r from-[hsl(var(--ocean-light)/0.5)] to-transparent border-b border-border">
                <h3 className="font-display font-bold text-xl text-foreground">{day.day}</h3>
                <p className="text-sm text-muted-foreground font-body mt-0.5">{day.date}</p>
              </div>
              <div className="divide-y divide-border/60">
                {day.activities.map((act) => (
                  <div
                    key={act.time + act.title}
                    className="group flex flex-row items-stretch transition-colors hover:bg-[hsl(var(--ocean-light)/0.2)]"
                  >
                    {act.photoName && (
                      <div className="shrink-0 w-28 relative overflow-hidden bg-muted">
                        <Image
                          src={`/api/places/photo?name=${encodeURIComponent(act.photoName)}&maxWidth=256`}
                          alt={act.title}
                          fill
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div className="flex-1 flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-5 px-6 py-4">
                      {/* Time */}
                      <div className="flex items-center gap-2 shrink-0 min-w-[4.5rem]">
                        <Clock className="w-3.5 h-3.5 text-[hsl(var(--ocean)/0.6)]" />
                        <span className="font-body text-sm font-medium tabular-nums text-muted-foreground">
                          {act.time}
                        </span>
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <h4 className="font-body font-semibold text-foreground leading-snug">
                          {act.title}
                        </h4>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground/80 mt-0.5">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">{act.location}</span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                          {act.description}
                        </p>
                      </div>

                      {/* Maps link */}
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${act.mapsQuery}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-body font-medium text-[hsl(var(--ocean))] opacity-60 transition-opacity group-hover:opacity-100 shrink-0 rounded-full border border-[hsl(var(--ocean)/0.15)] bg-[hsl(var(--ocean-light)/0.3)] px-3 py-1"
                      >
                        Maps <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default ScheduleSection;
