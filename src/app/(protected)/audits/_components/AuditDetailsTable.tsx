import React, { useCallback, memo, useState, useEffect } from "react";
import { Table, TableBody, TableCell, TableHead, TableRow, TableContainer, TextField, Button, Autocomplete, Tooltip, Box } from "@mui/material";
import Paper from "@mui/material/Paper";
import { formatDateForInput, isInvalidDate, getHelperText, isDateValidAndDue } from "@/utils/auditUtils"; 
import { useAuth } from "@/context/auth-context"; 

const AUDIT_COLUMNS = [
  "1ST INTERNAL AUDIT",
  "1ST SURVEILLANCE AUDIT",
  "2ND INTERNAL AUDIT",
  "2ND SURVEILLANCE AUDIT",
  "3RD INTERNAL AUDIT",
  "RE-CERTIFICATION AUDIT",
];

// Memoized DatePickerCell component (for date ranges)
const DatePickerCell = memo(({ 
  audit, 
  index, 
  onInputChange, 
  fieldFrom,
  fieldTo,
  label,
  readOnly = false,
  programStatus = "Draft",
}: { 
  audit: any; 
  index: number; 
  onInputChange: (index: number, field: string, value: string) => void;
  fieldFrom: string;
  fieldTo: string;
  label: string;
  readOnly?: boolean;
  programStatus?: string;
}) => {
  const safeAudit = audit || {};
  return (
    <TableCell align="center" sx={{ minWidth: 200 }}>
      <TextField
        type="date"
        label={`${label} From`}
        value={formatDateForInput(safeAudit[fieldFrom] || "")}
        onChange={(e) => onInputChange(index, fieldFrom, e.target.value)}
        InputProps={{ sx: { borderRadius: "8px" } }}
        size="small"
        variant="outlined"
        disabled={readOnly || programStatus !== "Draft"}
        fullWidth
        sx={{ mb: 1 }}
        error={isInvalidDate(safeAudit[fieldFrom] || "")}
        helperText={getHelperText(safeAudit[fieldFrom] || "")}
      />
      <TextField
        type="date"
        label={`${label} To`}
        value={formatDateForInput(safeAudit[fieldTo] || "")}
        onChange={(e) => onInputChange(index, fieldTo, e.target.value)}
        InputProps={{ sx: { borderRadius: "8px" } }}
        size="small"
        variant="outlined"
        disabled={readOnly || programStatus !== "Draft"}
        fullWidth
        error={isInvalidDate(safeAudit[fieldTo] || "")}
        helperText={getHelperText(safeAudit[fieldTo] || "")}
      />
    </TableCell>
  );
});

DatePickerCell.displayName = "DatePickerCell";

// Memoized AuditCell component for the "Open" button
const AuditCell = memo(({ 
  index, 
  onOpenAuditDetails, 
  auditHeader,
  readOnly = false,
}: { 
  index: number; 
  onOpenAuditDetails: (index: number, auditHeader: string) => void; 
  auditHeader: string;
  readOnly?: boolean;
}) => (
  <TableCell align="center" sx={{ minWidth: 200 }}>
    <Button
      variant="contained"
      onClick={() => onOpenAuditDetails(index, auditHeader)}
      sx={{
        bgcolor: "#1A73E8",
        color: "white",
        textTransform: "none",
        "&:hover": { bgcolor: "#1557B0" },
        "&:disabled": { bgcolor: "#B0BEC5" },
      }}
      disabled={readOnly}
    >
      Open
    </Button>
  </TableCell>
));

AuditCell.displayName = "AuditCell";

// Memoized AppointmentCell for single date and selection
const AppointmentCell = memo(({ 
  audit, 
  index, 
  onInputChange, 
  fieldDate,
  fieldId,
  labelDate,
  labelId,
  users,
  onIdsChange,
  readOnly = false,
  programStatus = "Draft",
  multiple = false,
}: { 
  audit: any; 
  index: number; 
  onInputChange: (index: number, field: string, value: string) => void;
  fieldDate: string;
  fieldId: string;
  labelDate: string;
  labelId: string;
  users: { id: string; label: string }[];
  onIdsChange: (ids: string[]) => void;
  readOnly?: boolean;
  programStatus?: string;
  multiple?: boolean;
}) => {
  const safeAudit = audit || {};
  const safeUsers = Array.isArray(users) ? users : []; // Ensure users is always an array
  const fieldIdValue = safeAudit[fieldId] || (multiple ? [] : ""); // Default to empty array for multiple, empty string for single

  return (
    <TableCell align="center" sx={{ minWidth: 200 }}>
      <Tooltip
        title={
          !safeAudit[fieldDate]
            ? "Set appointment date first"
            : !isDateValidAndDue(safeAudit[fieldDate])
            ? "Appointment date is not due yet"
            : ""
        }
      >
        <Box>
          <TextField
            type="date"
            label={labelDate}
            value={formatDateForInput(safeAudit[fieldDate] || "")}
            onChange={(e) => onInputChange(index, fieldDate, e.target.value)}
            InputProps={{ sx: { borderRadius: "8px" } }}
            size="small"
            variant="outlined"
            disabled={readOnly || programStatus !== "Draft"}
            fullWidth
            sx={{ mb: 1 }}
            error={isInvalidDate(safeAudit[fieldDate] || "")}
            helperText={getHelperText(safeAudit[fieldDate] || "")}
          />
        </Box>
      </Tooltip>
      <Tooltip
        title={
          !safeAudit[fieldDate]
            ? "Set appointment date first"
            : !isDateValidAndDue(safeAudit[fieldDate])
            ? "Appointment date is not due yet"
            : ""
        }
      >
        <Box>
          <Autocomplete
            options={safeUsers}
            getOptionLabel={(option) => (option && option.label) || ""}
            value={
              multiple
                ? Array.isArray(fieldIdValue)
                  ? fieldIdValue.map((id: string) => safeUsers.find((u) => u.id === id)).filter((u): u is {id: string; label: string} => !!u)
                  : []
                : safeUsers.find((u) => u.id === fieldIdValue) || null
            }
            onChange={(_e, value) => {
              if (Array.isArray(value)) {
                onIdsChange(value.filter((v): v is {id: string; label: string} => !!v && typeof v.id === 'string' && typeof v.label === 'string').map((v) => v.id || ""));
              } else {
                onIdsChange([value ? value.id : ""]);
              }
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                size="small"
                variant="outlined"
                placeholder={`Select ${labelId}`}
                InputProps={{ sx: { borderRadius: "8px" } }}
              />
            )}
            disabled={readOnly || programStatus !== "Draft" || !isDateValidAndDue(safeAudit[fieldDate] || "")}
            sx={{ mt: 1 }}
            multiple={multiple}
          />
        </Box>
      </Tooltip>
    </TableCell>
  );
});

AppointmentCell.displayName = "AppointmentCell";

interface AuditDetailsTableProps {
  audits: any[];
  onInputChange: (index: number, field: string, value: string) => void;
  onOpenAuditDetails: (index: number, auditHeader: string) => void;
  onTeamLeaderIdsChange: (ids: string[]) => void;
  onTeamMemberIdsChange: (ids: string[]) => void;
  readOnly?: boolean;
  programStatus?: string;
  users?: { id: string; label: string }[]; // Optional prop for users
}

export default function AuditDetailsTable({
  audits = [],
  onInputChange,
  onOpenAuditDetails,
  onTeamLeaderIdsChange,
  onTeamMemberIdsChange,
  readOnly = false,
  programStatus = "Draft",
  users: propUsers = [], // Default to empty array if not provided
}: AuditDetailsTableProps) {
  // Only use users from props
  const [users] = useState<{ id: string; label: string }[]>(propUsers);

  const renderAuditCell = useCallback((index: number) => (
    <AuditCell
      key={index}
      index={index}
      onOpenAuditDetails={onOpenAuditDetails}
      auditHeader={AUDIT_COLUMNS[index]}
      readOnly={readOnly}
    />
  ), [onOpenAuditDetails, readOnly]);

  const renderDateCell = useCallback((index: number, fieldFrom: string, fieldTo: string, label: string) => (
    <DatePickerCell
      key={index}
      audit={audits[index] || {}}
      index={index}
      onInputChange={onInputChange}
      fieldFrom={fieldFrom}
      fieldTo={fieldTo}
      label={label}
      readOnly={readOnly}
      programStatus={programStatus}
    />
  ), [audits, onInputChange, readOnly, programStatus]);

  const renderTeamLeaderCell = useCallback((index: number) => (
    <AppointmentCell
      key={index}
      audit={audits[index] || {}}
      index={index}
      onInputChange={onInputChange}
      fieldDate="teamLeaderDate"
      fieldId="teamLeaderId"
      labelDate="Team Leader Appointment Date"
      labelId="Team Leader"
      users={users}
      onIdsChange={onTeamLeaderIdsChange}
      readOnly={readOnly}
      programStatus={programStatus}
      multiple={false}
    />
  ), [audits, onInputChange, onTeamLeaderIdsChange, users, readOnly, programStatus]);

  const renderTeamMembersCell = useCallback((index: number) => (
    <AppointmentCell
      key={index}
      audit={audits[index] || {}}
      index={index}
      onInputChange={onInputChange}
      fieldDate="teamMembersDate"
      fieldId="teamMemberIds"
      labelDate="Team Members Appointment Date"
      labelId="Team Members"
      users={users}
      onIdsChange={onTeamMemberIdsChange}
      readOnly={readOnly}
      programStatus={programStatus}
      multiple={true}
    />
  ), [audits, onInputChange, onTeamMemberIdsChange, users, readOnly, programStatus]);

  return (
    <TableContainer component={Paper} sx={{ boxShadow: "none" }}>
      <Table sx={{ minWidth: 650 }} aria-label="audit details table">
        <TableHead>
          <TableRow>
            <TableCell sx={{ bgcolor: "#F5F7FA", fontWeight: 600, color: "#1A73E8", minWidth: 200 }}>
              Audit
            </TableCell>
            {AUDIT_COLUMNS.map((header, index) => (
              <TableCell
                key={header}
                align="center"
                sx={{ bgcolor: "#F5F7FA", fontWeight: 600, color: "#1A73E8", minWidth: 200 }}
              >
                {header}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell sx={{ bgcolor: "#F5F7FA", fontWeight: 600 }}>OBJECTIVE(S), SCOPE, CRITERIA AND METHODS</TableCell>
            {AUDIT_COLUMNS.map((_, index) => renderAuditCell(index))}
          </TableRow>
          <TableRow>
            <TableCell sx={{ bgcolor: "#F5F7FA", fontWeight: 600 }}>AUDIT DATE(S)</TableCell>
            {AUDIT_COLUMNS.map((_, index) => renderDateCell(index, "auditDateFrom", "auditDateTo", "Audit Date"))}
          </TableRow>
          <TableRow>
            <TableCell sx={{ bgcolor: "#F5F7FA", fontWeight: 600 }}>APPOINTMENT OF TEAM LEADER(S)</TableCell>
            {AUDIT_COLUMNS.map((_, index) => renderTeamLeaderCell(index))}
          </TableRow>
          <TableRow>
            <TableCell sx={{ bgcolor: "#F5F7FA", fontWeight: 600 }}>APPOINTMENT OF TEAM MEMBERS</TableCell>
            {AUDIT_COLUMNS.map((_, index) => renderTeamMembersCell(index))}
          </TableRow>
          <TableRow>
            <TableCell sx={{ bgcolor: "#F5F7FA", fontWeight: 600 }}>FOLLOW UP DATE(S)</TableCell>
            {AUDIT_COLUMNS.map((_, index) => renderDateCell(index, "followUpDateFrom", "followUpDateTo", "Follow-up Date"))}
          </TableRow>
          <TableRow>
            <TableCell sx={{ bgcolor: "#F5F7FA", fontWeight: 600 }}>MANAGEMENT REVIEW DATE(S)</TableCell>
            {AUDIT_COLUMNS.map((_, index) => renderDateCell(index, "managementReviewDateFrom", "managementReviewDateTo", "Management Review Date"))}
          </TableRow>
        </TableBody>
      </Table>
    </TableContainer>
  );
}