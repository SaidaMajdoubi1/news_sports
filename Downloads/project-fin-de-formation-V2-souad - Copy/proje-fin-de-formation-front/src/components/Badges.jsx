import { cn } from "@/lib/utils";
export function ImportanceBadge({ importance }) {
    return (<span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold", importance === "haute" && "bg-importance-high/15 text-importance-high", importance === "moyenne" && "bg-importance-medium/15 text-importance-medium", importance === "basse" && "bg-importance-low/15 text-importance-low")}>
      {importance}
    </span>);
}
export function SportBadge({ sport }) {
    const colorMap = {
        Football: "bg-sport-football/15 text-sport-football",
        Basketball: "bg-sport-basketball/15 text-sport-basketball",
        Tennis: "bg-sport-tennis/15 text-sport-tennis",
        Rugby: "bg-sport-rugby/15 text-sport-rugby",
        Athlétisme: "bg-sport-athletics/15 text-sport-athletics",
        Natation: "bg-sport-athletics/15 text-sport-athletics",
        Cyclisme: "bg-sport-football/15 text-sport-football",
        
    };
    return (<span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold", colorMap[sport] || "bg-muted text-muted-foreground")}>
      {sport}
    </span>);
}
