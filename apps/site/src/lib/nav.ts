// Site navigation entries.

export type NavKey = "about" | "projects";

export interface NavItem {
  key: NavKey;
  label: string;
  href: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { key: "about", label: "About", href: "/about/" },
  { key: "projects", label: "Projects", href: "/projects/" },
];

export const CONTACT_HREF = "#contact";

export const SITE_NAME = "Moyuri Kudo";
