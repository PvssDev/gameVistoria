import {
  Accessibility,
  Building2,
  Cpu,
  Droplets,
  Layers,
  ShieldAlert,
} from "lucide-react";

export const GROUP_THEME: Record<
  string,
  {
    badge: string;
    border: string;
    activeBg: string;
    iconColor: string;
    accent: string;
  }
> = {
  "Estrutura Física": {
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    border: "hover:border-amber-400/60",
    activeBg: "bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/40",
    iconColor: "text-amber-400",
    accent: "bg-amber-400",
  },
  Acessibilidade: {
    badge: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    border: "hover:border-sky-400/60",
    activeBg: "bg-sky-500/15 border-sky-400 ring-1 ring-sky-400/40",
    iconColor: "text-sky-400",
    accent: "bg-sky-400",
  },
  "Sistemas Técnicos": {
    badge: "bg-violet-500/15 text-violet-300 border-violet-500/30",
    border: "hover:border-violet-400/60",
    activeBg: "bg-violet-500/15 border-violet-400 ring-1 ring-violet-400/40",
    iconColor: "text-violet-400",
    accent: "bg-violet-400",
  },
  Saneamento: {
    badge: "bg-teal-500/15 text-teal-300 border-teal-500/30",
    border: "hover:border-teal-400/60",
    activeBg: "bg-teal-500/15 border-teal-400 ring-1 ring-teal-400/40",
    iconColor: "text-teal-400",
    accent: "bg-teal-400",
  },
  "Segurança Operacional": {
    badge: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    border: "hover:border-rose-400/60",
    activeBg: "bg-rose-500/15 border-rose-400 ring-1 ring-rose-400/40",
    iconColor: "text-rose-400",
    accent: "bg-rose-400",
  },
  Outros: {
    badge: "bg-slate-500/20 text-slate-300 border-slate-500/30",
    border: "hover:border-slate-400/60",
    activeBg: "bg-slate-500/20 border-slate-300 ring-1 ring-slate-300/40",
    iconColor: "text-slate-300",
    accent: "bg-slate-400",
  },
};

export function GroupIcon({
  iconName,
  className = "w-5 h-5",
}: {
  iconName?: string;
  className?: string;
}) {
  switch (iconName) {
    case "Building2":
      return <Building2 className={className} />;
    case "Accessibility":
      return <Accessibility className={className} />;
    case "Cpu":
      return <Cpu className={className} />;
    case "Droplets":
      return <Droplets className={className} />;
    case "ShieldAlert":
      return <ShieldAlert className={className} />;
    default:
      return <Layers className={className} />;
  }
}
