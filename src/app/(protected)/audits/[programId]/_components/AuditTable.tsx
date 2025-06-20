"use client";
import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/auth-context";
import {
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TextField,
  Button,
  Autocomplete,
  Tooltip,
  CircularProgress,
  Box,
  TableContainer,
  Paper,
} from "@mui/material";
import AuditRow from "./AuditRow";
import { fetchAllUsers, UserOption } from "@/api/auditService";

// --- Types ---
export interface Audit {
  id?: string;
  auditNo: number;
  type: string | null;
  objectiveScopeCriteriaMethods: string | null;
  auditDateFrom: string | null;
  auditDateTo: string | null;
  teamLeaderAppointmentDate: string | null;
  teamMemberAppointmentDate: string | null;
  followUpDateFrom: string | null;
  followUpDateTo: string | null;
  managementReviewDateFrom: string | null;
  managementReviewDateTo: string | null;
  teamLeaderId?: string | null;
  teamLeader?: { id: string; firstName?: string; lastName?: string; email?: string } | null;
  teamMemberIds?: string[];
  teamMembers?: { user: { id: string; firstName?: string; lastName?: string; email?: string } }[];
  status: string | null;
}

export interface AuditTableProps {
  audits: Audit[];
  programStatus: string;
  onInputChange: (index: number, field: keyof Audit, value: string) => void;
  onOpenAuditDetails: (index: number, label: string) => void;
  setError: (msg: string) => void;
  setSuccess: (msg: string) => void;
  refreshAudits: () => void;
  onTeamLeaderIdsChange: (ids: (string | null | undefined)[]) => void;
  onTeamMemberIdsChange: (ids: (string[] | undefined)[]) => void;
  readOnly?: boolean;
}

// --- Utility functions ---
const formatDateForInput = (date: string | null | undefined): string => (date ? date.slice(0, 10) : "");
const isInvalidDate = (_date?: string | null) => false;
const getHelperText = (_date?: string | null) => "";

const auditHeaders = [
  "1ST INTERNAL AUDIT",
  "1ST SURVEILLANCE AUDIT",
  "2ND INTERNAL AUDIT",
  "2ND SURVEILLANCE AUDIT",
  "3RD INTERNAL AUDIT",
  "RE-CERTIFICATION AUDIT",
];

export default function AuditTable({
  audits,
  programStatus,
  onInputChange,
  onOpenAuditDetails,
  setError,
  setSuccess,
  refreshAudits,
  onTeamLeaderIdsChange,
  onTeamMemberIdsChange,
  readOnly = false,
}: AuditTableProps) {
  const { token } = useAuth();
  const [users, setUsers] = useState<UserOption[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);

  useEffect(() => {
    setLoadingUsers(true);
    fetchAllUsers(token)
      .then(setUsers)
      .catch(() => setError("Failed to load users"))
      .finally(() => setLoadingUsers(false));
  }, [token, setError]);

  // Cell renderers
  const renderAuditCell = useCallback(
    (audit: Audit, index: number) => (
      <TableCell align="center" key={audit.id || index}>
        <Button
          variant={audit.objectiveScopeCriteriaMethods ? "outlined" : "contained"}
          onClick={() => onOpenAuditDetails(index, auditHeaders[index])}
          sx={{ minWidth: 100, textTransform: "none" }}
          disabled={readOnly}
        >
          {audit.objectiveScopeCriteriaMethods ? "Edit" : "Open"}
        </Button>
      </TableCell>
    ),
    [onOpenAuditDetails, readOnly]
  );

  const renderDateCell = useCallback(
    (
      audit: Audit,
      index: number,
      fieldFrom: keyof Audit,
      fieldTo: keyof Audit,
      label: string
    ) => (
      <TableCell align="center" key={audit.id || index}>
        <TextField
          type="date"
          label={`${label} From`}
          value={formatDateForInput(audit[fieldFrom] as string)}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => onInputChange(index, fieldFrom, e.target.value)}
          size="small"
          variant="outlined"
          disabled={readOnly || programStatus !== "DRAFT"}
          sx={{ mb: 1, minWidth: 120 }}
          error={isInvalidDate(audit[fieldFrom] as string)}
          helperText={getHelperText(audit[fieldFrom] as string)}
        />
        <TextField
          type="date"
          label={`${label} To`}
          value={formatDateForInput(audit[fieldTo] as string)}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => onInputChange(index, fieldTo, e.target.value)}
          size="small"
          variant="outlined"
          disabled={readOnly || programStatus !== "DRAFT"}
          sx={{ minWidth: 120 }}
          error={isInvalidDate(audit[fieldTo] as string)}
          helperText={getHelperText(audit[fieldTo] as string)}
        />
      </TableCell>
    ),
    [onInputChange, programStatus, readOnly]
  );

  const renderTeamLeaderCell = useCallback(
    (audit: Audit, index: number) => (
      <TableCell align="center" key={audit.id || index}>
        <Autocomplete
          options={users}
          getOptionLabel={(option: UserOption) => option.label}
          value={
            users.find(
              (u) =>
                u.id === (audit.teamLeaderId || audit.teamLeader?.id)
            ) || null
          }
          onChange={(_e, value) => {
            const newIds = audits.map((a, i) => (i === index ? value?.id || "" : a.teamLeaderId || a.teamLeader?.id || null));
            onTeamLeaderIdsChange(newIds);
          }}
          renderInput={(params) => (
            <TextField
              {...params}
              size="small"
              variant="outlined"
              placeholder="Select Team Leader"
              InputProps={{
                ...params.InputProps,
                endAdornment: (
                  <>
                    {loadingUsers && <CircularProgress size={20} />}
                    {params.InputProps.endAdornment}
                  </>
                ),
              }}
            />
          )}
          disabled={readOnly || programStatus !== "DRAFT"}
          sx={{ mb: 1, minWidth: 180 }}
        />
      </TableCell>
    ),
    [audits, onTeamLeaderIdsChange, users, loadingUsers, programStatus, readOnly]
  );

  const renderTeamMembersCell = useCallback(
    (audit: Audit, index: number) => {
      // Support both teamMemberIds and teamMembers (from backend)
      const memberIds = audit.teamMemberIds || (audit.teamMembers ? audit.teamMembers.map((tm) => tm.user.id) : []);
      return (
        <TableCell align="center" key={audit.id || index}>
          <Autocomplete
            multiple
            options={users}
            getOptionLabel={(option: UserOption) => option.label}
            value={users.filter((u) => memberIds.includes(u.id))}
            onChange={(_e, value) => {
              const newIds = audits.map((a, i) => (i === index ? value.map((v) => v.id) : a.teamMemberIds || (a.teamMembers ? a.teamMembers.map((tm) => tm.user.id) : [])));
              onTeamMemberIdsChange(newIds);
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                size="small"
                variant="outlined"
                placeholder="Select Team Members"
                InputProps={{
                  ...params.InputProps,
                  endAdornment: (
                    <>
                      {loadingUsers && <CircularProgress size={20} />}
                      {params.InputProps.endAdornment}
                    </>
                  ),
                }}
              />
            )}
            disabled={readOnly || programStatus !== "DRAFT"}
            sx={{ mb: 1, minWidth: 220 }}
          />
        </TableCell>
      );
    },
    [audits, onTeamMemberIdsChange, users, loadingUsers, programStatus, readOnly]
  );

  return (
    <TableContainer component={Paper} sx={{ boxShadow: "none" }}>
      <Table sx={{ minWidth: 650 }} aria-label="audit program table">
        <TableHead>
          <TableRow>
            <TableCell sx={{ bgcolor: "#F5F7FA", fontWeight: 600, color: "#1A73E8", minWidth: 200 }}>
              Audit
            </TableCell>
            {auditHeaders.map((header) => (
              <TableCell key={header} align="center" sx={{ bgcolor: "#F5F7FA", fontWeight: 600, color: "#1A73E8", minWidth: 200 }}>
                {header}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          <AuditRow label="Audit Details" data={audits} renderCell={renderAuditCell} />
          <AuditRow label="Audit Dates" data={audits} renderCell={(a, i) => renderDateCell(a, i, "auditDateFrom", "auditDateTo", "Audit Date")} />
          <AuditRow label="Team Leader Appointment" data={audits} renderCell={renderTeamLeaderCell} />
          <AuditRow label="Team Members Appointment" data={audits} renderCell={renderTeamMembersCell} />
          <AuditRow label="Follow-up Dates" data={audits} renderCell={(a, i) => renderDateCell(a, i, "followUpDateFrom", "followUpDateTo", "Follow-up Date")} />
          <AuditRow label="Management Review Dates" data={audits} renderCell={(a, i) => renderDateCell(a, i, "managementReviewDateFrom", "managementReviewDateTo", "Management Review Date")} />
        </TableBody>
      </Table>
    </TableContainer>
  );
} 