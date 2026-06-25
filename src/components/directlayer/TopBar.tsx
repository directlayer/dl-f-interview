import { Bell, Sparkles } from "lucide-react";
import { Icons } from "./icons";

export function TopBar({ step: _step }: { step?: number }) {
  return (
    <div className="topbar-new">
      <div className="topbar-brand">
        <div className="sb-logo">DL</div>
        DirectLayer
      </div>
      <div className="topbar-new-spacer" />
      <div className="topbar-new-right">
        <button type="button" className="score-ia-btn" disabled>
          <Sparkles size={14} />
          Score IA
        </button>
        <button className="btn">{Icons.users(13)} Inviter</button>
        <button className="ntf-bell-btn" aria-label="Notifications">
          <Bell size={18} />
        </button>
      </div>
    </div>
  );
}
