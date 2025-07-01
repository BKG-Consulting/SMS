"use client";

import { useState } from "react";
import { CheckCircle, Target, Search, BookOpen, Wrench } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";

interface PlanReferencePanelProps {
  objectives?: string[];
  scope?: string[];
  criteria?: string[];
  methods?: string[];
}

function PlanReferencePanel({ objectives, scope, criteria, methods }: PlanReferencePanelProps) {
  const [isObjectivesOpen, setIsObjectivesOpen] = useState(true);
  const [isScopeOpen, setIsScopeOpen] = useState(true);
  const [isCriteriaOpen, setIsCriteriaOpen] = useState(true);
  const [isMethodsOpen, setIsMethodsOpen] = useState(true);

  const renderList = (items: string[] | undefined, section: string) => (
    <ul
      className="list-disc list-inside text-gray-600 text-sm space-y-2 pl-4"
      role="list"
      aria-label={`${section} list`}
    >
      {items && items.length > 0 ? (
        items.map((item, i) => (
          <li key={i} className="leading-relaxed">
            {item}
          </li>
        ))
      ) : (
        <li className="italic text-gray-400">No {section.toLowerCase()} defined</li>
      )}
    </ul>
  );

  return (
    <div className="bg-white rounded-2xl shadow-sm p-8 border border-gray-100 mb-12 max-w-5xl mx-auto">
      <h2 className="text-2xl font-semibold text-gray-800 mb-6 flex items-center gap-2">
        <BookOpen className="h-6 w-6 text-indigo-600" />
        Audit Plan Reference
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Objectives Section */}
        <Collapsible
          open={isObjectivesOpen}
          onOpenChange={setIsObjectivesOpen}
          className="bg-gray-50 rounded-lg p-4 transition-all"
        >
          <CollapsibleTrigger asChild>
            <Button
              variant="ghost"
              className="w-full flex items-center justify-between text-left font-medium text-gray-700 hover:bg-gray-100 p-2"
              aria-label={isObjectivesOpen ? "Collapse objectives" : "Expand objectives"}
            >
              <span className="flex items-center gap-2">
                <Target className="h-5 w-5 text-indigo-500" />
                Objectives
              </span>
              <span className="text-sm text-gray-400">
                {objectives && objectives.length > 0 ? `${objectives.length} items` : "None"}
              </span>
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-3">
            {renderList(objectives, "Objectives")}
          </CollapsibleContent>
        </Collapsible>

        {/* Scope Section */}
        <Collapsible
          open={isScopeOpen}
          onOpenChange={setIsScopeOpen}
          className="bg-gray-50 rounded-lg p-4 transition-all"
        >
          <CollapsibleTrigger asChild>
            <Button
              variant="ghost"
              className="w-full flex items-center justify-between text-left font-medium text-gray-700 hover:bg-gray-100 p-2"
              aria-label={isScopeOpen ? "Collapse scope" : "Expand scope"}
            >
              <span className="flex items-center gap-2">
                <Search className="h-5 w-5 text-indigo-500" />
                Scope
              </span>
              <span className="text-sm text-gray-400">
                {scope && scope.length > 0 ? `${scope.length} items` : "None"}
              </span>
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-3">
            {renderList(scope, "Scope")}
          </CollapsibleContent>
        </Collapsible>

        {/* Criteria Section */}
        <Collapsible
          open={isCriteriaOpen}
          onOpenChange={setIsCriteriaOpen}
          className="bg-gray-50 rounded-lg p-4 transition-all"
        >
          <CollapsibleTrigger asChild>
            <Button
              variant="ghost"
              className="w-full flex items-center justify-between text-left font-medium text-gray-700 hover:bg-gray-100 p-2"
              aria-label={isCriteriaOpen ? "Collapse criteria" : "Expand criteria"}
            >
              <span className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-indigo-500" />
                Criteria
              </span>
              <span className="text-sm text-gray-400">
                {criteria && criteria.length > 0 ? `${criteria.length} items` : "None"}
              </span>
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-3">
            {renderList(criteria, "Criteria")}
          </CollapsibleContent>
        </Collapsible>

        {/* Methods Section */}
        <Collapsible
          open={isMethodsOpen}
          onOpenChange={setIsMethodsOpen}
          className="bg-gray-50 rounded-lg p-4 transition-all"
        >
          <CollapsibleTrigger asChild>
            <Button
              variant="ghost"
              className="w-full flex items-center justify-between text-left font-medium text-gray-700 hover:bg-gray-100 p-2"
              aria-label={isMethodsOpen ? "Collapse methods" : "Expand methods"}
            >
              <span className="flex items-center gap-2">
                <Wrench className="h-5 w-5 text-indigo-500" />
                Methods
              </span>
              <span className="text-sm text-gray-400">
                {methods && methods.length > 0 ? `${methods.length} items` : "None"}
              </span>
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-3">
            {renderList(methods, "Methods")}
          </CollapsibleContent>
        </Collapsible>
      </div>
    </div>
  );
}

export default PlanReferencePanel;