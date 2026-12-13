import type { DictKey } from "./i18n";

export type NavItem = { href: string; key: DictKey; icon: string; exact?: boolean };

export const SELLER_NAV: NavItem[] = [
  { href: "/seller/dashboard", key: "overview", icon: "LayoutDashboard" },
  { href: "/seller/orders/create", key: "newOrder", icon: "PlusCircle" },
  { href: "/seller/orders", key: "myOrders", icon: "Package" },
  { href: "/seller/orders/active", key: "activeOrders", icon: "Radio" },
  { href: "/seller/bids", key: "pendingBids", icon: "Gavel" },
  { href: "/seller/orders/assigned", key: "assignedOrders", icon: "Truck" },
  { href: "/seller/orders/completed", key: "completedOrders", icon: "CheckCircle2" },
  { href: "/seller/orders/cancelled", key: "cancelledOrders", icon: "XCircle" },
  { href: "/seller/messages", key: "messages", icon: "MessageSquare" },
  { href: "/seller/notifications", key: "notifications", icon: "Bell" },
  { href: "/seller/reviews", key: "reviews", icon: "Star" },
  { href: "/seller/profile", key: "profile", icon: "User" },
  { href: "/seller/settings", key: "settings", icon: "Settings" },
];

export const TRANSPORTER_NAV: NavItem[] = [
  { href: "/transporter/dashboard", key: "overview", icon: "LayoutDashboard" },
  { href: "/transporter/orders", key: "availableOrders", icon: "Search" },
  { href: "/transporter/bids", key: "myBids", icon: "Gavel" },
  { href: "/transporter/orders/accepted", key: "acceptedOrders", icon: "Handshake" },
  { href: "/transporter/orders/running", key: "runningOrders", icon: "Truck" },
  { href: "/transporter/orders/completed", key: "completedOrders", icon: "CheckCircle2" },
  { href: "/transporter/bids/rejected", key: "rejectedBids", icon: "XCircle" },
  { href: "/transporter/vehicles", key: "vehicles", icon: "Car" },
  { href: "/transporter/earnings", key: "earnings", icon: "Wallet" },
  { href: "/transporter/membership", key: "membership", icon: "Crown" },
  { href: "/transporter/payments", key: "payments", icon: "Receipt" },
  { href: "/transporter/messages", key: "messages", icon: "MessageSquare" },
  { href: "/transporter/notifications", key: "notifications", icon: "Bell" },
  { href: "/transporter/profile", key: "businessProfile", icon: "Building2" },
  { href: "/transporter/settings", key: "settings", icon: "Settings" },
];

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin/dashboard", key: "overview", icon: "LayoutDashboard" },
  { href: "/admin/users", key: "users", icon: "Users" },
  { href: "/admin/verifications", key: "verification", icon: "ShieldCheck" },
  { href: "/admin/vehicles", key: "vehicleVerification", icon: "Car" },
  { href: "/admin/orders", key: "orders", icon: "Package" },
  { href: "/admin/bids", key: "bidding", icon: "Gavel" },
  { href: "/admin/deliveries", key: "deliveries", icon: "Truck" },
  { href: "/admin/subscriptions", key: "subscriptions", icon: "Crown" },
  { href: "/admin/payments", key: "payments", icon: "Receipt" },
  { href: "/admin/reports", key: "revenue", icon: "BarChart3" },
  { href: "/admin/catalog", key: "catalog", icon: "Tags" },
  { href: "/admin/locations", key: "locations", icon: "MapPin" },
  { href: "/admin/reviews", key: "reviews", icon: "Star" },
  { href: "/admin/disputes", key: "disputes", icon: "AlertTriangle" },
  { href: "/admin/content", key: "content", icon: "FileText" },
  { href: "/admin/settings", key: "settings", icon: "Settings" },
  { href: "/admin/admins", key: "admins", icon: "UserCog" },
  { href: "/admin/logs", key: "auditLogs", icon: "ScrollText" },
];
