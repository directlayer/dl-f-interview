import { LifeBuoy, ChevronsUpDown, Settings, Users, LogOut } from "lucide-react";
import { Icons } from "./icons";
import { Link, useLocation } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Sidebar() {
  const { pathname } = useLocation();

  return (
    <div className="sb">
      <div className="sb-brand">
        <div className="sb-logo">DL</div>
        <div className="sb-brand-info">
          <span className="sb-brand-name">DirectLayer</span>
        </div>
      </div>

      <div className="sb-proj-list">
        <div className="sb-proj-item">
          <div className="sb-proj-row is-active">
            <button type="button" className="sb-proj-btn">
              <span className="sb-proj-dot" />
              <div className="sb-proj-info">
                <span className="sb-proj-name">Bureaux 9ème</span>
                <span className="sb-proj-update">2 nouveaux matchs</span>
              </div>
            </button>
          </div>

          <div className="sb-nav">
            <div className="sb-nav-sec">
              <Link
                to="/search"
                className={`sb-nav-item${pathname === "/search" ? " act" : ""}`}
              >
                {Icons.search(14)} Recherche
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="sb-footer-links">
        <a href="#" className="sb-footer-link">
          <LifeBuoy size={15} /> Support
        </a>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className="sb-user">
            <div className="sb-user-av">JD</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="sb-user-name">Julie Dupont</div>
              <div className="sb-user-email">julie.dupont@directlayer.com</div>
            </div>
            <ChevronsUpDown size={14} style={{ color: "#94A3B8", flexShrink: 0 }} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side="top"
          align="start"
          sideOffset={8}
          className="w-[--radix-dropdown-menu-trigger-width] min-w-56"
        >
          <DropdownMenuLabel className="p-0 font-normal">
            <div className="flex items-center gap-2.5 px-2 py-2">
              <div className="sb-user-av" style={{ flexShrink: 0 }}>JD</div>
              <div style={{ minWidth: 0 }}>
                <div className="sb-user-name">Julie Dupont</div>
                <div className="sb-user-email">julie.dupont@directlayer.com</div>
              </div>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="gap-2.5 cursor-pointer">
            <Settings size={14} className="text-muted-foreground" /> Paramètres
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2.5 cursor-pointer">
            <Users size={14} className="text-muted-foreground" /> Mon équipe
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="gap-2.5 cursor-pointer text-red-600 focus:text-red-600">
            <LogOut size={14} /> Déconnexion
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
