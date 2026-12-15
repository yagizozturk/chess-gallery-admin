"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";

import { NAV_GROUPS } from "@/components/nav-items";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

const LABELS: Record<string, string> = { new: "Yeni", import: "İçe aktar", edit: "Düzenle" };

function labelFor(segment: string, href: string): string {
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      if (item.url === href) return item.title;
      for (const sub of item.items ?? []) if (sub.url === href) return sub.title;
    }
  }
  if (LABELS[segment]) return LABELS[segment];
  return /^[0-9a-f-]{36}$/i.test(segment) ? `#${segment.slice(0, 8)}` : decodeURIComponent(segment);
}

export function PanelBreadcrumb() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  const crumbs = segments.map((segment, i) => {
    const href = `/${segments.slice(0, i + 1).join("/")}`;
    return { href, label: labelFor(segment, href) };
  });
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem className={crumbs.length ? "hidden md:block" : undefined}>
          {crumbs.length ? <BreadcrumbLink render={<Link href="/" />}>Dashboard</BreadcrumbLink> : <BreadcrumbPage>Dashboard</BreadcrumbPage>}
        </BreadcrumbItem>
        {crumbs.map((crumb, i) => (
          <Fragment key={crumb.href}>
            <BreadcrumbSeparator className="hidden md:block" />
            <BreadcrumbItem>
              {i === crumbs.length - 1 ? (
                <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink render={<Link href={crumb.href} />}>{crumb.label}</BreadcrumbLink>
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
