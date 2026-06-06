import React, { useMemo } from "react";
import { activityMap, todayISO, isoDate } from "../lib/store";

export default function Heatmap({ state, weeks = 18 }) {
  const map = useMemo(() => activityMap(state), [state]);
  const cols = [];
  const today = new Date(todayISO());
  const startDow = today.getDay();
  
  // build grid: each column a week (Sun..Sat), ending this week
  const totalDays = weeks * 7;
  const startTs = today.getTime() - (totalDays - 1 - (6 - startDow)) * 86400000;
  let cur = new Date(startTs);
  cur.setDate(cur.getDate() - cur.getDay()); // align to Sunday
  
  let max = 1;
  Object.values(map).forEach((v) => {
    if (v > max) max = v;
  });

  for (let w = 0; w < weeks; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const key = isoDate(cur.getTime());
      const future = cur.getTime() > today.getTime();
      const v = map[key] || 0;
      let lvl = 0;
      if (v > 0) {
        lvl = v >= max * 0.75 ? 4 : v >= max * 0.5 ? 3 : v >= max * 0.25 ? 2 : 1;
      }
      col.push({ key, lvl, v, future });
      cur.setDate(cur.getDate() + 1);
    }
    cols.push(col);
  }

  return (
    <div>
      <div className="heatmap">
        {cols.map((col, i) => (
          <div className="hm-col" key={i}>
            {col.map((c) => (
              <div
                key={c.key}
                className={"hm-cell" + (c.lvl ? " l" + c.lvl : "")}
                style={c.future ? { opacity: 0 } : undefined}
                title={c.future ? "" : `${c.v} action${c.v === 1 ? "" : "s"} · ${c.key}`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="hm-legend">
        Less
        <span className="hm-cell" />
        <span className="hm-cell l1" />
        <span className="hm-cell l2" />
        <span className="hm-cell l3" />
        <span className="hm-cell l4" />
        More
      </div>
    </div>
  );
}
