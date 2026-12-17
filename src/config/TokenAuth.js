import clienteAxios from "./Axios";

const tokenAuth = (token) => {
  if (token) {
    clienteAxios.defaults.headers.Authorization = `Bearer ${token}`;
    if (clienteAxios.defaults.headers.common) {
      clienteAxios.defaults.headers.common.Authorization = `Bearer ${token}`;
    }
  } else {
    delete clienteAxios.defaults.headers.Authorization;
    if (clienteAxios.defaults.headers.common) {
      delete clienteAxios.defaults.headers.common.Authorization;
    }
  }
};

export default tokenAuth;
