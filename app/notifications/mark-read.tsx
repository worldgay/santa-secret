"use client";

import { useEffect } from "react";
import { markNotificationsRead } from "@/app/actions";

/** Marks everything read once the list is on screen; the action refreshes the header count. */
export function MarkRead() {
  useEffect(() => {
    markNotificationsRead();
  }, []);
  return null;
}
