import { useI18n } from "@kipivo/i18n";
import { Button, Notice } from "@kipivo/ui";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useHost } from "../host";
import { useConsole } from "./context";

type Offer = { type: "plan" | "top_up"; id: string };
const planLabels = {
  free: "billingPlanFree",
  pro: "billingPlanPro",
  team: "billingPlanTeam",
} as const;

export function BillingSettings({ workspaceId }: { workspaceId: string }) {
  const { client } = useConsole();
  const { locale, t } = useI18n("app");
  const host = useHost();
  const overview = useQuery({
    queryKey: ["billing", workspaceId],
    queryFn: ({ signal }) => client.rpc.billing.overview({ workspaceId }, { signal }),
  });
  const redirect = useMutation({
    async mutationFn(offer?: Offer) {
      const { url } = offer
        ? await client.rpc.billing.checkout({ workspaceId, offer })
        : await client.rpc.billing.portal({ workspaceId });
      if (host.openExternal) await host.openExternal(url);
      else window.location.assign(url);
    },
  });
  if (!overview.data?.enabled) return null;
  const { plan, credits, usage, packs, canManage, hasCustomer, hasSubscription } = overview.data;
  const cash = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 4,
  });
  const money = (microcents: number) => cash.format(microcents / 100_000_000);
  const display = (value: number) => value.toLocaleString(locale, { maximumFractionDigits: 2 });
  const counters = [
    [t("billingBots"), usage.bots, plan.maxBots],
    [t("billingRuns"), usage.runs, plan.maxConcurrentRuns],
    [t("billingSandbox"), usage.sandboxSeconds / 60, plan.sandboxMinutes],
  ] as const;
  return (
    <section className="grid gap-3 rounded-panel border border-border bg-card p-4 sm:p-5">
      <h2 className="font-semibold">{t("billingTitle")}</h2>
      <p>{t(planLabels[plan.code])}</p>
      <p>{t("billingCredits", { amount: money(credits.available) })}</p>
      {credits.refundDebt > 0 && <Notice>{t("billingRefundHold")}</Notice>}
      <ul className="grid gap-2 rounded-control bg-muted p-3 text-sm tabular-nums sm:grid-cols-3">
        {counters.map(([label, used, total]) => (
          <li key={label}>
            {t("billingUsage", { label, used: display(used), total: display(total) })}
          </li>
        ))}
      </ul>
      {canManage && (
        <div className="flex flex-wrap gap-2">
          {!hasSubscription &&
            (["pro", "team"] as const).map((id) => (
              <Button
                key={id}
                variant="secondary"
                disabled={redirect.isPending}
                onClick={() => redirect.mutate({ type: "plan", id })}
              >
                {t(planLabels[id])}
              </Button>
            ))}
          {packs.map(({ id, amountMinor, microcents }) => (
            <Button
              key={id}
              variant="secondary"
              disabled={redirect.isPending}
              onClick={() => redirect.mutate({ type: "top_up", id })}
            >
              {t("billingPack", {
                cost: cash.format(amountMinor / 100),
                amount: money(microcents),
              })}
            </Button>
          ))}
          {hasCustomer && (
            <Button
              variant="secondary"
              disabled={redirect.isPending}
              onClick={() => redirect.mutate(undefined)}
            >
              {t("billingPortal")}
            </Button>
          )}
        </div>
      )}
      {redirect.isError && <Notice>{t("billingFailed")}</Notice>}
    </section>
  );
}
