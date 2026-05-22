"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Activity, BrainCircuit, Gauge, Network, ShieldCheck, SunMedium } from "lucide-react";

const navItems = [
  { href: "/dashboard/fleet", label: "Fleet Intelligence", icon: Network },
  { href: "/dashboard/system/mes-gp-001", label: "System Telemetry", icon: Gauge }
];

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <Link href="/dashboard/fleet" className="brand" aria-label="MES SolarGuard AI home">
          <span className="brand-mark">
            <SunMedium size={22} />
          </span>
          <span>
            <strong>MES SolarGuard</strong>
            <small>AI Fleet Ops</small>
          </span>
        </Link>

        <nav className="side-nav" aria-label="Dashboard navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(item.href.replace("mes-gp-001", ""));
            return (
              <Link key={item.href} href={item.href} className={active ? "nav-link active" : "nav-link"}>
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="signal-row">
            <Activity size={16} />
            <span>Telemetry stream live</span>
          </div>
          <div className="signal-row">
            <BrainCircuit size={16} />
            <span>ML risk scoring active</span>
          </div>
        </div>
      </aside>

      <section className="content-shell">
        <header className="topbar">
          <div>
            <p className="eyebrow">Industrial IoT + AI monitoring</p>
            <h1>MES SolarGuard AI</h1>
          </div>
          <div className="ops-status" aria-label="Fleet status online">
            <ShieldCheck size={18} />
            <span>Operations online</span>
          </div>
        </header>
        {children}
      </section>
    </main>
  );
}
