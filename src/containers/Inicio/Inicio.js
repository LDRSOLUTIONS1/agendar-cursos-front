import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import Layout from "../../components/layout/Layout";
import { Link } from "react-router-dom";
import CategoryIcon from "@mui/icons-material/Category";
import SchoolIcon from "@mui/icons-material/School";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import GroupIcon from "@mui/icons-material/Group";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import HighlightOffIcon from "@mui/icons-material/HighlightOff";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";
import BusinessIcon from "@mui/icons-material/Business";
import SearchIcon from "@mui/icons-material/Search";
import RefreshIcon from "@mui/icons-material/Refresh";
import FilterAltOffIcon from "@mui/icons-material/FilterAltOff";
import VisibilityIcon from "@mui/icons-material/Visibility";
import { motion } from "framer-motion";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip as ChartTooltip,
  Legend,
  Filler,
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import MethodGet from "../../config/service";
import { renderStatusChip } from "../../components/Tables/TableAlumnos";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  ChartTooltip,
  Legend,
  Filler,
);

const quickLinks = [
  {
    title: "Cursos Reservados",
    icon: <SchoolIcon fontSize="small" sx={{ color: "#1B365D" }} />,
    link: "/Agenda",
    bg: "#E3F2FD",
  },
  {
    title: "Catálogo de Cursos",
    icon: <MenuBookIcon fontSize="small" sx={{ color: "#6A1B9A" }} />,
    link: "/Cursos",
    bg: "#F3E5F5",
  },
  {
    title: "Calendario",
    icon: <CalendarMonthIcon fontSize="small" sx={{ color: "#E65100" }} />,
    link: "/Calendario",
    bg: "#FFF3E0",
  },
  {
    title: "Categorías",
    icon: <CategoryIcon fontSize="small" sx={{ color: "#D84315" }} />,
    link: "/Categorias",
    bg: "#FBE9E7",
  },
  {
    title: "Modelos",
    icon: <LocalShippingIcon fontSize="small" sx={{ color: "#00695C" }} />,
    link: "/Modelos",
    bg: "#E0F2F1",
  },
  {
    title: "Usuarios",
    icon: <GroupIcon fontSize="small" sx={{ color: "#2E7D32" }} />,
    link: "/Usuarios",
    bg: "#E8F5E9",
  },
];

const KpiCard = ({ title, value, subtitle, icon, accentColor, bgAccent }) => (
  <Card
    elevation={0}
    component={motion.div}
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3 }}
    sx={{
      borderRadius: 3,
      border: "1px solid #E2E8F0",
      borderLeft: `5px solid ${accentColor}`,
      height: "100%",
      bgcolor: "#FFFFFF",
      transition: "box-shadow 0.2s, transform 0.2s",
      "&:hover": {
        boxShadow: "0 6px 18px rgba(15, 23, 42, 0.08)",
        transform: "translateY(-2px)",
      },
    }}
  >
    <CardContent sx={{ p: 2.2, "&:last-child": { pb: 2.2 } }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 1.5,
        }}
      >
        <Box>
          <Typography
            variant="caption"
            sx={{
              fontWeight: 700,
              color: "#64748B",
              textTransform: "uppercase",
              letterSpacing: 0.5,
            }}
          >
            {title}
          </Typography>
          <Typography
            variant="h4"
            sx={{ fontWeight: 800, color: "#0F172A", mt: 0.5, lineHeight: 1.15 }}
          >
            {value}
          </Typography>
          {subtitle && (
            <Typography
              variant="caption"
              sx={{ color: "#475569", display: "block", mt: 0.8, fontWeight: 500 }}
            >
              {subtitle}
            </Typography>
          )}
        </Box>
        <Box
          sx={{
            width: 44,
            height: 44,
            borderRadius: 2,
            bgcolor: bgAccent,
            color: accentColor,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>
      </Box>
    </CardContent>
  </Card>
);

const EmptyChartPlaceholder = ({ text }) => (
  <Box
    sx={{
      height: 270,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: "#94A3B8",
      textAlign: "center",
      px: 2,
    }}
  >
    <Typography variant="body2">{text}</Typography>
  </Box>
);

const Inicio = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filtros globales del dashboard
  const [filters, setFilters] = useState({
    course_id: "",
    instructor_id: "",
    distributor: "",
    training_topic: "",
  });

  // Controles de gráficas secundarias y tabla maestra
  const [secondaryChartTab, setSecondaryChartTab] = useState(0);
  const [tableTab, setTableTab] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== ""),
      );
      const res = await MethodGet("/dashboard/attendance", cleanParams);
      setDashboardData(res.data);
    } catch (error) {
      console.error("Error cargando dashboard de asistencia:", error);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const hasActiveFilters = Boolean(
    filters.course_id ||
      filters.instructor_id ||
      filters.distributor ||
      filters.training_topic,
  );

  const handleClearFilters = () => {
    setFilters({
      course_id: "",
      instructor_id: "",
      distributor: "",
      training_topic: "",
    });
    setSearchQuery("");
    setStatusFilter("ALL");
    setPage(0);
  };

  const kpis = dashboardData?.kpis || {
    total_participants: 0,
    approved_count: 0,
    not_approved_count: 0,
    pending_grade_count: 0,
    evaluated_count: 0,
    approval_rate: 0,
    average_grade: null,
    unique_distributors: 0,
    completed_courses_count: 0,
    courses_with_attendance_count: 0,
    courses_pending_attendance_count: 0,
  };

  const generalCounts = dashboardData?.general_counts || {
    categories: 0,
    courses: 0,
    reservations: 0,
    models: 0,
    reservations_by_status: { pending: 0, confirmed: 0, canceled: 0, served: 0 },
  };

  const charts = dashboardData?.charts || {};
  const filterOptions = dashboardData?.filter_options || {
    courses: [],
    instructors: [],
    distributors: [],
    training_topics: [],
  };
  const participants = useMemo(
    () => dashboardData?.participants || [],
    [dashboardData],
  );
  const recentSessions = dashboardData?.recent_sessions || [];

  // Filtrado rápido local para la tabla "¿Quién estuvo y en qué curso?"
  const filteredParticipants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return participants.filter((p) => {
      if (statusFilter !== "ALL" && p.computed_status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        p.full_name,
        p.distributor_display,
        p.position,
        p.training_topic,
        p.course_title,
        p.instructor_name,
        p.location_display,
        p.date_display,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [participants, searchQuery, statusFilter]);

  const paginatedParticipants = useMemo(() => {
    const startIdx = page * rowsPerPage;
    return filteredParticipants.slice(startIdx, startIdx + rowsPerPage);
  }, [filteredParticipants, page, rowsPerPage]);

  // Configuración de Gráfica 1: Dona de Estatus de Evaluación
  const statusDoughnutData = useMemo(
    () => ({
      labels: charts.status_breakdown?.labels || [
        "Aprobados (≥ 8)",
        "No aprobados (< 8)",
        "Sin calificar",
      ],
      datasets: [
        {
          data: charts.status_breakdown?.values || [0, 0, 0],
          backgroundColor: ["#2E7D32", "#C62828", "#94A3B8"],
          borderWidth: 2,
          borderColor: "#FFFFFF",
          hoverOffset: 6,
        },
      ],
    }),
    [charts.status_breakdown],
  );

  // Configuración de Gráfica 2: Barras apiladas por Curso
  const byCourseBarData = useMemo(() => {
    const items = charts.by_course || [];
    return {
      labels: items.map((i) =>
        i.course_title.length > 26
          ? `${i.course_title.slice(0, 26)}…`
          : i.course_title,
      ),
      datasets: [
        {
          label: "Aprobados",
          data: items.map((i) => i.approved),
          backgroundColor: "#2E7D32",
          borderRadius: 4,
        },
        {
          label: "No aprobados",
          data: items.map((i) => i.not_approved),
          backgroundColor: "#C62828",
          borderRadius: 4,
        },
        {
          label: "Sin calificar",
          data: items.map((i) => i.pending),
          backgroundColor: "#94A3B8",
          borderRadius: 4,
        },
      ],
    };
  }, [charts.by_course]);

  // Configuración de Gráfica 3: Barras horizontales por Distribuidor
  const byDistributorData = useMemo(() => {
    const items = charts.by_distributor || [];
    return {
      labels: items.map((i) =>
        i.distributor.length > 24
          ? `${i.distributor.slice(0, 24)}…`
          : i.distributor,
      ),
      datasets: [
        {
          label: "Total asistentes",
          data: items.map((i) => i.total),
          backgroundColor: "#1B365D",
          borderRadius: 4,
        },
        {
          label: "Aprobados",
          data: items.map((i) => i.approved),
          backgroundColor: "#2E7D32",
          borderRadius: 4,
        },
      ],
    };
  }, [charts.by_distributor]);

  // Configuración de Gráfica 4: Por Capacitación / Instructor / Tendencia Mensual
  const secondaryBarOrLine = useMemo(() => {
    if (secondaryChartTab === 0) {
      const items = charts.by_training_topic || [];
      return {
        type: "bar",
        hasData: items.length > 0,
        data: {
          labels: items.map((i) => i.topic),
          datasets: [
            {
              label: "Aprobados",
              data: items.map((i) => i.approved),
              backgroundColor: "#1E88E5",
              borderRadius: 4,
            },
            {
              label: "No aprobados",
              data: items.map((i) => i.not_approved),
              backgroundColor: "#EF5350",
              borderRadius: 4,
            },
            {
              label: "Sin calificar",
              data: items.map((i) => i.pending),
              backgroundColor: "#B0BEC5",
              borderRadius: 4,
            },
          ],
        },
      };
    }

    if (secondaryChartTab === 1) {
      const items = charts.by_instructor || [];
      return {
        type: "bar",
        hasData: items.length > 0,
        data: {
          labels: items.map((i) => i.instructor_name),
          datasets: [
            {
              label: "Capacitados",
              data: items.map((i) => i.total),
              backgroundColor: "#1B365D",
              borderRadius: 4,
            },
            {
              label: "Aprobados",
              data: items.map((i) => i.approved),
              backgroundColor: "#43A047",
              borderRadius: 4,
            },
          ],
        },
      };
    }

    const trend = charts.monthly_trend || [];
    return {
      type: "line",
      hasData: trend.length > 0,
      data: {
        labels: trend.map((t) => t.label),
        datasets: [
          {
            label: "Total asistentes",
            data: trend.map((t) => t.total),
            borderColor: "#1B365D",
            backgroundColor: "rgba(27, 54, 93, 0.12)",
            fill: true,
            tension: 0.35,
          },
          {
            label: "Aprobados",
            data: trend.map((t) => t.approved),
            borderColor: "#2E7D32",
            backgroundColor: "rgba(46, 125, 50, 0.1)",
            fill: false,
            tension: 0.35,
          },
        ],
      },
    };
  }, [
    secondaryChartTab,
    charts.by_training_topic,
    charts.by_instructor,
    charts.monthly_trend,
  ]);

  return (
    <Layout>
      <Box sx={{ px: { xs: 1, sm: 2.5 }, py: 2, maxWidth: 1440, mx: "auto" }}>
        {/* Encabezado Ejecutivo */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, sm: 3 },
            mb: 2.5,
            borderRadius: 3,
            background:
              "linear-gradient(135deg, #1B365D 0%, #274C82 65%, #1E5B94 100%)",
            color: "#FFFFFF",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800, letterSpacing: 0.3 }}>
              Dashboard de Capacitación y Control de Asistencia
            </Typography>
            <Typography
              variant="body2"
              sx={{ color: "rgba(255,255,255,0.85)", mt: 0.5 }}
            >
              Seguimiento integral de participantes, cursos impartidos, distribuidores, calificaciones e índice de aprobación.
            </Typography>
          </Box>

          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, alignItems: "center" }}>
            <Chip
              size="small"
              label={`${generalCounts.courses} Cursos`}
              sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "#fff", fontWeight: 600 }}
            />
            <Chip
              size="small"
              label={`${generalCounts.reservations} Reservaciones`}
              sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "#fff", fontWeight: 600 }}
            />
            <Chip
              size="small"
              label={`${generalCounts.categories} Categorías`}
              sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "#fff", fontWeight: 600 }}
            />
            <Chip
              size="small"
              label={`${generalCounts.models} Modelos`}
              sx={{ bgcolor: "rgba(255,255,255,0.16)", color: "#fff", fontWeight: 600 }}
            />
            <Tooltip title="Actualizar indicadores">
              <IconButton
                size="small"
                onClick={fetchDashboard}
                sx={{
                  bgcolor: "rgba(255,255,255,0.2)",
                  color: "#fff",
                  "&:hover": { bgcolor: "rgba(255,255,255,0.32)" },
                }}
              >
                <RefreshIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        </Paper>

        {/* Barra compacta de accesos rápidos */}
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            gap: 1.2,
            mb: 2.5,
          }}
        >
          {quickLinks.map((item) => (
            <Button
              key={item.link}
              component={Link}
              to={item.link}
              startIcon={item.icon}
              sx={{
                bgcolor: item.bg,
                color: "#0F172A",
                fontWeight: 700,
                fontSize: 12.5,
                textTransform: "none",
                borderRadius: 2,
                px: 1.8,
                py: 0.8,
                border: "1px solid rgba(15,23,42,0.06)",
                "&:hover": {
                  filter: "brightness(0.96)",
                  transform: "translateY(-1px)",
                },
              }}
            >
              {item.title}
            </Button>
          ))}
        </Box>

        {/* Filtros Globales */}
        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 3,
            borderRadius: 3,
            border: "1px solid #E2E8F0",
            bgcolor: "#FFFFFF",
          }}
        >
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                select
                fullWidth
                size="small"
                label="Filtrar por Curso"
                value={filters.course_id}
                onChange={(e) => {
                  setPage(0);
                  setFilters({ ...filters, course_id: e.target.value });
                }}
              >
                <MenuItem value="">Todos los cursos</MenuItem>
                {filterOptions.courses.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.title}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <TextField
                select
                fullWidth
                size="small"
                label="Filtrar por Instructor"
                value={filters.instructor_id}
                onChange={(e) => {
                  setPage(0);
                  setFilters({ ...filters, instructor_id: e.target.value });
                }}
              >
                <MenuItem value="">Todos los instructores</MenuItem>
                {filterOptions.instructors.map((inst) => (
                  <MenuItem key={inst.id} value={inst.id}>
                    {inst.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6} md={2.5}>
              <TextField
                select
                fullWidth
                size="small"
                label="Distribuidor"
                value={filters.distributor}
                onChange={(e) => {
                  setPage(0);
                  setFilters({ ...filters, distributor: e.target.value });
                }}
              >
                <MenuItem value="">Todos los distribuidores</MenuItem>
                {filterOptions.distributors.map((dist) => (
                  <MenuItem key={dist} value={dist}>
                    {dist}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6} md={2.5}>
              <TextField
                select
                fullWidth
                size="small"
                label="Tema / Capacitación"
                value={filters.training_topic}
                onChange={(e) => {
                  setPage(0);
                  setFilters({ ...filters, training_topic: e.target.value });
                }}
              >
                <MenuItem value="">Todas las capacitaciones</MenuItem>
                {filterOptions.training_topics.map((topic) => (
                  <MenuItem key={topic} value={topic}>
                    {topic}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} md={1} sx={{ display: "flex", justifyContent: "flex-end" }}>
              <Tooltip title="Limpiar filtros">
                <span>
                  <Button
                    variant="outlined"
                    size="small"
                    disabled={!hasActiveFilters && !searchQuery && statusFilter === "ALL"}
                    onClick={handleClearFilters}
                    sx={{
                      minWidth: 42,
                      py: 0.9,
                      borderColor: "#CBD5E1",
                      color: "#475569",
                    }}
                  >
                    <FilterAltOffIcon fontSize="small" />
                  </Button>
                </span>
              </Tooltip>
            </Grid>
          </Grid>
        </Paper>

        {/* Tarjetas KPI de Capacitación */}
        <Grid container spacing={2.2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={4} lg={2}>
            <KpiCard
              title="Total Asistentes"
              value={kpis.total_participants}
              subtitle="Participantes registrados"
              icon={<GroupIcon />}
              accentColor="#1B365D"
              bgAccent="#EEF2FF"
            />
          </Grid>

          <Grid item xs={12} sm={6} md={4} lg={2}>
            <KpiCard
              title="Aprobados (≥ 8)"
              value={kpis.approved_count}
              subtitle={
                kpis.evaluated_count > 0
                  ? `${kpis.approval_rate}% de aprobación`
                  : "Sin evaluados aún"
              }
              icon={<CheckCircleOutlineIcon />}
              accentColor="#2E7D32"
              bgAccent="#E8F5E9"
            />
          </Grid>

          <Grid item xs={12} sm={6} md={4} lg={2}>
            <KpiCard
              title="No Aprobados (< 8)"
              value={kpis.not_approved_count}
              subtitle={`${kpis.pending_grade_count} pendientes de calificar`}
              icon={<HighlightOffIcon />}
              accentColor="#C62828"
              bgAccent="#FFEBEE"
            />
          </Grid>

          <Grid item xs={12} sm={6} md={4} lg={2}>
            <KpiCard
              title="Promedio General"
              value={kpis.average_grade !== null ? kpis.average_grade : "—"}
              subtitle={`${kpis.evaluated_count} calificaciones capturadas`}
              icon={<EmojiEventsIcon />}
              accentColor="#F57C00"
              bgAccent="#FFF3E0"
            />
          </Grid>

          <Grid item xs={12} sm={6} md={4} lg={2}>
            <KpiCard
              title="Distribuidores"
              value={kpis.unique_distributors}
              subtitle="Distribuidores capacitados"
              icon={<BusinessIcon />}
              accentColor="#0277BD"
              bgAccent="#E1F5FE"
            />
          </Grid>

          <Grid item xs={12} sm={6} md={4} lg={2}>
            <KpiCard
              title="Listas Cargadas"
              value={`${kpis.courses_with_attendance_count}/${kpis.completed_courses_count}`}
              subtitle={
                kpis.courses_pending_attendance_count > 0
                  ? `${kpis.courses_pending_attendance_count} cursos sin lista aún`
                  : "Todos los realizados al día"
              }
              icon={<AssignmentTurnedInIcon />}
              accentColor="#6A1B9A"
              bgAccent="#F3E5F5"
            />
          </Grid>
        </Grid>

        {/* Sección de Gráficas Analíticas */}
        <Grid container spacing={2.5} sx={{ mb: 3.5 }}>
          {/* Gráfica 1: Dona de Estatus */}
          <Grid item xs={12} md={4}>
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: 3,
                border: "1px solid #E2E8F0",
                height: "100%",
              }}
            >
              <Typography variant="subtitle1" fontWeight={800} color="#1B365D">
                Estatus de Evaluación
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Criterio oficial: Calificación ≥ 8 Aprobado
              </Typography>

              {kpis.total_participants > 0 ? (
                <Box sx={{ height: 270, mt: 1.5 }}>
                  <Doughnut
                    data={statusDoughnutData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      cutout: "60%",
                      plugins: {
                        legend: { position: "bottom" },
                      },
                    }}
                  />
                </Box>
              ) : (
                <EmptyChartPlaceholder text="Aún no hay participantes importados para graficar estatus." />
              )}
            </Paper>
          </Grid>

          {/* Gráfica 2: Participantes por Curso */}
          <Grid item xs={12} md={8}>
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: 3,
                border: "1px solid #E2E8F0",
                height: "100%",
              }}
            >
              <Typography variant="subtitle1" fontWeight={800} color="#1B365D">
                Asistencia y Resultados por Curso
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Comparativa de asistentes aprobados, no aprobados y pendientes por curso
              </Typography>

              {(charts.by_course || []).length > 0 ? (
                <Box sx={{ height: 270, mt: 1.5 }}>
                  <Bar
                    data={byCourseBarData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: { position: "top" },
                      },
                      scales: {
                        x: { stacked: true },
                        y: {
                          stacked: true,
                          beginAtZero: true,
                          ticks: { precision: 0 },
                        },
                      },
                    }}
                  />
                </Box>
              ) : (
                <EmptyChartPlaceholder text="Sin datos de asistencia por curso con los filtros seleccionados." />
              )}
            </Paper>
          </Grid>

          {/* Gráfica 3: Top Distribuidores */}
          <Grid item xs={12} md={6}>
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: 3,
                border: "1px solid #E2E8F0",
                height: "100%",
              }}
            >
              <Typography variant="subtitle1" fontWeight={800} color="#1B365D">
                Participación por Distribuidor
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Personal capacitado frente a personal aprobado por distribuidor
              </Typography>

              {(charts.by_distributor || []).length > 0 ? (
                <Box sx={{ height: 270, mt: 1.5 }}>
                  <Bar
                    data={byDistributorData}
                    options={{
                      indexAxis: "y",
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: { position: "top" },
                      },
                      scales: {
                        x: { beginAtZero: true, ticks: { precision: 0 } },
                      },
                    }}
                  />
                </Box>
              ) : (
                <EmptyChartPlaceholder text="Sin registros de distribuidores aún." />
              )}
            </Paper>
          </Grid>

          {/* Gráfica 4: Capacitación / Instructor / Tendencia */}
          <Grid item xs={12} md={6}>
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: 3,
                border: "1px solid #E2E8F0",
                height: "100%",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 1,
                  mb: 1,
                }}
              >
                <Typography variant="subtitle1" fontWeight={800} color="#1B365D">
                  Desglose de Capacitación
                </Typography>

                <Tabs
                  value={secondaryChartTab}
                  onChange={(_, v) => setSecondaryChartTab(v)}
                  sx={{
                    minHeight: 32,
                    "& .MuiTab-root": {
                      minHeight: 32,
                      py: 0.4,
                      px: 1.2,
                      fontSize: 12,
                      textTransform: "none",
                      fontWeight: 700,
                    },
                  }}
                >
                  <Tab label="Por Tema" />
                  <Tab label="Por Instructor" />
                  <Tab label="Mensual" />
                </Tabs>
              </Box>

              {secondaryBarOrLine.hasData ? (
                <Box sx={{ height: 265, mt: 1 }}>
                  {secondaryBarOrLine.type === "line" ? (
                    <Line
                      data={secondaryBarOrLine.data}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { position: "top" } },
                        scales: {
                          y: { beginAtZero: true, ticks: { precision: 0 } },
                        },
                      }}
                    />
                  ) : (
                    <Bar
                      data={secondaryBarOrLine.data}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { position: "top" } },
                        scales: {
                          x: { stacked: secondaryChartTab === 0 },
                          y: {
                            stacked: secondaryChartTab === 0,
                            beginAtZero: true,
                            ticks: { precision: 0 },
                          },
                        },
                      }}
                    />
                  )}
                </Box>
              ) : (
                <EmptyChartPlaceholder text="Sin información disponible para esta vista." />
              )}
            </Paper>
          </Grid>
        </Grid>

        {/* Tabla Maestra: ¿Quién estuvo y en qué curso? + Control de Cursos Realizados */}
        <Paper
          elevation={0}
          sx={{
            borderRadius: 3,
            border: "1px solid #E2E8F0",
            overflow: "hidden",
            bgcolor: "#FFFFFF",
          }}
        >
          <Box
            sx={{
              px: 2.5,
              pt: 2,
              bgcolor: "#F8FAFC",
              borderBottom: "1px solid #E2E8F0",
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 2,
            }}
          >
            <Tabs
              value={tableTab}
              onChange={(_, v) => setTableTab(v)}
              sx={{
                "& .MuiTab-root": {
                  textTransform: "none",
                  fontWeight: 800,
                  fontSize: 14,
                },
              }}
            >
              <Tab
                label={`Registro General de Asistentes (${filteredParticipants.length})`}
              />
              <Tab
                label={`Cursos Realizados y Estado de Listas (${recentSessions.length})`}
              />
            </Tabs>

            {loading && <CircularProgress size={20} sx={{ mb: 1 }} />}
          </Box>

          {tableTab === 0 ? (
            <Box sx={{ p: 2.5 }}>
              {/* Buscador en tiempo real */}
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 2,
                  mb: 2,
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <TextField
                  size="small"
                  placeholder="Buscar por nombre del participante, curso, distribuidor, puesto, capacitación o instructor..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(0);
                  }}
                  sx={{ minWidth: { xs: "100%", md: 460 } }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" sx={{ color: "#64748B" }} />
                      </InputAdornment>
                    ),
                  }}
                />

                <TextField
                  select
                  size="small"
                  label="Estatus de aprobación"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(0);
                  }}
                  sx={{ minWidth: 190 }}
                >
                  <MenuItem value="ALL">Todos los estatus</MenuItem>
                  <MenuItem value="Aprobado">Aprobados (≥ 8)</MenuItem>
                  <MenuItem value="No aprobado">No aprobados (&lt; 8)</MenuItem>
                  <MenuItem value="Sin calificar">Sin calificar</MenuItem>
                </TextField>
              </Box>

              <TableContainer sx={{ border: "1px solid #E2E8F0", borderRadius: 2 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: "#1B365D" }}>
                      <TableCell sx={{ color: "#fff", fontWeight: 700, py: 1.4 }}>
                        Participante / Puesto
                      </TableCell>
                      <TableCell sx={{ color: "#fff", fontWeight: 700, py: 1.4 }}>
                        Distribuidor
                      </TableCell>
                      <TableCell sx={{ color: "#fff", fontWeight: 700, py: 1.4 }}>
                        Curso Impartido
                      </TableCell>
                      <TableCell sx={{ color: "#fff", fontWeight: 700, py: 1.4 }}>
                        Capacitación
                      </TableCell>
                      <TableCell sx={{ color: "#fff", fontWeight: 700, py: 1.4 }}>
                        Instructor
                      </TableCell>
                      <TableCell sx={{ color: "#fff", fontWeight: 700, py: 1.4 }}>
                        Fecha y Lugar
                      </TableCell>
                      <TableCell
                        align="center"
                        sx={{ color: "#fff", fontWeight: 700, py: 1.4 }}
                      >
                        Calif.
                      </TableCell>
                      <TableCell
                        align="center"
                        sx={{ color: "#fff", fontWeight: 700, py: 1.4 }}
                      >
                        Estatus
                      </TableCell>
                      <TableCell
                        align="center"
                        sx={{ color: "#fff", fontWeight: 700, py: 1.4 }}
                      >
                        Ficha
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedParticipants.length > 0 ? (
                      paginatedParticipants.map((p, idx) => (
                        <TableRow
                          key={p.id || idx}
                          sx={{
                            "&:nth-of-type(even)": { bgcolor: "#F8FAFC" },
                            "&:hover": { bgcolor: "#EBF3FC" },
                          }}
                        >
                          <TableCell>
                            <Typography variant="body2" fontWeight={700} color="#0F172A">
                              {p.full_name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {p.position || "Sin puesto especificado"}
                            </Typography>
                          </TableCell>

                          <TableCell>
                            <Typography variant="body2" fontWeight={600}>
                              {p.distributor_display}
                            </Typography>
                          </TableCell>

                          <TableCell>
                            <Typography variant="body2" fontWeight={600} color="#1B365D">
                              {p.course_title}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {p.modality}
                            </Typography>
                          </TableCell>

                          <TableCell>
                            {p.training_topic ? (
                              <Chip
                                size="small"
                                label={p.training_topic}
                                sx={{
                                  bgcolor: "#EEF2FF",
                                  color: "#1B365D",
                                  fontWeight: 600,
                                  fontSize: 11.5,
                                }}
                              />
                            ) : (
                              <Typography variant="caption" color="text.disabled">
                                —
                              </Typography>
                            )}
                          </TableCell>

                          <TableCell>
                            <Typography variant="body2">{p.instructor_name}</Typography>
                          </TableCell>

                          <TableCell>
                            <Typography variant="body2" fontWeight={500}>
                              {p.date_display || "—"}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {p.location_display || ""}
                            </Typography>
                          </TableCell>

                          <TableCell align="center">
                            {p.grade !== null && p.grade !== undefined ? (
                              <Typography
                                variant="body2"
                                fontWeight={800}
                                color={Number(p.grade) >= 8 ? "#1B5E20" : "#C62828"}
                              >
                                {Number(p.grade)}
                              </Typography>
                            ) : (
                              <Typography variant="caption" color="text.disabled">
                                —
                              </Typography>
                            )}
                          </TableCell>

                          <TableCell align="center">
                            {renderStatusChip(p.computed_status)}
                          </TableCell>

                          <TableCell align="center">
                            {p.schedule_id && (
                              <Tooltip title="Abrir ficha completa de asistencia">
                                <IconButton
                                  size="small"
                                  component={Link}
                                  to={`/Agenda/${p.schedule_id}`}
                                  sx={{ color: "#1B365D" }}
                                >
                                  <VisibilityIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={9} align="center" sx={{ py: 5 }}>
                          <Typography variant="body1" fontWeight={600} color="#475569">
                            {participants.length === 0
                              ? "Aún no hay listas de asistencia importadas."
                              : "No se encontraron participantes que coincidan con tu búsqueda."}
                          </Typography>
                          {participants.length === 0 && (
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                              Ve a Cursos Reservados, marca un curso como realizado y sube su archivo Excel de asistencia para visualizar toda la analítica aquí.
                            </Typography>
                          )}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              <TablePagination
                component="div"
                count={filteredParticipants.length}
                page={page}
                onPageChange={(_, newPage) => setPage(newPage)}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={(e) => {
                  setRowsPerPage(parseInt(e.target.value, 10));
                  setPage(0);
                }}
                rowsPerPageOptions={[10, 25, 50]}
                labelRowsPerPage="Filas por página:"
              />
            </Box>
          ) : (
            <Box sx={{ p: 2.5 }}>
              <TableContainer sx={{ border: "1px solid #E2E8F0", borderRadius: 2 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: "#1B365D" }}>
                      <TableCell sx={{ color: "#fff", fontWeight: 700, py: 1.4 }}>
                        Curso Realizado
                      </TableCell>
                      <TableCell sx={{ color: "#fff", fontWeight: 700, py: 1.4 }}>
                        Instructor
                      </TableCell>
                      <TableCell sx={{ color: "#fff", fontWeight: 700, py: 1.4 }}>
                        Cliente / Distribuidor
                      </TableCell>
                      <TableCell sx={{ color: "#fff", fontWeight: 700, py: 1.4 }}>
                        Fecha y Lugar
                      </TableCell>
                      <TableCell
                        align="center"
                        sx={{ color: "#fff", fontWeight: 700, py: 1.4 }}
                      >
                        Lista de Asistencia
                      </TableCell>
                      <TableCell
                        align="center"
                        sx={{ color: "#fff", fontWeight: 700, py: 1.4 }}
                      >
                        Acción
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {recentSessions.length > 0 ? (
                      recentSessions.map((s) => (
                        <TableRow
                          key={s.reservation_id}
                          sx={{ "&:hover": { bgcolor: "#EBF3FC" } }}
                        >
                          <TableCell>
                            <Typography variant="body2" fontWeight={700} color="#1B365D">
                              {s.course_title}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {s.modality}
                            </Typography>
                          </TableCell>
                          <TableCell>{s.instructor_name}</TableCell>
                          <TableCell>{s.client_name}</TableCell>
                          <TableCell>
                            <Typography variant="body2">{s.date_display}</Typography>
                            <Typography variant="caption" color="text.secondary">
                              {s.location_display}
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            <Chip
                              size="small"
                              label={
                                s.has_attendance_list
                                  ? `${s.participants_count} asistentes`
                                  : "Pendiente de subir"
                              }
                              sx={{
                                fontWeight: 700,
                                bgcolor: s.has_attendance_list
                                  ? "#E8F5E9"
                                  : "#FFF3E0",
                                color: s.has_attendance_list
                                  ? "#1B5E20"
                                  : "#E65100",
                              }}
                            />
                          </TableCell>
                          <TableCell align="center">
                            {s.schedule_id && (
                              <Button
                                size="small"
                                variant="outlined"
                                component={Link}
                                to={`/Agenda/${s.schedule_id}`}
                                sx={{
                                  textTransform: "none",
                                  fontWeight: 700,
                                  borderColor: "#1B365D",
                                  color: "#1B365D",
                                }}
                              >
                                {s.has_attendance_list ? "Ver Ficha" : "Subir Lista"}
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                          <Typography variant="body2" color="text.secondary">
                            No hay cursos marcados como realizados todavía.
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}
        </Paper>
      </Box>
    </Layout>
  );
};

export default Inicio;
