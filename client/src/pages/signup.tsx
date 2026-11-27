import { useEffect } from "react";
import { useLocation, useSearch } from "wouter";

export default function Signup() {
  const [, setLocation] = useLocation();
  const searchString = useSearch();

  useEffect(() => {
    const params = new URLSearchParams(searchString);
    const redirect = params.get("redirect");
    setLocation(redirect ? `/sign-in?redirect_url=${encodeURIComponent(redirect)}` : "/sign-in", { replace: true });
  }, []);

  return null;
}
