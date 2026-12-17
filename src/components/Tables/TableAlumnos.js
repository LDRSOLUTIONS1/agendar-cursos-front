import React, { useMemo, useState } from "react";
import { styled } from "@mui/material/styles";
import {
  Box,
  Chip,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  tableCellClasses,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import EditIcon from "@mui/icons-material/Edit";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";

const StyledTableCell = styled(TableCell)(() => ({
  [`&.${tableCellClasses.head}`]: {
    backgroundColor: "#1B365D",
    color: "#FFFFFF",
    fontWeight: 700,
    fontSize: 13,
    padding: "12px 14px",
    whiteSpace: "nowrap",
  },
  [`&.${tableCellClasses.body}`]: {
    fontSize: 13,
    padding: "10px 14px",
    borderBottom: "1px solid #E2E8F0",
  },
}));

const StyledTableRow = styled(TableRow)(() => ({
  "&:nth-of-type(even)": {
    backgroundColor: "#F8F9FA",
  },
  "&:hover": {
    backgroundColor: "#EBF3FC",
  },
}));

const TableContainerResponsive = styled(TableContainer)(({ theme }) => ({
  borderRadius: 8,
  border: "1px solid #CBD5E1",
  [theme.breakpoints.down("sm")]: {
    "& thead": {
      display: "none",
    },
    "& tbody tr": {
      display: "block",
      marginBottom: "12px",
      borderBottom: "2px solid #1B365D",
    },
    "& td": {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "8px 12px",
      "&:before": {
        content: "attr(data-label)",
        fontWeight: "bold",
        color: "#1B365D",
        marginRight: "12px",
      },
    },
  },
}));

export const resolveParticipantStatus = (alumno) => {
  if (alumno?.computed_status) {
    return alumno.computed_status;
  }
  if (alumno?.grade !== null && alumno?.grade !== undefined && alumno?.grade !== "") {
    return Number(alumno.grade) >= 8 ? "Aprobado" : "No aprobado";
  }
  if (alumno?.approval_status) {
    return alumno.approval_status;
  }
  return "Sin calificar";
};

export const renderStatusChip = (status) => {
  if (status === "Aprobado") {
    return (
      <Chip
        size="small"
        icon={<CheckCircleIcon style={{ color: "#1B5E20" }} />}
        label="Aprobado"
        sx={{
          bgcolor: "#E8F5E9",
          color: "#1B5E20",
          fontWeight: 700,
          border: "1px solid #A5D6A7",
        }}
      />
    );
  }
  if (status === "No aprobado") {
    return (
      <Chip
        size="small"
        icon={<CancelIcon style={{ color: "#B71C1C" }} />}
        label="No aprobado"
        sx={{
          bgcolor: "#FFEBEE",
          color: "#B71C1C",
          fontWeight: 700,
          border: "1px solid #EF9A9A",
        }}
      />
    );
  }
  return (
    <Chip
      size="small"
      icon={<HourglassEmptyIcon style={{ color: "#64748B" }} />}
      label="Sin calificar"
      sx={{
        bgcolor: "#F1F5F9",
        color: "#475569",
        fontWeight: 600,
        border: "1px solid #CBD5E1",
      }}
    />
  );
};

export default function TableAlumnos({
  alumnos = [],
  canManage = false,
  onEditParticipant,
  onDeleteParticipant,
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filteredAlumnos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return alumnos.filter((alumno) => {
      const status = resolveParticipantStatus(alumno);
      if (statusFilter !== "ALL" && status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        alumno.full_name,
        alumno.company,
        alumno.position,
        alumno.training_topic,
        alumno.email,
        status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [alumnos, search, statusFilter]);

  const colCount = canManage ? 8 : 7;

  return (
    <Box>
      {alumnos.length > 0 && (
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            gap: 2,
            mb: 2,
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <TextField
            size="small"
            placeholder="Buscar participante, distribuidor, puesto o capacitación..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ minWidth: { xs: "100%", sm: 340 }, bgcolor: "#fff" }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" sx={{ color: "#64748B" }} />
                </InputAdornment>
              ),
            }}
          />

          <Box sx={{ display: "flex", gap: 1.5, alignItems: "center" }}>
            <TextField
              select
              size="small"
              label="Estatus"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              sx={{ minWidth: 170, bgcolor: "#fff" }}
            >
              <MenuItem value="ALL">Todos ({alumnos.length})</MenuItem>
              <MenuItem value="Aprobado">Aprobados</MenuItem>
              <MenuItem value="No aprobado">No aprobados</MenuItem>
              <MenuItem value="Sin calificar">Sin calificar</MenuItem>
            </TextField>

            <Typography variant="caption" sx={{ color: "#64748B" }}>
              Mostrando {filteredAlumnos.length} de {alumnos.length}
            </Typography>
          </Box>
        </Box>
      )}

      <TableContainerResponsive component={Paper} elevation={0}>
        <Table aria-label="registro y control de asistencia">
          <TableHead>
            <TableRow>
              <StyledTableCell align="center" sx={{ width: 60 }}>
                No.
              </StyledTableCell>
              <StyledTableCell>Nombre del Participante</StyledTableCell>
              <StyledTableCell>Nombre del Distribuidor</StyledTableCell>
              <StyledTableCell>Puesto</StyledTableCell>
              <StyledTableCell>Capacitación</StyledTableCell>
              <StyledTableCell align="center">Calificación</StyledTableCell>
              <StyledTableCell align="center">Estatus</StyledTableCell>
              {canManage && (
                <StyledTableCell align="center">Acciones</StyledTableCell>
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredAlumnos.length > 0 ? (
              filteredAlumnos.map((alumno, index) => {
                const status = resolveParticipantStatus(alumno);
                const hasGrade =
                  alumno.grade !== null &&
                  alumno.grade !== undefined &&
                  alumno.grade !== "";

                return (
                  <StyledTableRow key={alumno.id || index}>
                    <StyledTableCell data-label="No." align="center">
                      <Typography fontWeight={700} variant="body2" color="#1B365D">
                        {alumno.participant_number || index + 1}
                      </Typography>
                    </StyledTableCell>

                    <StyledTableCell data-label="Nombre del Participante">
                      <Typography fontWeight={600} variant="body2" color="#0F172A">
                        {alumno.full_name}
                      </Typography>
                      {(alumno.email || alumno.phone) && (
                        <Typography variant="caption" color="text.secondary">
                          {[alumno.email, alumno.phone].filter(Boolean).join(" • ")}
                        </Typography>
                      )}
                    </StyledTableCell>

                    <StyledTableCell data-label="Nombre del Distribuidor">
                      {alumno.company || (
                        <Typography variant="caption" color="text.disabled">
                          —
                        </Typography>
                      )}
                    </StyledTableCell>

                    <StyledTableCell data-label="Puesto">
                      {alumno.position || (
                        <Typography variant="caption" color="text.disabled">
                          —
                        </Typography>
                      )}
                    </StyledTableCell>

                    <StyledTableCell data-label="Capacitación">
                      {alumno.training_topic ? (
                        <Chip
                          size="small"
                          label={alumno.training_topic}
                          sx={{
                            bgcolor: "#EEF2FF",
                            color: "#1B365D",
                            fontWeight: 600,
                            fontSize: 12,
                          }}
                        />
                      ) : (
                        <Typography variant="caption" color="text.disabled">
                          —
                        </Typography>
                      )}
                    </StyledTableCell>

                    <StyledTableCell data-label="Calificación" align="center">
                      {hasGrade ? (
                        <Typography
                          variant="body2"
                          fontWeight={800}
                          sx={{
                            color:
                              Number(alumno.grade) >= 8 ? "#1B5E20" : "#C62828",
                          }}
                        >
                          {Number(alumno.grade)}
                        </Typography>
                      ) : (
                        <Typography variant="caption" color="text.disabled">
                          —
                        </Typography>
                      )}
                    </StyledTableCell>

                    <StyledTableCell data-label="Estatus" align="center">
                      {renderStatusChip(status)}
                    </StyledTableCell>

                    {canManage && (
                      <StyledTableCell data-label="Acciones" align="center">
                        <Tooltip title="Editar participante / calificación">
                          <IconButton
                            size="small"
                            onClick={() =>
                              onEditParticipant && onEditParticipant(alumno)
                            }
                            sx={{ color: "#1B365D" }}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Eliminar de la lista">
                          <IconButton
                            size="small"
                            onClick={() =>
                              onDeleteParticipant &&
                              onDeleteParticipant(alumno)
                            }
                            sx={{ color: "#C62828" }}
                          >
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </StyledTableCell>
                    )}
                  </StyledTableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={colCount} align="center" sx={{ py: 5 }}>
                  <Typography variant="body1" fontWeight={600} color="#475569">
                    {alumnos.length === 0
                      ? "Aún no se ha cargado la lista de asistencia para esta capacitación."
                      : "No se encontraron participantes con los filtros aplicados."}
                  </Typography>
                  {alumnos.length === 0 && (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      Cuando el curso esté finalizado, puedes descargar el formato Excel oficial y subir la lista de participantes o registrarlos directamente.
                    </Typography>
                  )}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainerResponsive>
    </Box>
  );
}
