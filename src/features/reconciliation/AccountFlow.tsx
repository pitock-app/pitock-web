"use client";

import { useState } from "react";
import { Layer, ResponsiveContainer, Sankey, Tooltip } from "recharts";
import type { LinkProps, NodeProps } from "recharts/types/chart/Sankey";
import { ChartCard, DataTable, NEUTRAL, NoData, SERIES, tooltipStyle } from "@/features/dashboard";
import type { components } from "@/lib/api/schema";
import { formatCompactCurrency, formatCurrency } from "@/lib/format";
import { it } from "@/lib/i18n/it";
import { accountFlows, type FlowNode } from "./lib/flows";

const t = it.reconciliation.flow;

type AccountFlowProps = {
  data: components["schemas"]["Reconciliation"];
  /** Conti nell'ordine dell'elenco: il colore segue il conto, non la sua posizione nel grafico. */
  accountIds: string[];
};

/** Sankey dei soldi tra i conti: entrate a sinistra, spese a destra. */
export function AccountFlow({ data, accountIds }: AccountFlowProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const flow = accountFlows(data, { income: t.income, spending: t.spending });
  const colorOf = (node: FlowNode) => {
    const i = accountIds.indexOf(node.key);
    // Oltre i colori della serie i conti restano neutri: mai colori generati.
    return node.kind === "account" && i >= 0 && i < SERIES.length ? SERIES[i]! : NEUTRAL;
  };
  const height = Math.max(240, Math.min(480, flow.nodes.length * 56));

  function NodeShape({ x, y, width, height: h, payload }: NodeProps) {
    const node = payload as unknown as FlowNode & { value: number };
    const left = node.kind === "income";
    const dim = hovered !== null && hovered !== node.key;
    return (
      <Layer>
        <rect
          x={x}
          y={y}
          width={width}
          height={Math.max(h, 2)}
          rx={3}
          fill={colorOf(node)}
          opacity={dim ? 0.35 : 1}
          onMouseEnter={() => setHovered(node.key)}
          onMouseLeave={() => setHovered(null)}
        />
        <text
          x={left ? x - 8 : x + width + 8}
          y={y + h / 2}
          textAnchor={left ? "end" : "start"}
          dominantBaseline="middle"
          fontSize={12}
          fill="var(--foreground)"
          opacity={dim ? 0.4 : 1}
        >
          <tspan fontWeight={600}>{node.name}</tspan>
          <tspan dx={6} fill="var(--muted-foreground)">
            {formatCompactCurrency(Number(node.value))}
          </tspan>
        </text>
      </Layer>
    );
  }

  function LinkShape(props: LinkProps) {
    const { sourceX, targetX, sourceY, targetY, sourceControlX, targetControlX, linkWidth } = props;
    const source = props.payload.source as unknown as FlowNode;
    const target = props.payload.target as unknown as FlowNode;
    const id = `account-flow-${props.index}`;
    const active = hovered === null || hovered === source.key || hovered === target.key;
    return (
      <Layer>
        <defs>
          <linearGradient
            id={id}
            gradientUnits="userSpaceOnUse"
            x1={sourceX}
            y1={0}
            x2={targetX}
            y2={0}
          >
            <stop offset="0%" stopColor={colorOf(source)} />
            <stop offset="100%" stopColor={colorOf(target)} />
          </linearGradient>
        </defs>
        <path
          d={`M${sourceX},${sourceY} C${sourceControlX},${sourceY} ${targetControlX},${targetY} ${targetX},${targetY}`}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth={Math.max(linkWidth, 1)}
          strokeOpacity={active ? 0.45 : 0.08}
          className="transition-[stroke-opacity] duration-200"
        >
          <title>{`${source.name} → ${target.name}: ${formatCurrency(Number(props.payload.value))}`}</title>
        </path>
      </Layer>
    );
  }

  return (
    <ChartCard
      id="account-flow"
      title={t.title}
      description={t.description}
      table={
        flow.links.length > 0 && (
          <DataTable
            caption={t.title}
            headers={[t.from, t.to, t.amount]}
            rows={flow.links.map((link) => ({
              key: `${link.source}-${link.target}`,
              cells: [
                flow.nodes[link.source]?.name ?? "",
                flow.nodes[link.target]?.name ?? "",
                formatCurrency(link.value),
              ],
            }))}
          />
        )
      }
    >
      {flow.links.length === 0 ? (
        <NoData>{t.empty}</NoData>
      ) : (
        // Nascosto ai lettori di schermo: c'è la tabella.
        <div className="w-full overflow-x-auto" aria-hidden tabIndex={-1}>
          <div className="min-w-[36rem]" style={{ height }}>
            <ResponsiveContainer width="100%" height="100%">
              <Sankey
                data={flow}
                accessibilityLayer={false}
                nodePadding={18}
                nodeWidth={10}
                linkCurvature={0.5}
                iterations={64}
                margin={{ top: 8, right: 150, bottom: 8, left: 150 }}
                node={NodeShape}
                link={LinkShape}
              >
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => formatCurrency(Number(value))}
                />
              </Sankey>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </ChartCard>
  );
}
