"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { auditProgramService, UpdateAuditData } from "@/api/auditProgramService";
import { Calendar as CalendarIcon, Save, Loader2 } from "lucide-react";
import { DateRange } from "react-day-picker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format, parseISO } from 'date-fns';
import { useAuditStore } from "@/store/auditStore";

interface DateSchedulingProps {
  audit: any;
  onUpdate: () => Promise<void>;
  canEdit: boolean;
}

export default function DateScheduling({ audit, onUpdate, canEdit }: DateSchedulingProps) {
  const [auditDates, setAuditDates] = useState<DateRange | undefined>();
  const [followUpDates, setFollowUpDates] = useState<DateRange | undefined>();
  const [managementReviewDates, setManagementReviewDates] = useState<DateRange | undefined>();
  const [isSaving, setIsSaving] = useState(false);
  const { setCurrentAudit } = useAuditStore();

  useEffect(() => {
    setAuditDates({
        from: audit.auditDateFrom ? parseISO(audit.auditDateFrom) : undefined,
        to: audit.auditDateTo ? parseISO(audit.auditDateTo) : undefined,
    });
    setFollowUpDates({
        from: audit.followUpDateFrom ? parseISO(audit.followUpDateFrom) : undefined,
        to: audit.followUpDateTo ? parseISO(audit.followUpDateTo) : undefined,
    });
    setManagementReviewDates({
        from: audit.managementReviewDateFrom ? parseISO(audit.managementReviewDateFrom) : undefined,
        to: audit.managementReviewDateTo ? parseISO(audit.managementReviewDateTo) : undefined,
    });
  }, [audit]);

  const handleSave = async () => {
    try {
      setIsSaving(true);
      const updateData: UpdateAuditData = {
        auditDateFrom: auditDates?.from?.toISOString(),
        auditDateTo: auditDates?.to?.toISOString(),
        followUpDateFrom: followUpDates?.from?.toISOString(),
        followUpDateTo: followUpDates?.to?.toISOString(),
        managementReviewDateFrom: managementReviewDates?.from?.toISOString(),
        managementReviewDateTo: managementReviewDates?.to?.toISOString(),
      };
      const response = await auditProgramService.updateAudit(audit.id, updateData);
      toast.success("Audit schedule updated successfully!");
      setCurrentAudit(response.audit);
    } catch (error: any) {
        toast.error(error.response?.data?.message || "Failed to save schedule.");
    } finally {
        setIsSaving(false);
    }
  };

  const DateRangePicker = ({
    title,
    date,
    setDate,
    currentValue,
  }: {
    title: string;
    date: DateRange | undefined;
    setDate: (date: DateRange | undefined) => void;
    currentValue?: DateRange | undefined;
  }) => (
    <div className="space-y-2">
      <h4 className="font-medium text-sm">{title}</h4>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            id="date"
            variant={"outline"}
            className="w-full justify-start text-left font-normal"
            disabled={!canEdit}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {date?.from ? (
              date.to ? (
                <>
                  {format(date.from, "LLL dd, y")} -{" "}
                  {format(date.to, "LLL dd, y")}
                </>
              ) : (
                format(date.from, "LLL dd, y")
              )
            ) : (
              <span>Pick a date range</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            initialFocus
            mode="range"
            defaultMonth={date?.from}
            selected={date}
            onSelect={setDate}
            numberOfMonths={2}
            modifiers={{
              current: currentValue?.from && currentValue?.to
                ? { from: currentValue.from, to: currentValue.to }
                : undefined,
            }}
            modifiersClassNames={{
              current: "ring-2 ring-blue-400 ring-offset-2",
            }}
          />
        </PopoverContent>
      </Popover>
      {currentValue?.from && (
        <div className="text-xs text-gray-500 mt-1">
          <span className="font-semibold">Current:</span>{" "}
          {currentValue.to
            ? `${format(currentValue.from, "LLL dd, y")} - ${format(currentValue.to, "LLL dd, y")}`
            : format(currentValue.from, "LLL dd, y")}
        </div>
      )}
    </div>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Audit Schedule</CardTitle>
        <CardDescription>
          Set the dates for the audit execution, follow-up, and management review.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <DateRangePicker title="Audit Execution Dates" date={auditDates} setDate={setAuditDates} currentValue={{ from: audit.auditDateFrom ? parseISO(audit.auditDateFrom) : undefined, to: audit.auditDateTo ? parseISO(audit.auditDateTo) : undefined }} />
            <DateRangePicker title="Follow-up Dates" date={followUpDates} setDate={setFollowUpDates} currentValue={{ from: audit.followUpDateFrom ? parseISO(audit.followUpDateFrom) : undefined, to: audit.followUpDateTo ? parseISO(audit.followUpDateTo) : undefined }} />
            <DateRangePicker title="Management Review Dates" date={managementReviewDates} setDate={setManagementReviewDates} currentValue={{ from: audit.managementReviewDateFrom ? parseISO(audit.managementReviewDateFrom) : undefined, to: audit.managementReviewDateTo ? parseISO(audit.managementReviewDateTo) : undefined }} />
        </div>
        
        {canEdit && (
          <div className="flex justify-end pt-4">
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving Schedule...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Save Schedule
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
} 