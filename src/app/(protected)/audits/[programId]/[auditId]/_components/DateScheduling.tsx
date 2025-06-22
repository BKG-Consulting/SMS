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
      
      await auditProgramService.updateAudit(audit.id, updateData);
      toast.success("Audit schedule updated successfully!");
      await onUpdate();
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
  }: {
    title: string;
    date: DateRange | undefined;
    setDate: (date: DateRange | undefined) => void;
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
          />
        </PopoverContent>
      </Popover>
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
            <DateRangePicker title="Audit Execution Dates" date={auditDates} setDate={setAuditDates} />
            <DateRangePicker title="Follow-up Dates" date={followUpDates} setDate={setFollowUpDates} />
            <DateRangePicker title="Management Review Dates" date={managementReviewDates} setDate={setManagementReviewDates} />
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