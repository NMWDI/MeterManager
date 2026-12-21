import { storageKeys } from "@/utils/StorageKeys";
import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  useAuthHeader,
  useSessionExpiry,
  useSignOut,
} from "@/utils/AuthKitCompat";
import { API_URL } from "@/config";
import { handleExpiredSession } from "@/utils/AuthSession";

const SESSION_STATUS_POLL_INTERVAL_MS = 15000;

export function SessionStatusPoller() {
  const authHeader = useAuthHeader();
  const expiresAt = useSessionExpiry();
  const signOut = useSignOut();
  const navigate = useNavigate();

  useEffect(() => {
    if (expiresAt === null) return;

    let expiryTimer: number;
    const scheduleExpiry = () => {
      const remaining = expiresAt - Date.now();
      if (remaining <= 0) {
        handleExpiredSession({ signOut, navigate });
        return;
      }
      expiryTimer = window.setTimeout(
        scheduleExpiry,
        Math.min(remaining, 2147483647),
      );
    };
    scheduleExpiry();

    let isMounted = true;

    const pollSessionStatus = async () => {
      if (Date.now() >= expiresAt) {
        handleExpiredSession({ signOut, navigate });
        return;
      }
      const authorization = authHeader();
      if (!authorization || document.hidden) {
        return;
      }

      try {
        const response = await fetch(
          `${API_URL}/user-sessions/current/status`,
          {
            headers: {
              Authorization: authorization,
            },
          },
        );

        if (
          response.status === 440 &&
          localStorage.getItem(storageKeys.loggedIn) &&
          isMounted
        ) {
          handleExpiredSession({
            signOut,
            navigate,
          });
        }
      } catch {
        // Ignore transient network errors and try again on the next interval.
      }
    };

    void pollSessionStatus();

    const intervalId = window.setInterval(() => {
      void pollSessionStatus();
    }, SESSION_STATUS_POLL_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        void pollSessionStatus();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      isMounted = false;
      window.clearTimeout(expiryTimer);
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [authHeader, expiresAt, navigate, signOut]);

  return null;
}
