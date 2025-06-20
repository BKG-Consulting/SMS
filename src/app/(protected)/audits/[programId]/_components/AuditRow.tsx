import { TableRow, TableCell } from "@mui/material";

interface AuditRowProps {
  label: string;
  data: any[];
  renderCell: (audit: any, idx: number) => React.ReactNode;
}

const AuditRow = ({ label, data, renderCell }: AuditRowProps) => (
  <TableRow>
    <TableCell sx={{ fontWeight: 500, bgcolor: "#F5F7FA" }}>{label}</TableCell>
    {data.map((audit: any, idx: number) => renderCell(audit, idx))}
  </TableRow>
);

export default AuditRow; 