
import React, { useEffect, useState } from "react";

const PUBLIC_KEY = "BKf2uwAD6v9e9Ahj0PAmL642PlDON6NSAtLIe1dJ4A0ooh85n4IVQAas0A9F_uuDD90nJ9pJUcXajP3ktizb6BM";

function decodeKey(key) {
  const padding = "=".repeat((4 - key.length % 4) % 4);

  const base64 = (key + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  return Uint8Array.from(
    atob(base64),
    char => char.charCodeAt(0)
  );
}

export default function PushNotifications({
  supabase,
  playerId
}) {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const supported =
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;

  useEffect(() => {
    let active = true;

    async function check() {
      if (!supported || !playerId) return;

      try {
        const registration =
          await navigator.serviceWorker.getRegistration();

        const subscription =
          await registration?.pushManager.getSubscription();

        if (!subscription) {
          if (active) setEnabled(false);
          return;
        }

        const { data, error } = await supabase
          .from("push_subscriptions")
          .select("id")
          .eq("user_id", playerId)
          .eq("endpoint", subscription.endpoint)
          .maybeSingle();

        if (active) {
          setEnabled(
            !error &&
            !!data &&
            Notification.permission === "granted"
          );
        }
      } catch {
        if (active) setEnabled(false);
      }
    }

    check();

    return () => {
      active = false;
    };
  }, [supabase, playerId, supported]);

  async function enable() {
    setBusy(true);
    setMessage("");

    try {
      const permission =
        await Notification.requestPermission();

      if (permission !== "granted") {
        throw new Error(
          "Please allow notifications in your phone settings."
        );
      }

      await navigator.serviceWorker.register("/sw.js");

      const registration =
        await navigator.serviceWorker.ready;

      let subscription =
        await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription =
          await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: decodeKey(PUBLIC_KEY)
          });
      }

      const json = subscription.toJSON();

      const { error } = await supabase
        .from("push_subscriptions")
        .upsert({
          user_id: playerId,
          endpoint: subscription.endpoint,
          p256dh: json.keys.p256dh,
          auth: json.keys.auth
        }, {
          onConflict: "endpoint"
        });

      if (error) throw error;

      setEnabled(true);
      setMessage("Notifications enabled! ♡");

    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setMessage("");

    try {
      const registration =
        await navigator.serviceWorker.getRegistration();

      const subscription =
        await registration?.pushManager.getSubscription();

      if (subscription) {
        const endpoint = subscription.endpoint;

        await subscription.unsubscribe();

        const { error } = await supabase
          .from("push_subscriptions")
          .delete()
          .eq("user_id", playerId)
          .eq("endpoint", endpoint);

        if (error) throw error;
      }

      setEnabled(false);
      setMessage("Notifications disabled.");

    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section style={{
      background: "#21152d",
      border: "1px solid #ff49b6",
      borderRadius: 16,
      padding: 16,
      margin: "12px 0",
      textAlign: "center",
      color: "#fff"
    }}>

      <div style={{ fontSize: 32 }}>
        {enabled ? "🔔" : "🔕"}
      </div>

      <h3 style={{
        color: "#ff49b6",
        margin: "8px 0"
      }}>
        MOLLOK NOTIFICATIONS
      </h3>

      <p style={{
        color: "#c8b3cf",
        fontSize: 13
      }}>
        Receive alerts for new messages and
        girlfriend status replies.
      </p>

      {!supported ? (
        <p style={{
          color: "#ffb5df",
          fontSize: 12
        }}>
          Open Mollok from your home screen
          using a supported browser or iPhone.
        </p>
      ) : (
        <button
          type="button"
          disabled={busy || !playerId}
          onClick={enabled ? disable : enable}
          style={{
            width: "100%",
            background: enabled
              ? "#38213f"
              : "#a82275",
            border: "1px solid #ff49b6",
            color: "#fff",
            borderRadius: 12,
            padding: 12,
            fontWeight: 800,
            cursor: "pointer"
          }}
        >
          {busy
            ? "PLEASE WAIT..."
            : enabled
              ? "🔕 DISABLE NOTIFICATIONS"
              : "🔔 ENABLE NOTIFICATIONS"}
        </button>
      )}

      <p style={{
        color: enabled ? "#86efac" : "#bda5c7",
        fontSize: 12
      }}>
        {enabled
          ? "● NOTIFICATIONS ACTIVE"
          : "○ NOTIFICATIONS OFF"}
      </p>

      {message && (
        <p style={{
          color: "#ffb5df",
          fontSize: 12,
          overflowWrap: "anywhere"
        }}>
          {message}
        </p>
      )}

    </section>
  );
}
