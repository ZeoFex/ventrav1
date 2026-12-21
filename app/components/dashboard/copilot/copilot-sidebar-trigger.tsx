"use client";

import { useCopilot } from "./copilot-context";
import { CopilotMascotAvatar } from "./copilot-mascot-avatar";

export function CopilotSidebarTrigger({ isCollapsed }: { isCollapsed: boolean }) {
  const { toggle, copilotEnabled } = useCopilot();

  if (!copilotEnabled) return null;

  return (
    <button
      type="button"
      onClick={toggle}
      className={`flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-[14px] font-semibold text-foreground transition-colors hover:text-[#006c49] dark:hover:text-[#6ffbbe] ${
        isCollapsed ? "flex-col justify-center gap-1" : ""
      }`}
      aria-label="Open Zuri"
      title="Zuri (Ctrl+/)"
    >
      <CopilotMascotAvatar size="md" className="shrink-0" />
      {!isCollapsed ? <span className="truncate">Zuri</span> : null}
    </button>
  );
}
