
import React from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { ToastContainer } from "react-toastify";

import { store } from "./app/store";
import App from "./App";
import "./index.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./components/ui/ui.css";
import "./styles/dashboard-polish.css";
import "./styles/redesign.css";
import "./styles/legal.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
      {/* Single app-wide toast host (react-toastify v11 injects its own CSS). */}
      <ToastContainer
        position="top-right"
        autoClose={4000}
        newestOnTop
        closeOnClick
        pauseOnFocusLoss
        pauseOnHover
        theme="light"
      />
    </Provider>
  </React.StrictMode>
);
