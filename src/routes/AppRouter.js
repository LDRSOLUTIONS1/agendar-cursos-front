import React, { useContext, useEffect, useRef } from "react";
import { BrowserRouter as Router, Switch, Redirect } from "react-router-dom";
import { PublicRouter } from "./PublicRouter";
import Login from "../components/Auth/Login";
import Register from "../components/Auth/Register";
import { PrivateRouter } from "./PrivateRoute";
import AuthContext from "../context/Auth/AuthContext";
import { Grid } from "@mui/material";
import LoadingComponent from "../components/loading/LoadingComponent";
import ResetPassword from "../components/Auth/ResetPassword";
import {
  IS_JWT_AUTH,
  SESSION_CHECK_INTERVAL_MS,
  SESSION_CHECK_MIN_GAP_MS,
} from "../config/AuthConfig";
import { isIntranetStoredSession } from "../config/SessionManager";

import AdminRoutes from "./AdminRoutes";
import InstructorRoutes from "./InstructorRoutes";
import AlumnoRoutes from "./AlumnoRoutes";
import SubAdminRouter from "./SubAdminRouter";
import CorporativoRoutes from "./CorporativoRoutes";
import CursosPublicos from "../containers/CursosPublicos/CursosPublicos";

const AppRouter = () => {
  const {
    autenticado,
    usuario,
    usuarioAutenticado,
    cargando,
    loginExterno,
    initializeJwtSession,
    verifyIntranetSession,
    errorAuth,
  } = useContext(AuthContext);

  const authInitializedRef = useRef(false);
  const lastSessionCheckRef = useRef(Date.now());

  const location = window.location;
  const params = new URLSearchParams(location.search);
  const collaborator_number = params.get("collaborator_number");

  useEffect(() => {
    if (authInitializedRef.current) {
      return;
    }
    authInitializedRef.current = true;

    if (IS_JWT_AUTH) {
      initializeJwtSession();
      return;
    }

    if (collaborator_number) {
      loginExterno(collaborator_number);
    } else {
      usuarioAutenticado();
    }
  }, [
    collaborator_number,
    initializeJwtSession,
    loginExterno,
    usuarioAutenticado,
  ]);

  useEffect(() => {
    if (!IS_JWT_AUTH || !autenticado || !isIntranetStoredSession()) {
      return undefined;
    }

    lastSessionCheckRef.current = Date.now();

    const runSessionCheck = (force = false) => {
      if (document.visibilityState === "hidden") {
        return;
      }

      const now = Date.now();
      if (
        !force &&
        now - lastSessionCheckRef.current < SESSION_CHECK_MIN_GAP_MS
      ) {
        return;
      }

      lastSessionCheckRef.current = now;
      verifyIntranetSession();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        runSessionCheck(false);
      }
    };

    const handleWindowFocus = () => {
      runSessionCheck(false);
    };

    const intervalId = window.setInterval(() => {
      runSessionCheck(true);
    }, SESSION_CHECK_INTERVAL_MS);

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleWindowFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [autenticado, verifyIntranetSession]);

  if (cargando) {
    return (
      <Grid item xs={12}>
        <LoadingComponent />
      </Grid>
    );
  }

  if (!autenticado && errorAuth && collaborator_number) {
    return <Redirect to="/" />;
  }

  const type_user = String(
    usuario?.type_user ?? localStorage.getItem("type_user") ?? "",
  );

  let PrivateComponent = null;
  if (type_user === "1") PrivateComponent = AdminRoutes;
  if (type_user === "2") PrivateComponent = InstructorRoutes;
  if (type_user === "3") PrivateComponent = AlumnoRoutes;
  if (type_user === "6") PrivateComponent = SubAdminRouter;
  if (type_user === "7") PrivateComponent = CorporativoRoutes;

  return (
    <Router>
      <Switch>
        <PublicRouter
          exact
          path="/"
          component={Login}
          isAuthenticated={autenticado}
        />
        <PublicRouter
          exact
          path="/registrarme"
          component={Register}
          isAuthenticated={autenticado}
        />
        <PublicRouter
          exact
          path="/olvidaste-tu-contraseña"
          component={ResetPassword}
          isAuthenticated={autenticado}
        />
        <PublicRouter
          exact
          path="/cursos-publicos"
          component={CursosPublicos}
          isAuthenticated={false}
        />
        {autenticado && PrivateComponent && (
          <Redirect exact from="/" to="/Perfil" />
        )}
        {PrivateComponent && (
          <PrivateRouter
            path="/"
            component={PrivateComponent}
            isAuthenticated={autenticado}
          />
        )}
      </Switch>
    </Router>
  );
};

export default AppRouter;
