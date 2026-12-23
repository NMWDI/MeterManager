import { useEffect, useRef, useState } from "react";
import { useTheme } from "@mui/material";
import { init, use as registerCharts, type ECharts } from "echarts/core";
import { LineChart, ScatterChart } from "echarts/charts";
import { CanvasRenderer } from "echarts/renderers";
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  ToolboxComponent,
  TitleComponent,
} from "echarts/components";
import { PlotContextMenu } from "./PlotContextMenu";

registerCharts([
  LineChart,
  ScatterChart,
  CanvasRenderer,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  ToolboxComponent,
  TitleComponent,
]);

export type MeasurementSeries = {
  name: string;
  color: string;
  line?: boolean;
  points: [number, number][];
};

export function MeasurementChart({
  series,
  label,
  unit,
  inverse = false,
}: {
  series: MeasurementSeries[];
  label: string;
  unit: string;
  inverse?: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const chart = useRef<ECharts>();
  const [zoom, setZoom] = useState(false);
  const { palette } = useTheme();

  useEffect(() => {
    if (!container.current) return;
    const instance = init(
      container.current,
      palette.mode === "dark" ? "dark" : undefined,
    );
    chart.current = instance;
    const observer = new ResizeObserver(() => instance.resize());
    observer.observe(container.current);
    instance.on("globalcursortaken", (event: unknown) => {
      const cursor = event as { key: string; dataZoomSelectActive: boolean };
      setZoom(cursor.key === "dataZoomSelect" && cursor.dataZoomSelectActive);
    });
    return () => {
      observer.disconnect();
      instance.dispose();
      chart.current = undefined;
    };
  }, [palette.mode]);

  useEffect(() => {
    chart.current?.setOption(
      {
        animation: false,
        backgroundColor: palette.background.paper,
        title: { text: label + " Over Time", textStyle: { fontSize: 14 } },
        legend: { type: "scroll", top: 32 },
        grid: { top: 66, bottom: 78, left: 72, right: 22 },
        toolbox: {
          feature: {
            dataZoom: { title: { zoom: "Box zoom", back: "Undo zoom" } },
            restore: { title: "Reset" },
            saveAsImage: { title: "Download PNG", name: label },
          },
        },
        tooltip: {
          trigger: "item",
          confine: true,
          renderMode: "richText",
          formatter: ({
            seriesName,
            value,
          }: {
            seriesName: string;
            value: [number, number];
          }) =>
            [
              seriesName,
              new Date(value[0]).toLocaleString(),
              value[1] + " " + unit,
            ].join("\n"),
        },
        xAxis: {
          type: "time",
          position: "bottom",
          axisLine: { onZero: false },
        },
        yAxis: {
          type: "value",
          inverse,
          scale: true,
          name: label + " (" + unit + ")",
          nameLocation: "middle",
          nameGap: 50,
        },
        dataZoom: [
          { type: "inside", xAxisIndex: 0, filterMode: "none" },
          { type: "inside", yAxisIndex: 0, filterMode: "none" },
          {
            type: "slider",
            xAxisIndex: 0,
            height: 20,
            bottom: 10,
            filterMode: "none",
          },
        ],
        series: series.map(({ name, color, line, points }) => ({
          name,
          type: line ? "line" : "scatter",
          data: points,
          itemStyle: { color },
          symbolSize: line && points.length > 100 ? 3 : 7,
        })),
      },
      { replaceMerge: ["series"] },
    );
  }, [series, label, unit, inverse, palette]);

  function reset() {
    chart.current?.dispatchAction({ type: "dataZoom", start: 0, end: 100 });
  }

  return (
    <PlotContextMenu
      onResetAxes={reset}
      dragMode={zoom ? "zoom" : "pan"}
      onToggleDragMode={() =>
        chart.current?.dispatchAction({
          type: "takeGlobalCursor",
          key: "dataZoomSelect",
          dataZoomSelectActive: !zoom,
        })
      }
    >
      <div
        ref={container}
        onDoubleClick={reset}
        style={{ width: "100%", height: "100%" }}
      />
    </PlotContextMenu>
  );
}
