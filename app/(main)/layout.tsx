import AppShell from "@/components/AppShell";

// Shared by the three tabs so data and the bottom menu survive tab switches.
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
