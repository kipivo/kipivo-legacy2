import { Card as BaseCard } from "@voidmix/ui/components/card";
import { EmptyState as BaseEmptyState } from "@voidmix/ui/components/empty-state";
import { Skeleton as BaseSkeleton } from "@voidmix/ui/components/skeleton";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../lib/utils";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <BaseCard {...props} className={cn("block gap-0 border-border p-0 text-sm", className)} />;
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return <BaseEmptyState title={title} text={children} action={action} icon={false} />;
}

export function Skeleton({ className, ...props }: ComponentProps<"span">) {
  return (
    <BaseSkeleton
      {...props}
      width={undefined}
      height={undefined}
      className={cn("rounded-control", className)}
    />
  );
}
