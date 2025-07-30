import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { CheckSquare } from "lucide-react";

interface AgendaListProps {
  agendaItems: string[];
  discussedAgendas: Set<number>;
  onToggleAgenda: (index: number) => void;
  meetingSaved: boolean;
}

export const AgendaList = ({
  agendaItems,
  discussedAgendas,
  onToggleAgenda,
  meetingSaved
}: AgendaListProps) => {
  return (
    <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2">
          <div className="bg-amber-100 dark:bg-amber-900/30 p-2 rounded-lg">
            <CheckSquare className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          </div>
          Meeting Agenda
          <Badge variant="secondary" className="ml-auto">
            {discussedAgendas.size} / {agendaItems.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {agendaItems.map((agendaItem, index) => (
          <div 
            key={index}
            className={`flex items-start gap-3 p-3 rounded-lg border transition-all ${
              meetingSaved ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'
            } ${
              discussedAgendas.has(index)
                ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            onClick={() => onToggleAgenda(index)}
          >
            <div className="flex items-center mt-0.5">
              <Checkbox 
                checked={discussedAgendas.has(index)}
                onChange={() => onToggleAgenda(index)}
                className="mr-1"
              />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {index + 1}.
                </span>
                <Badge 
                  variant={discussedAgendas.has(index) ? "default" : "secondary"}
                  className={`text-xs ${discussedAgendas.has(index) ? "bg-green-600 text-white" : ""}`}
                >
                  {discussedAgendas.has(index) ? "Discussed" : "Pending"}
                </Badge>
              </div>
              <p className={`text-sm ${
                discussedAgendas.has(index) 
                  ? 'text-slate-900 dark:text-slate-100 font-medium' 
                  : 'text-slate-700 dark:text-slate-300'
              }`}>
                {agendaItem}
              </p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}; 