import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    turnstile: any;
  }
}

type TurnstileProps = {
  onVerify: (token: string) => void;
  onExpire?: () => void;
};

export default function Turnstile({
  onVerify,
  onExpire,
}: TurnstileProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const initializedRef = useRef(false);

  const [solved, setSolved] = useState(false);

  useEffect(() => {
    if (solved) return;

    const renderWidget = () => {
      if (
        initializedRef.current ||
        !window.turnstile ||
        !containerRef.current
      ) {
        return;
      }

      initializedRef.current = true;

      widgetIdRef.current = window.turnstile.render(
        containerRef.current,
        {
          sitekey: import.meta.env.VITE_TURNSTILE_SITE_KEY,

          callback: (token: string) => {
            setSolved(true);
            onVerify(token);
          },

          "expired-callback": () => {
            setSolved(false);
            onExpire?.();
          },
        }
      );
    };

    const waitForTurnstile = setInterval(() => {
      if (window.turnstile) {
        clearInterval(waitForTurnstile);
        renderWidget();
      }
    }, 100);

    return () => {
      clearInterval(waitForTurnstile);

      if (
        widgetIdRef.current &&
        window.turnstile
      ) {
        window.turnstile.remove(widgetIdRef.current);
      }

      initializedRef.current = false;
    };
  }, [solved, onVerify, onExpire]);

  if (solved) {
    return (
      null
    );
  }

  return <div ref={containerRef} />;
}