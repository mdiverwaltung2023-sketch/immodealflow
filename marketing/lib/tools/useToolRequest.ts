"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ToolResult } from "./types";

export type ToolState<Req, Res> =
  | { phase: "idle" }
  | { phase: "loading"; request: Req }
  | { phase: "done"; request: Req; result: ToolResult<Res> };

/**
 * Request lifecycle for one tool: loading/done state, cancels a running
 * request when a new one starts or the component unmounts (tab switch),
 * and offers retry with the last request.
 */
export function useToolRequest<Req, Res>(fetcher: (req: Req, signal: AbortSignal) => Promise<ToolResult<Res>>) {
  const [state, setState] = useState<ToolState<Req, Res>>({ phase: "idle" });
  const controller = useRef<AbortController | null>(null);
  const last = useRef<Req | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  const run = useCallback(
    async (request: Req) => {
      controller.current?.abort();
      const c = new AbortController();
      controller.current = c;
      last.current = request;
      setState({ phase: "loading", request });
      const result = await fetcher(request, c.signal);
      if (c.signal.aborted || (result.status === "error" && result.kind === "aborted")) return;
      setState({ phase: "done", request, result });
    },
    [fetcher],
  );

  const retry = useCallback(() => {
    if (last.current !== null) void run(last.current);
  }, [run]);

  return { state, run, retry };
}
