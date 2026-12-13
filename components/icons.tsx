import {
  AlertTriangle, BarChart3, Bell, Building2, Car, CheckCircle2, Crown, FileText, Gavel, Handshake,
  LayoutDashboard, MapPin, MessageSquare, Package, PlusCircle, Radio, Receipt, ScrollText, Search,
  Settings, ShieldCheck, Star, Tags, Truck, User, UserCog, Users, Wallet, XCircle,
} from "lucide-react";
import type { ComponentType } from "react";

const MAP: Record<string, ComponentType<{ size?: number; className?: string }>> = {
  AlertTriangle, BarChart3, Bell, Building2, Car, CheckCircle2, Crown, FileText, Gavel, Handshake,
  LayoutDashboard, MapPin, MessageSquare, Package, PlusCircle, Radio, Receipt, ScrollText, Search,
  Settings, ShieldCheck, Star, Tags, Truck, User, UserCog, Users, Wallet, XCircle,
};

export function NavIcon({ name, className }: { name: string; className?: string }) {
  const Cmp = MAP[name] ?? Package;
  return <Cmp size={18} className={className} />;
}
