import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import { TooltipProvider } from "@voidmix/ui";
import { Tooltip as BaseTooltip } from "@voidmix/ui/components/tooltip";
import { isValidElement, type ReactNode } from "react";

export function Tooltip({
  trigger,
  children,
}: {
  trigger: TooltipPrimitive.Trigger.Props["render"];
  children: ReactNode;
}) {
  if (isValidElement(trigger)) {
    return <BaseTooltip content={children}>{trigger}</BaseTooltip>;
  }
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger render={trigger} />
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Positioner sideOffset={5} className="z-50">
          <TooltipPrimitive.Popup
            role="tooltip"
            className="rounded-control border border-border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-card"
          >
            {children}
          </TooltipPrimitive.Popup>
        </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}

export { TooltipProvider };
