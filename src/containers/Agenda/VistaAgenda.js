import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";
import Layout from "../../components/layout/Layout";
import MethodGet, {
  MethodDelete,
  MethodPost,
  MethodPut,
} from "../../config/service";
import {
  Box,
  Button,
  Chip,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import FileUploadIcon from "@mui/icons-material/FileUpload";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import CancelIcon from "@mui/icons-material/Cancel";
import { motion } from "framer-motion";
import { useHistory } from "react-router-dom";
import Swal from "sweetalert2";
import TableAlumnos, {
  resolveParticipantStatus,
} from "../../components/Tables/TableAlumnos";
import AgendaContext from "../../context/Agenda/AgendaContext";
import LogoFoton from "../../components/layout/img/FOTON.png";

const statusConfig = {
  1: { label: "Pendiente de Confirmación", bg: "#FFF3E0", color: "#E65100" },
  2: { label: "Reservación Confirmada", bg: "#E8F5E9", color: "#2E7D32" },
  3: { label: "Reservación Cancelada", bg: "#FFEBEE", color: "#C62828" },
  4: { label: "Capacitación Realizada", bg: "#E3F2FD", color: "#1B365D" },
};

const FieldRow = ({ label, value }) => (
  <Box
    sx={{
      display: "flex",
      borderBottom: "1px solid #CBD5E1",
      minHeight: 38,
    }}
  >
    <Box
      sx={{
        width: { xs: "40%", sm: 165 },
        flexShrink: 0,
        bgcolor: "#E2E8F0",
        px: 1.5,
        py: 1,
        display: "flex",
        alignItems: "center",
        borderRight: "1px solid #CBD5E1",
      }}
    >
      <Typography
        variant="caption"
        sx={{ fontWeight: 700, color: "#1B365D", fontSize: 12.5 }}
      >
        {label}
      </Typography>
    </Box>
    <Box
      sx={{
        flexGrow: 1,
        px: 1.5,
        py: 1,
        bgcolor: "#FFFFFF",
        display: "flex",
        alignItems: "center",
      }}
    >
      <Typography variant="body2" sx={{ color: "#0F172A", fontWeight: 500 }}>
        {value || <span style={{ color: "#94A3B8" }}>No registrado</span>}
      </Typography>
    </Box>
  </Box>
);

export default function VistaAgenda(props) {
  const history = useHistory();
  const { id } = props.match.params;
  const { handleUploadFile, handleDownloadTemplate } =
    useContext(AgendaContext);

  const typeUser = String(localStorage.getItem("type_user") || "");

  const [agenda, setAgenda] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showExtraInfo, setShowExtraInfo] = useState(false);

  // Modal agregar / editar participante individual
  const [participantDialogOpen, setParticipantDialogOpen] = useState(false);
  const [editingParticipant, setEditingParticipant] = useState(null);
  const [savingParticipant, setSavingParticipant] = useState(false);
  const [formData, setFormData] = useState({
    full_name: "",
    company: "",
    position: "",
    training_topic: "",
    grade: "",
  });

  const loadScheduleDetail = useCallback(() => {
    setLoading(true);
    MethodGet(`/courseSchedule/${id}`)
      .then((res) => {
        setAgenda(res.data);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    loadScheduleDetail();
  }, [loadScheduleDetail]);

  const handleBack = () => {
    history.goBack();
  };

  const reservation = agenda?.reservations?.[0] || null;
  const reservationStatus = reservation?.status || 0;
  const canManageAttendance =
    reservationStatus === 4 && (typeUser === "1" || typeUser === "2");

  const alumnos = useMemo(
    () => reservation?.participants || [],
    [reservation],
  );

  const latestImport = useMemo(() => {
    const imports = reservation?.imports || [];
    if (!imports.length) return null;
    return [...imports].sort((a, b) => b.id - a.id)[0];
  }, [reservation]);

  const sheetMeta = latestImport?.sheet_metadata || {};

  // Cálculo de KPIs de asistencia igual al documento Excel (Filas 10-11)
  const stats = useMemo(() => {
    let approved = 0;
    let notApproved = 0;
    let pending = 0;
    let gradeSum = 0;
    let gradeCount = 0;

    alumnos.forEach((a) => {
      const st = resolveParticipantStatus(a);
      if (st === "Aprobado") approved++;
      else if (st === "No aprobado") notApproved++;
      else pending++;

      if (a.grade !== null && a.grade !== undefined && a.grade !== "") {
        gradeSum += Number(a.grade);
        gradeCount++;
      }
    });

    const avgGrade =
      gradeCount > 0 ? (gradeSum / gradeCount).toFixed(1) : null;

    return {
      total: alumnos.length,
      approved,
      notApproved,
      pending,
      avgGrade,
    };
  }, [alumnos]);

  if (loading && !agenda) {
    return <Layout>Cargando ficha de capacitación...</Layout>;
  }

  if (!agenda) {
    return <Layout>No se encontró la información de la capacitación.</Layout>;
  }

  const start = agenda.start_date ? new Date(agenda.start_date) : null;
  const end = agenda.end_date ? new Date(agenda.end_date) : null;

  const formatDateRange = () => {
    if (sheetMeta.date_text) return sheetMeta.date_text;
    if (!start) return null;
    const sDay = String(start.getDate()).padStart(2, "0");
    const sMonth = String(start.getMonth() + 1).padStart(2, "0");
    const sYear = start.getFullYear();

    if (end) {
      const eDay = String(end.getDate()).padStart(2, "0");
      const eMonth = String(end.getMonth() + 1).padStart(2, "0");
      const eYear = end.getFullYear();
      if (sYear === eYear && sMonth === eMonth && sDay !== eDay) {
        return `${sDay} - ${eDay}/${eMonth}/${eYear}`;
      }
      if (sDay !== eDay || sMonth !== eMonth || sYear !== eYear) {
        return `${sDay}/${sMonth}/${sYear} - ${eDay}/${eMonth}/${eYear}`;
      }
    }
    return `${sDay}/${sMonth}/${sYear}`;
  };

  const formatTime = (d) => {
    if (!d) return null;
    return (
      d.toLocaleTimeString("es-MX", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }) + " hrs"
    );
  };

  const calculateDuration = () => {
    if (sheetMeta.total_duration) return sheetMeta.total_duration;
    if (agenda.course?.duration) return agenda.course.duration;
    if (start && end) {
      const diffHrs = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
      if (diffHrs > 0 && diffHrs <= 24) {
        return `${Math.round(diffHrs * 10) / 10} hrs`;
      }
    }
    return null;
  };

  const instructorFullName =
    sheetMeta.instructor_name ||
    (agenda.instructor
      ? `${agenda.instructor.name || ""} ${
          agenda.instructor.first_last_name || ""
        } ${agenda.instructor.second_last_name || ""}`.trim()
      : "No asignado");

  const locationDisplay =
    sheetMeta.location_text ||
    [agenda.location, agenda.municipality?.name, agenda.state?.name]
      .filter(Boolean)
      .join(", ");

  const studentObj = reservation?.student;
  const targetAudienceDisplay =
    sheetMeta.target_audience ||
    studentObj?.razon_social ||
    (studentObj
      ? `${studentObj.name || ""} ${studentObj.first_last_name || ""}`.trim()
      : "Distribuidor");

  const modalityDisplay =
    sheetMeta.modality ||
    (agenda.course?.modality
      ? agenda.course.modality.charAt(0).toUpperCase() +
        agenda.course.modality.slice(1)
      : "Presencial");

  const currentStatusBadge = statusConfig[reservationStatus] || {
    label: "Sin reservación",
    bg: "#F1F5F9",
    color: "#475569",
  };

  // Handlers de CRUD individual de participante
  const handleOpenAddParticipant = () => {
    setEditingParticipant(null);
    setFormData({
      full_name: "",
      company: studentObj?.razon_social || "",
      position: "",
      training_topic:
        agenda.course?.segment?.name ||
        agenda.course?.models?.nombre_tipo_unidad ||
        "",
      grade: "",
    });
    setParticipantDialogOpen(true);
  };

  const handleOpenEditParticipant = (participant) => {
    setEditingParticipant(participant);
    setFormData({
      full_name: participant.full_name || "",
      company: participant.company || "",
      position: participant.position || "",
      training_topic: participant.training_topic || "",
      grade:
        participant.grade !== null && participant.grade !== undefined
          ? String(participant.grade)
          : "",
    });
    setParticipantDialogOpen(true);
  };

  const handleSaveParticipant = async () => {
    if (!formData.full_name.trim()) {
      Swal.fire("Atención", "El nombre del participante es obligatorio.", "warning");
      return;
    }

    setSavingParticipant(true);
    try {
      const payload = {
        full_name: formData.full_name.trim(),
        company: formData.company.trim() || null,
        position: formData.position.trim() || null,
        training_topic: formData.training_topic.trim() || null,
        grade: formData.grade !== "" ? Number(formData.grade) : null,
      };

      if (editingParticipant) {
        await MethodPut(
          `/reservations/participants/${editingParticipant.id}`,
          payload,
        );
      } else {
        await MethodPost(
          `/reservations/${reservation.id}/participants/manual`,
          payload,
        );
      }

      setParticipantDialogOpen(false);
      loadScheduleDetail();
      Swal.fire({
        title: "Guardado",
        text: editingParticipant
          ? "Participante actualizado correctamente."
          : "Participante agregado a la lista de asistencia.",
        icon: "success",
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire(
        "Error",
        error.response?.data?.message || "No se pudo guardar el participante.",
        "error",
      );
    } finally {
      setSavingParticipant(false);
    }
  };

  const handleDeleteParticipant = async (participant) => {
    const confirm = await Swal.fire({
      title: "¿Eliminar participante?",
      text: `Se eliminará a "${participant.full_name}" de esta lista de asistencia.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#C62828",
      cancelButtonColor: "#64748B",
      confirmButtonText: "Sí, eliminar",
      cancelButtonText: "Cancelar",
    });

    if (!confirm.isConfirmed) return;

    try {
      await MethodDelete(`/reservations/participants/${participant.id}`);
      loadScheduleDetail();
      Swal.fire({
        title: "Eliminado",
        text: "Participante eliminado correctamente.",
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire(
        "Error",
        error.response?.data?.message || "No se pudo eliminar.",
        "error",
      );
    }
  };

  return (
    <Layout>
      <Box sx={{ maxWidth: 1320, mx: "auto", mt: 2, px: { xs: 1, sm: 2 }, pb: 4 }}>
        {/* Barra superior de navegación y estatus */}
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 2,
            mb: 2.5,
          }}
        >
          <Button
            onClick={handleBack}
            variant="outlined"
            startIcon={<ArrowBackIcon />}
            sx={{
              borderColor: "#1B365D",
              color: "#1B365D",
              fontWeight: 700,
              textTransform: "none",
              borderRadius: 2,
              "&:hover": { bgcolor: "#EEF2FF", borderColor: "#1B365D" },
            }}
          >
            Regresar
          </Button>

          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, alignItems: "center" }}>
            <Chip
              label={currentStatusBadge.label}
              sx={{
                bgcolor: currentStatusBadge.bg,
                color: currentStatusBadge.color,
                fontWeight: 700,
                px: 1,
              }}
            />
            {latestImport?.file_name && (
              <Chip
                variant="outlined"
                size="small"
                label={`Archivo cargado: ${latestImport.file_name}`}
                sx={{ borderColor: "#94A3B8", color: "#334155" }}
              />
            )}
          </Box>
        </Box>

        {/* DOCUMENTO OFICIAL: REGISTRO Y CONTROL DE ASISTENCIA A CAPACITACIÓN */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Paper
            elevation={3}
            sx={{
              borderRadius: 3,
              overflow: "hidden",
              border: "1px solid #CBD5E1",
              bgcolor: "#FFFFFF",
            }}
          >
            {/* Encabezado Azul Marino estilo formato oficial FOTON */}
            <Box
              sx={{
                bgcolor: "#1B365D",
                color: "#FFFFFF",
                px: { xs: 2, sm: 3.5 },
                py: 2.2,
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 2,
              }}
            >
              <Box>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 800,
                    letterSpacing: 0.6,
                    fontSize: { xs: "1rem", sm: "1.2rem" },
                  }}
                >
                  REGISTRO Y CONTROL DE ASISTENCIA A CAPACITACIÓN
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ color: "rgba(255,255,255,0.82)", display: "block", mt: 0.3 }}
                >
                  Folio de programación #{agenda.id}
                  {agenda.course?.category?.name
                    ? ` • Categoría: ${agenda.course.category.name}`
                    : ""}
                </Typography>
              </Box>

              <Box
                sx={{
                  bgcolor: "#FFFFFF",
                  px: 1.5,
                  py: 0.5,
                  borderRadius: 1.5,
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <img
                  src={LogoFoton}
                  alt="FOTON"
                  style={{ height: 36, objectFit: "contain" }}
                />
              </Box>
            </Box>

            <Box sx={{ p: { xs: 2, sm: 3 } }}>
              {/* Ficha técnica del curso (Filas 4 a 7 del documento Excel) */}
              <Box
                sx={{
                  border: "1px solid #CBD5E1",
                  borderBottom: 0,
                  borderRadius: 1.5,
                  overflow: "hidden",
                  mb: 3,
                }}
              >
                <Grid container>
                  <Grid
                    item
                    xs={12}
                    md={7}
                    sx={{ borderRight: { md: "1px solid #CBD5E1" } }}
                  >
                    <FieldRow
                      label="Curso:"
                      value={sheetMeta.course_name || agenda.course?.title}
                    />
                    <FieldRow label="Instructor:" value={instructorFullName} />
                    <Box
                      sx={{
                        display: "flex",
                        flexWrap: "wrap",
                        borderBottom: "1px solid #CBD5E1",
                        minHeight: 38,
                      }}
                    >
                      <Box sx={{ display: "flex", flex: 1, minWidth: 180 }}>
                        <Box
                          sx={{
                            width: { xs: "40%", sm: 165 },
                            flexShrink: 0,
                            bgcolor: "#E2E8F0",
                            px: 1.5,
                            py: 1,
                            display: "flex",
                            alignItems: "center",
                            borderRight: "1px solid #CBD5E1",
                          }}
                        >
                          <Typography
                            variant="caption"
                            sx={{ fontWeight: 700, color: "#1B365D", fontSize: 12.5 }}
                          >
                            Inicio:
                          </Typography>
                        </Box>
                        <Box
                          sx={{
                            flexGrow: 1,
                            px: 1.5,
                            py: 1,
                            display: "flex",
                            alignItems: "center",
                            borderRight: "1px solid #CBD5E1",
                          }}
                        >
                          <Typography variant="body2" fontWeight={500}>
                            {sheetMeta.start_time || formatTime(start) || "—"}
                          </Typography>
                        </Box>
                      </Box>

                      <Box sx={{ display: "flex", flex: 1, minWidth: 160 }}>
                        <Box
                          sx={{
                            width: 70,
                            flexShrink: 0,
                            bgcolor: "#E2E8F0",
                            px: 1.5,
                            py: 1,
                            display: "flex",
                            alignItems: "center",
                            borderRight: "1px solid #CBD5E1",
                          }}
                        >
                          <Typography
                            variant="caption"
                            sx={{ fontWeight: 700, color: "#1B365D", fontSize: 12.5 }}
                          >
                            Fin:
                          </Typography>
                        </Box>
                        <Box
                          sx={{
                            flexGrow: 1,
                            px: 1.5,
                            py: 1,
                            display: "flex",
                            alignItems: "center",
                          }}
                        >
                          <Typography variant="body2" fontWeight={500}>
                            {sheetMeta.end_time || formatTime(end) || "—"}
                          </Typography>
                        </Box>
                      </Box>
                    </Box>
                    <FieldRow
                      label="Curso dirigido a:"
                      value={targetAudienceDisplay}
                    />
                  </Grid>

                  <Grid item xs={12} md={5}>
                    <FieldRow label="Fecha:" value={formatDateRange()} />
                    <FieldRow label="Lugar:" value={locationDisplay} />
                    <FieldRow
                      label="Duración Total:"
                      value={calculateDuration()}
                    />
                    <FieldRow label="Modalidad:" value={modalityDisplay} />
                  </Grid>
                </Grid>
              </Box>

              {/* Motivo de cancelación si aplica */}
              {reservationStatus === 3 && reservation?.cancellation_reason && (
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    mb: 3,
                    bgcolor: "#FFEBEE",
                    border: "1px solid #EF9A9A",
                    borderRadius: 2,
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 1.5,
                  }}
                >
                  <CancelIcon sx={{ color: "#C62828", mt: 0.2 }} />
                  <Box>
                    <Typography variant="subtitle2" fontWeight={700} color="#C62828">
                      Motivo de cancelación
                    </Typography>
                    <Typography variant="body2" color="#7F1D1D">
                      {reservation.cancellation_reason}
                    </Typography>
                  </Box>
                </Paper>
              )}

              {/* Detalle adicional desplegable de la reservación */}
              <Box sx={{ mb: 3 }}>
                <Button
                  size="small"
                  onClick={() => setShowExtraInfo((prev) => !prev)}
                  endIcon={showExtraInfo ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                  sx={{
                    textTransform: "none",
                    color: "#1B365D",
                    fontWeight: 600,
                  }}
                >
                  {showExtraInfo
                    ? "Ocultar detalles adicionales de la solicitud"
                    : "Ver detalles adicionales del curso y solicitante"}
                </Button>
                <Collapse in={showExtraInfo}>
                  <Paper
                    elevation={0}
                    sx={{
                      mt: 1,
                      p: 2,
                      bgcolor: "#F8FAFC",
                      border: "1px solid #E2E8F0",
                      borderRadius: 2,
                    }}
                  >
                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={6} md={4}>
                        <Typography variant="caption" color="text.secondary" fontWeight={700}>
                          DESCRIPCIÓN DEL CURSO
                        </Typography>
                        <Typography variant="body2">
                          {agenda.course?.description || "Sin descripción"}
                        </Typography>
                      </Grid>
                      <Grid item xs={12} sm={6} md={4}>
                        <Typography variant="caption" color="text.secondary" fontWeight={700}>
                          MODELO / SEGMENTO
                        </Typography>
                        <Typography variant="body2">
                          {agenda.course?.models?.nombre_tipo_unidad ||
                            agenda.course?.segment?.name ||
                            "Sin asignación"}
                        </Typography>
                      </Grid>
                      <Grid item xs={12} sm={6} md={4}>
                        <Typography variant="caption" color="text.secondary" fontWeight={700}>
                          CONTACTO SOLICITANTE
                        </Typography>
                        <Typography variant="body2">
                          {studentObj
                            ? [
                                `${studentObj.name || ""} ${
                                  studentObj.first_last_name || ""
                                }`.trim() || studentObj.razon_social,
                                studentObj.phone,
                                studentObj.email,
                              ]
                                .filter(Boolean)
                                .join(" • ")
                            : "No registrado"}
                        </Typography>
                      </Grid>
                    </Grid>
                  </Paper>
                </Collapse>
              </Box>

              {/* Resumen de Asistencia y Aprobación (Filas 10 y 11 del Excel) */}
              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={6} sm={3}>
                  <Paper
                    elevation={0}
                    sx={{
                      border: "1px solid #CBD5E1",
                      borderRadius: 2,
                      overflow: "hidden",
                      textAlign: "center",
                    }}
                  >
                    <Box sx={{ bgcolor: "#E2E8F0", py: 0.8 }}>
                      <Typography variant="caption" fontWeight={700} color="#1B365D">
                        TOTAL ASISTENTES
                      </Typography>
                    </Box>
                    <Typography variant="h4" fontWeight={800} color="#1B365D" sx={{ py: 1.5 }}>
                      {stats.total}
                    </Typography>
                  </Paper>
                </Grid>

                <Grid item xs={6} sm={3}>
                  <Paper
                    elevation={0}
                    sx={{
                      border: "1px solid #A5D6A7",
                      borderRadius: 2,
                      overflow: "hidden",
                      textAlign: "center",
                    }}
                  >
                    <Box sx={{ bgcolor: "#E8F5E9", py: 0.8 }}>
                      <Typography variant="caption" fontWeight={700} color="#1B5E20">
                        APROBADOS (≥ 8)
                      </Typography>
                    </Box>
                    <Typography variant="h4" fontWeight={800} color="#2E7D32" sx={{ py: 1.5 }}>
                      {stats.approved}
                    </Typography>
                  </Paper>
                </Grid>

                <Grid item xs={6} sm={3}>
                  <Paper
                    elevation={0}
                    sx={{
                      border: "1px solid #EF9A9A",
                      borderRadius: 2,
                      overflow: "hidden",
                      textAlign: "center",
                    }}
                  >
                    <Box sx={{ bgcolor: "#FFEBEE", py: 0.8 }}>
                      <Typography variant="caption" fontWeight={700} color="#B71C1C">
                        NO APROBADOS (&lt; 8)
                      </Typography>
                    </Box>
                    <Typography variant="h4" fontWeight={800} color="#C62828" sx={{ py: 1.5 }}>
                      {stats.notApproved}
                    </Typography>
                  </Paper>
                </Grid>

                <Grid item xs={6} sm={3}>
                  <Paper
                    elevation={0}
                    sx={{
                      border: "1px solid #CBD5E1",
                      borderRadius: 2,
                      overflow: "hidden",
                      textAlign: "center",
                    }}
                  >
                    <Box sx={{ bgcolor: "#F1F5F9", py: 0.8 }}>
                      <Typography variant="caption" fontWeight={700} color="#475569">
                        SIN CALIFICAR / PROMEDIO
                      </Typography>
                    </Box>
                    <Typography variant="h5" fontWeight={800} color="#334155" sx={{ py: 1.8 }}>
                      {stats.pending}{" "}
                      <Typography
                        component="span"
                        variant="body2"
                        color="text.secondary"
                        fontWeight={600}
                      >
                        • Prom: {stats.avgGrade ?? "—"}
                      </Typography>
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>

              <Divider sx={{ mb: 2.5 }} />

              {/* Acciones para descargar plantilla, subir/actualizar Excel o agregar manual */}
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 2,
                  mb: 2.5,
                }}
              >
                <Typography variant="subtitle1" fontWeight={800} color="#1B365D">
                  Listado de Participantes Registrados
                </Typography>

                {canManageAttendance && reservation && (
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.2 }}>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<FileDownloadIcon />}
                      onClick={() => handleDownloadTemplate(reservation.id)}
                      sx={{
                        textTransform: "none",
                        fontWeight: 700,
                        borderColor: "#1B365D",
                        color: "#1B365D",
                      }}
                    >
                      Descargar Excel
                    </Button>

                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<FileUploadIcon />}
                      onClick={() =>
                        handleUploadFile(reservation.id, () =>
                          loadScheduleDetail(),
                        )
                      }
                      sx={{
                        textTransform: "none",
                        fontWeight: 700,
                        bgcolor: "#2E7D32",
                        "&:hover": { bgcolor: "#1B5E20" },
                      }}
                    >
                      {alumnos.length > 0
                        ? "Actualizar Lista Excel"
                        : "Subir Lista Excel"}
                    </Button>

                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<PersonAddAlt1Icon />}
                      onClick={handleOpenAddParticipant}
                      sx={{
                        textTransform: "none",
                        fontWeight: 700,
                        bgcolor: "#1B365D",
                        "&:hover": { bgcolor: "#122644" },
                      }}
                    >
                      Agregar Participante
                    </Button>
                  </Box>
                )}
              </Box>

              {/* Tabla oficial de asistencia */}
              <TableAlumnos
                alumnos={alumnos}
                canManage={canManageAttendance}
                onEditParticipant={handleOpenEditParticipant}
                onDeleteParticipant={handleDeleteParticipant}
              />
            </Box>
          </Paper>
        </motion.div>
      </Box>

      {/* Modal para agregar o editar un participante individualmente */}
      <Dialog
        open={participantDialogOpen}
        onClose={() => setParticipantDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ bgcolor: "#1B365D", color: "#fff", fontWeight: 700 }}>
          {editingParticipant
            ? "Editar Participante / Calificación"
            : "Agregar Participante a la Lista"}
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12}>
              <TextField
                label="Nombre del Participante *"
                fullWidth
                size="small"
                value={formData.full_name}
                onChange={(e) =>
                  setFormData({ ...formData, full_name: e.target.value })
                }
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Nombre del Distribuidor"
                fullWidth
                size="small"
                placeholder="Ej. FOTON Apodaca"
                value={formData.company}
                onChange={(e) =>
                  setFormData({ ...formData, company: e.target.value })
                }
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Puesto"
                fullWidth
                size="small"
                placeholder="Ej. Ejecutivo de ventas"
                value={formData.position}
                onChange={(e) =>
                  setFormData({ ...formData, position: e.target.value })
                }
              />
            </Grid>
            <Grid item xs={12} sm={7}>
              <TextField
                label="Capacitación"
                fullWidth
                size="small"
                placeholder="Ej. Segmento pesado, S38, Rango ligero"
                value={formData.training_topic}
                onChange={(e) =>
                  setFormData({ ...formData, training_topic: e.target.value })
                }
              />
            </Grid>
            <Grid item xs={12} sm={5}>
              <TextField
                label="Calificación (0 a 10)"
                type="number"
                inputProps={{ min: 0, max: 10, step: 0.1 }}
                fullWidth
                size="small"
                helperText="≥ 8 Aprobado | < 8 No aprobado"
                value={formData.grade}
                onChange={(e) =>
                  setFormData({ ...formData, grade: e.target.value })
                }
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setParticipantDialogOpen(false)}
            sx={{ color: "#64748B", textTransform: "none" }}
          >
            Cancelar
          </Button>
          <Button
            variant="contained"
            disabled={savingParticipant}
            onClick={handleSaveParticipant}
            sx={{
              bgcolor: "#1B365D",
              textTransform: "none",
              fontWeight: 700,
              "&:hover": { bgcolor: "#122644" },
            }}
          >
            {savingParticipant ? "Guardando..." : "Guardar"}
          </Button>
        </DialogActions>
      </Dialog>
    </Layout>
  );
}
