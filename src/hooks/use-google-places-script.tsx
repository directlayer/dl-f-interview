import { useEffect, useMemo, useState } from "react";

// Vite adaptation of the shadcn-google-maps loader. The upstream registry hook
// relies on Next.js `next/script`; here we inject the Google Maps JS API once
// via a module-level singleton promise and expose the same surface the
// PlacesAutocomplete component expects.

export type UseGooglePlacesScriptOptions = {
  apiKey?: string;
  id?: string;
};

const SCRIPT_ID = "google-maps-places";

let scriptPromise: Promise<void> | null = null;

function loadGoogleMapsScript(apiKey: string): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("No window"));
  }

  // Already available (e.g. navigated back to the page).
  if (window.google?.maps?.importLibrary) {
    return Promise.resolve();
  }

  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("load error")));
      return;
    }

    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.async = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey,
    )}&libraries=places&loading=async`;
    script.addEventListener("load", () => resolve());
    script.addEventListener("error", () => {
      scriptPromise = null;
      reject(new Error("Google Maps failed to load"));
    });
    document.head.appendChild(script);
  });

  return scriptPromise;
}

export function useGooglePlacesScript({
  apiKey,
}: UseGooglePlacesScriptOptions = {}) {
  const resolvedApiKey =
    apiKey ?? import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? "";

  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!resolvedApiKey) {
      return;
    }

    let cancelled = false;

    loadGoogleMapsScript(resolvedApiKey)
      .then(() => {
        if (!cancelled) {
          setIsLoaded(true);
          setError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsLoaded(false);
          setError("Google Maps n'a pas pu se charger");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [resolvedApiKey]);

  // Kept for API compatibility with the upstream component, which renders
  // `{GoogleMapsScript ? <GoogleMapsScript /> : null}`. We inject the script
  // imperatively instead, so there is nothing to render here.
  const GoogleMapsScript = useMemo(() => null, []);

  return {
    apiKey: resolvedApiKey,
    isLoaded,
    error,
    hasApiKey: Boolean(resolvedApiKey),
    GoogleMapsScript,
  };
}
