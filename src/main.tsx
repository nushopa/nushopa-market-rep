import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { queryClient } from "./lib/queryClient";
import App from "./App.tsx";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { AuthProvider } from "./context/AuthProvider.tsx";
import NotificationWrapper from "./context/NotificationWrapper.tsx";
import { initializeAnalytics } from "./lib/analytics";
import ErrorBoundary from "./components/common/ErrorBoundary.tsx";
import { installErrorReporter } from "./lib/errorReporter.ts";

installErrorReporter();
initializeAnalytics();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <ToastContainer position="top-right" autoClose={3000} />
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <NotificationWrapper>
            <App />
          </NotificationWrapper>
        </AuthProvider>
        {/* Devtools only show in development */}
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>,
);
