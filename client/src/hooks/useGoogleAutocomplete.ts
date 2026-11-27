import { useRef, useEffect } from "react";

/**
 * Attaches a Google Maps Places Autocomplete widget to the given input ref.
 * Lazily loads the Maps JS API if not already present.
 */
export function useGoogleAutocomplete(
  inputRef: React.RefObject<HTMLInputElement | null>,
  onSelect: (address: string) => void,
) {
  const autocompleteRef = useRef<any>(null);

  useEffect(() => {
    if (!inputRef.current || autocompleteRef.current) return;

    const loadAutocomplete = () => {
      if (
        typeof window === "undefined" ||
        !(window as any).google?.maps?.places
      )
        return;
      try {
        autocompleteRef.current = new (
          window as any
        ).google.maps.places.Autocomplete(inputRef.current, {
          types: ["address"],
          componentRestrictions: { country: "us" },
          fields: ["formatted_address", "geometry"],
        });
        autocompleteRef.current.addListener("place_changed", () => {
          const place = autocompleteRef.current.getPlace();
          if (place?.formatted_address) {
            onSelect(place.formatted_address);
          }
        });
      } catch {}
    };

    if ((window as any).google?.maps?.places) {
      loadAutocomplete();
    } else {
      const existing = document.querySelector(
        'script[src*="maps.googleapis.com"]',
      );
      if (!existing) {
        const mapsKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";
        if (!mapsKey) return;
        const script = document.createElement("script");
        script.src = `https://maps.googleapis.com/maps/api/js?key=${mapsKey}&libraries=places`;
        script.async = true;
        script.onload = loadAutocomplete;
        document.head.appendChild(script);
      } else {
        const check = setInterval(() => {
          if ((window as any).google?.maps?.places) {
            clearInterval(check);
            loadAutocomplete();
          }
        }, 200);
        return () => clearInterval(check);
      }
    }
  }, [inputRef.current]);
}
