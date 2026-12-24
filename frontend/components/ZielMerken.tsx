"use client";

import { useEffect } from "react";
import { merkeZiel } from "@/lib/ziel";

export function ZielMerken() {
  useEffect(() => merkeZiel(new URLSearchParams(window.location.search).get("redirect_url")), []);
  return null;
}
