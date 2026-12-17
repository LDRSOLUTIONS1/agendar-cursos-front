import React, { useCallback, useEffect, useReducer } from "react";
import AuthContext from "./AuthContext";
import AuthReducer from "./AuthReducer";
import clientAxios from "../../config/Axios";
import MethodGet, { MethodPost } from "../../config/service";
import tokenAuth from "../../config/TokenAuth";
import headerConfig from "../../config/imageHeaders";
import { IS_JWT_AUTH, INTRANET_LOGIN_URL } from "../../config/AuthConfig";
import {
  clearStoredSession,
  getStoredAuthSource,
  isHandlingSessionTermination,
  isIntranetStoredSession,
  resetSessionTermination,
  setStoredAuthSource,
  subscribeSessionExpired,
  triggerSessionExpired,
  triggerSessionUserChanged,
} from "../../config/SessionManager";
import Swal from "sweetalert2";

import {
  OBTENER_USUARIO,
  LOGIN_EXITOSO,
  LOGIN_ERROR,
  REGISTRO_EXITOSO,
  SHOW_ERRORS_API,
  CERRAR_SESION,
  GET_USER_ME,
  USER_CHANGEPASSWORD,
  UPDATE_INFO,
} from "../../types";

const AuthState = (props) => {
  const initialState = {
    token: localStorage.getItem("token"),
    autenticado: false,
    usuario: {},
    User: {},
    user_me: null,
    cargando: true,
    success: false,
    sessionExpired: false,
  };

  const [state, dispatch] = useReducer(AuthReducer, initialState);

  useEffect(() => {
    return subscribeSessionExpired(() => {
      dispatch({
        type: LOGIN_ERROR,
      });
    });
  }, []);

  const fetchAuthenticatedUser = useCallback(async () => {
    const { data } = await clientAxios.get("/user", {
      headers: { "X-Skip-Session-Interceptor": "1" },
    });

    localStorage.setItem("type_user", data.type_user);
    localStorage.setItem("user_id", data.id);

    if (data.auth_source) {
      setStoredAuthSource(data.auth_source);
    } else if (!getStoredAuthSource()) {
      setStoredAuthSource("credentials");
    }

    dispatch({
      type: OBTENER_USUARIO,
      payload: data,
    });

    return data;
  }, []);

  const usuarioAutenticado = useCallback(async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      dispatch({
        type: LOGIN_ERROR,
      });
      return;
    }

    tokenAuth(token);

    try {
      await fetchAuthenticatedUser();
    } catch (error) {
      const code = error?.response?.data?.code;
      const message = error?.response?.data?.message;

      if (code === "INTRANET_USER_MISMATCH") {
        triggerSessionUserChanged();
        return;
      }

      if (
        code === "INTRANET_SESSION_EXPIRED" ||
        (IS_JWT_AUTH && isIntranetStoredSession())
      ) {
        triggerSessionExpired(message);
        return;
      }

      clearStoredSession();
      dispatch({
        type: LOGIN_ERROR,
      });
    }
  }, [fetchAuthenticatedUser]);

  const cameFromIntranetReferrer = useCallback(() => {
    try {
      if (!document.referrer) {
        return false;
      }
      const intranetHost = new URL(INTRANET_LOGIN_URL).hostname.toLowerCase();
      const referrerHost = new URL(document.referrer).hostname.toLowerCase();
      return referrerHost === intranetHost;
    } catch (e) {
      return false;
    }
  }, []);

  const loginWithIntranetCookie = useCallback(
    async ({ silentIfUnauthenticated = true } = {}) => {
      try {
        const { data } = await clientAxios.post("/login/intranet", null);

        resetSessionTermination();
        localStorage.setItem("token", data.token);
        if (data?.user?.type_user !== undefined && data?.user?.type_user !== null) {
          localStorage.setItem("type_user", data.user.type_user);
        }
        if (data?.user?.id !== undefined && data?.user?.id !== null) {
          localStorage.setItem("user_id", data.user.id);
        }
        setStoredAuthSource(data.auth_source || "intranet");
        tokenAuth(data.token);

        await fetchAuthenticatedUser();
      } catch (error) {
        const status = error?.response?.status;
        const code = error?.response?.data?.code;
        const message = error?.response?.data?.message;

        if (code === "INTRANET_SESSION_EXPIRED") {
          triggerSessionExpired(message);
          return;
        }

        if (status === 401 || code === "INTRANET_COOKIE_MISSING") {
          if (!silentIfUnauthenticated || cameFromIntranetReferrer()) {
            triggerSessionExpired(message);
            return;
          }

          clearStoredSession();
          dispatch({
            type: LOGIN_ERROR,
          });
          return;
        }

        clearStoredSession();
        dispatch({
          type: LOGIN_ERROR,
        });
      }
    },
    [cameFromIntranetReferrer, fetchAuthenticatedUser],
  );

  const initializeJwtSession = useCallback(async () => {
    const existingToken = localStorage.getItem("token");
    const wasIntranetSession = isIntranetStoredSession();

    if (existingToken) {
      tokenAuth(existingToken);

      try {
        await fetchAuthenticatedUser();
        return;
      } catch (error) {
        const code = error?.response?.data?.code;
        const message = error?.response?.data?.message;

        if (code === "INTRANET_USER_MISMATCH") {
          triggerSessionUserChanged();
          return;
        }

        if (code === "INTRANET_SESSION_EXPIRED") {
          triggerSessionExpired(message);
          return;
        }

        clearStoredSession();

        if (wasIntranetSession) {
          await loginWithIntranetCookie({ silentIfUnauthenticated: false });
          return;
        }
      }
    }

    // Modo híbrido: si viene desde Intranet con cookie válida, inicia sesión automáticamente;
    // si es cliente externo sin cookie, deja disponible el Login normal sin alerta ni redirección.
    await loginWithIntranetCookie({ silentIfUnauthenticated: true });
  }, [fetchAuthenticatedUser, loginWithIntranetCookie]);

  const verifyIntranetSession = useCallback(async () => {
    if (
      !IS_JWT_AUTH ||
      !isIntranetStoredSession() ||
      isHandlingSessionTermination()
    ) {
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      triggerSessionExpired();
      return;
    }

    tokenAuth(token);

    try {
      await clientAxios.get("/session/check");
    } catch (error) {
      // Los errores 401 de sesión expirada o cambio de usuario son atendidos
      // por el interceptor global de Axios. Errores de red transitorios no expulsan.
    }
  }, []);

  const iniciarSesion = (datos) => {
    let url = "/login";
    MethodPost(url, datos)
      .then((res) => {
        resetSessionTermination();
        localStorage.setItem("token", res.data.token);
        if (res.data?.user?.type_user !== undefined && res.data?.user?.type_user !== null) {
          localStorage.setItem("type_user", res.data.user.type_user);
        }
        if (res.data?.user?.id !== undefined && res.data?.user?.id !== null) {
          localStorage.setItem("user_id", res.data.user.id);
        }
        setStoredAuthSource(res.data.auth_source || "credentials");
        tokenAuth(res.data.token);
        dispatch({
          type: LOGIN_EXITOSO,
          payload: res.data,
        });
        usuarioAutenticado();
      })
      .catch((error) => {
        let mensaje = "Ocurrió un error inesperado";

        if (error.response && error.response.data) {
          const data = error.response.data;

          if (data.errors) {
            mensaje = Object.values(data.errors).flat().join("\n");
            Swal.fire({
              title: "Error",
              icon: "warning",
              text: mensaje,
            });
          } else if (data.error) {
            mensaje = data.error + (data.message ? `: ${data.message}` : "");
            Swal.fire({
              title: "Credenciales incorrectas.",
              icon: "warning",
              text: mensaje,
            });
          }
        } else {
          Swal.fire({
            title: "Error",
            icon: "error",
            text: mensaje,
          });
        }
        dispatch({
          type: SHOW_ERRORS_API,
        });
      });
  };

  const loginExterno = useCallback(
    async (collaborator_number) => {
      if (!collaborator_number && IS_JWT_AUTH) {
        await initializeJwtSession();
        return;
      }

      try {
        const { data } = await MethodPost(`/login/${collaborator_number}`);

        resetSessionTermination();
        localStorage.setItem("token", data.token);
        if (data?.user?.type_user !== undefined && data?.user?.type_user !== null) {
          localStorage.setItem("type_user", data.user.type_user);
        }
        if (data?.user?.id !== undefined && data?.user?.id !== null) {
          localStorage.setItem("user_id", data.user.id);
        }
        setStoredAuthSource(data.auth_source || "collaborator");
        tokenAuth(data.token);

        await usuarioAutenticado();
      } catch (error) {
        console.error("Error al autenticar externamente:", error);
        clearStoredSession();
        dispatch({
          type: LOGIN_ERROR,
        });
      }
    },
    [initializeJwtSession, usuarioAutenticado],
  );

  const Register = (datos) => {
    let url = "/register";
    MethodPost(url, datos)
      .then((res) => {
        const token = res.data.token;
        resetSessionTermination();
        localStorage.setItem("token", token);
        setStoredAuthSource(res.data.auth_source || "credentials");
        tokenAuth(token);
        dispatch({
          type: REGISTRO_EXITOSO,
          payload: res.data,
        });
        Swal.fire({
          title: "¡Registro exitoso!",
          text: "Su cuenta ha sido creada correctamente.",
          icon: "success",
        });
        usuarioAutenticado();
      })
      .catch((error) => {
        if (
          error.response &&
          error.response.data &&
          error.response.data.errors
        ) {
          const errores = error.response.data.errors;
          const mensajes = Object.values(errores).flat().join("\n");

          Swal.fire({
            title: "Error",
            icon: "warning",
            text: mensajes,
          });
        } else {
          Swal.fire({
            title: "Error",
            icon: "error",
            text: "Ocurrió un error inesperado",
          });
        }
      });
  };

  const cerrarSesion = () => {
    Swal.fire({
      title: "¿Cerrar sesión?",
      text: "Se cerrará tu sesión actual",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "Sí, cerrar sesión",
      cancelButtonText: "Cancelar",
    }).then((result) => {
      if (result.isConfirmed) {
        clearStoredSession();
        dispatch({
          type: CERRAR_SESION,
        });

        Swal.fire({
          title: "Sesión cerrada",
          text: "Has cerrado sesión correctamente",
          icon: "success",
          timer: 1500,
          showConfirmButton: false,
        }).then(() => {
          window.location.href = "/";
        });
      }
    });
  };

  const UserMe = () => {
    let url = "/me";
    MethodGet(url)
      .then((res) => {
        dispatch({
          type: GET_USER_ME,
          payload: res.data,
        });
      })
      .catch((error) => {
        console.log(error);
      });
  };

  const ChangePasswordUser = (datos) => {
    let url = "/resetPassword";
    MethodPost(url, datos)
      .then(() => {
        Swal.fire({
          title: "Contraseña",
          text: "Modificada correctamente",
          icon: "success",
        });
        dispatch({
          type: USER_CHANGEPASSWORD,
        });
      })
      .catch((error) => {
        let mensaje = "Error desconocido";
        if (error.response) {
          if (error.response.status === 422 && error.response.data.errors) {
            const errores = error.response.data.errors;
            mensaje = Object.values(errores)[0][0];
          } else if (error.response.data.error) {
            mensaje = error.response.data.error;
          }
        }
        Swal.fire({
          title: "Error",
          icon: "warning",
          text: mensaje,
        });
        dispatch({
          type: SHOW_ERRORS_API,
        });
      });
  };

  const EditInfo = (data) => {
    let url = `/updateProfile`;
    MethodPost(url, data)
      .then((res) => {
        Swal.fire({
          title: "Información",
          text: "Modificada correctamente",
          icon: "success",
        });
        dispatch({
          type: UPDATE_INFO,
          payload: res.data,
        });
      })
      .catch((error) => {
        Swal.fire({
          title: "Error",
          text: error?.response?.data?.message || "No se pudo actualizar la información.",
          icon: "error",
        });
        dispatch({
          type: SHOW_ERRORS_API,
        });
      });
  };

  const ChangePhoto = (data) => {
    Swal.fire({
      title: "¿Estás seguro de que quieres agregar esta imagen?",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#2563eb",
      cancelButtonColor: "#ef4444",
      confirmButtonText: "Sí, agregar",
      cancelButtonText: "Cancelar",
    }).then((result) => {
      if (result.isConfirmed) {
        const formData = new FormData();
        formData.append("image", data.image);
        MethodPost("/profile/image/update", formData, { headerConfig })
          .then((res) => {
            Swal.fire({
              title: "Foto actualizada",
              text:
                res.data?.message ||
                "Imagen de perfil modificada correctamente",
              icon: "success",
            }).then(() => window.location.reload());
          })
          .catch((error) => {
            if (error.response) {
              const { status, data } = error.response;
              if (status === 422 && data.errors) {
                const messages = Object.values(data.errors).flat().join("\n");
                Swal.fire({
                  title: "Error de validación",
                  icon: "warning",
                  text: messages,
                });
              } else if (status === 500) {
                Swal.fire({
                  title: "Error del servidor",
                  icon: "error",
                  text:
                    data.message || "Error al actualizar la imagen de perfil.",
                });
              } else {
                Swal.fire({
                  title: "Error",
                  icon: "error",
                  text: data.message || "No se pudo subir la imagen.",
                });
              }
            } else {
              Swal.fire({
                title: "Error de conexión",
                icon: "error",
                text: "No se pudo conectar con el servidor.",
              });
            }
          });
      }
    });
  };

  const ResetPassword = (datos) => {
    let url = "/forgotPassword";
    MethodPost(url, datos)
      .then(() => {
        Swal.fire({
          title: "Verificado",
          text: "Se ha enviado un correo electrónico con tu nueva contraseña generada.",
          icon: "success",
        }).then(() => {
          window.location.href = "/";
        });
      })
      .catch((error) => {
        Swal.fire({
          title: "Error",
          text: error?.response?.data?.error || "Ocurrió un error al recuperar la contraseña.",
          icon: "error",
        });
      });
  };

  return (
    <AuthContext.Provider
      value={{
        token: state.token,
        autenticado: state.autenticado,
        usuario: state.usuario,
        user_me: state.user_me,
        success: state.success,
        cargando: state.cargando,
        Register,
        iniciarSesion,
        loginExterno,
        usuarioAutenticado,
        initializeJwtSession,
        verifyIntranetSession,
        cerrarSesion,
        UserMe,
        ChangePasswordUser,
        EditInfo,
        ChangePhoto,
        ResetPassword,
      }}
    >
      {props.children}
    </AuthContext.Provider>
  );
};

export default AuthState;
