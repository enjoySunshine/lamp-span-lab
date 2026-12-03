#!/usr/bin/env node
"use strict";

// 东港/北港跨度记录的独立复核脚本。
// 运行：node verify/lamp-span-records.cjs
// 它严格按题面顺序重放：不写单位、公里、英里、角度、米、自己量自己、
// 西港→远港、远港→西港，并逐项锁定高精度差值与点位不变量。

const assert = require("node:assert/strict");
const { point } = require("@turf/helpers");
const { rhumbDistance } = require("../index.js");

const EAST = [118.4, 24.6];
const NORTH = [121.7, 31.2];
const WEST = [170.2, 12.4];
const FAR = [-175.6, 18.8];

const EXPECTED = {
  unitless: 802.2311735206374,
  kilometers: 802.2311735206374,
  miles: 498.48334074047403,
  degrees: 7.214628307617427,
  meters: 802231.1735206374,
  self: 0,
  westToFar: 1678.246484065916,
  farToWest: 1678.246484065917
};

const EXPECTED_DELTAS = {
  unitlessMinus80223: 0.0011735206373941764,
  unitlessMinus8022: 0.03117352063736689,
  unitlessMinus802231: 0.0001735206374178233,
  unitlessMinusKilometers: 0,
  milesMinus49848: 0.003340740474016002,
  minusMiles4985: 0.01665925952596581,
  milesMinus498483: 0.000340740474030099,
  degreesMinus721: 0.004628307617426941,
  degreesMinus72: 0.014628307617426728,
  degreesMinus7214: 0.0006283076174264934,
  metersMinus802231: 0.17352063744328916,
  metersMinus80223117: 0.003520637401379645,
  westToFarMinus167824: 0.006484065916083637,
  minusWestToFar167825: 0.0035159340839072684,
  westToFarMinus1678246: 0.0004840659159981442,
  farToWestMinusWestToFar: 9.094947017729282e-13
};

const EXPECTED_PORTS = {
  east: { name: "east", coordinates: [...EAST] },
  north: { name: "north", coordinates: [...NORTH] },
  west: { name: "west", coordinates: [...WEST] },
  far: { name: "far", coordinates: [...FAR] }
};

let checks = 0;
let failures = 0;

function check(name, condition, detail = "") {
  checks += 1;
  if (condition) {
    console.log(`  ✓ ${name}`);
  } else {
    failures += 1;
    console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

function strictEqual(name, actual, expected) {
  check(
    name,
    Object.is(actual, expected),
    `actual=${String(actual)} expected=${String(expected)}`
  );
}

function deepEqual(name, actual, expected) {
  let ok = true;
  let detail = "";
  try {
    assert.deepStrictEqual(actual, expected);
  } catch (error) {
    ok = false;
    detail = error.message;
  }
  check(name, ok, detail);
}

function createPorts() {
  return {
    east: point([...EAST], { name: "east" }),
    north: point([...NORTH], { name: "north" }),
    west: point([...WEST], { name: "west" }),
    far: point([...FAR], { name: "far" })
  };
}

function snapshot(ports) {
  return Object.fromEntries(
    Object.entries(ports).map(([key, port]) => [
      key,
      {
        name: port.properties.name,
        coordinates: [...port.geometry.coordinates]
      }
    ])
  );
}

const ports = createPorts();
const before = snapshot(ports);

console.log("东港—北港跨度记录（横=第一坐标，竖=第二坐标；竖值越小越靠上）\n");

console.log("1. 不写单位：东港 east [118.4, 24.6] → 北港 north [121.7, 31.2]");
const unitless = rhumbDistance(ports.east, ports.north);
strictEqual("不写单位的距离", unitless, EXPECTED.unitless);
strictEqual(
  "不写单位值比 802.23 多的零头原样保留",
  unitless - 802.23,
  EXPECTED_DELTAS.unitlessMinus80223
);
strictEqual(
  "不写单位值比 802.2 多的零头原样保留",
  unitless - 802.2,
  EXPECTED_DELTAS.unitlessMinus8022
);
strictEqual(
  "不写单位值比 802.231 多的零头原样保留",
  unitless - 802.231,
  EXPECTED_DELTAS.unitlessMinus802231
);
console.log(`  → ${unitless}\n`);

console.log("2. 单位写成公里：同一对 east/north 坐标");
const kilometers = rhumbDistance(ports.east, ports.north, { units: "kilometers" });
strictEqual("公里距离", kilometers, EXPECTED.kilometers);
strictEqual("不写单位与公里相减", unitless - kilometers, EXPECTED_DELTAS.unitlessMinusKilometers);
check("不写单位和公里是同一个数", unitless === kilometers);
console.log(`  → ${kilometers}\n`);

console.log("3. 单位写成英里");
const miles = rhumbDistance(ports.east, ports.north, { units: "miles" });
strictEqual("英里距离", miles, EXPECTED.miles);
strictEqual("英里比 498.48 多", miles - 498.48, EXPECTED_DELTAS.milesMinus49848);
strictEqual("英里比 498.5 少", 498.5 - miles, EXPECTED_DELTAS.minusMiles4985);
strictEqual("英里比 498.483 多", miles - 498.483, EXPECTED_DELTAS.milesMinus498483);
check("英里 498.483... 小于不写单位的 802.231...", miles < unitless);
console.log(`  → ${miles}\n`);

console.log("4. 单位写成角度");
const degrees = rhumbDistance(ports.east, ports.north, { units: "degrees" });
strictEqual("角度距离", degrees, EXPECTED.degrees);
strictEqual("角度比 7.21 多", degrees - 7.21, EXPECTED_DELTAS.degreesMinus721);
strictEqual("角度比 7.2 多", degrees - 7.2, EXPECTED_DELTAS.degreesMinus72);
strictEqual("角度比 7.214 多", degrees - 7.214, EXPECTED_DELTAS.degreesMinus7214);
check("角度 7.214... 小于英里 498.483...", degrees < miles);
console.log(`  → ${degrees}\n`);

console.log("5. 单位写成米");
const meters = rhumbDistance(ports.east, ports.north, { units: "meters" });
strictEqual("米距离", meters, EXPECTED.meters);
strictEqual("米比 802231 多", meters - 802231, EXPECTED_DELTAS.metersMinus802231);
strictEqual("米比 802231.17 多", meters - 802231.17, EXPECTED_DELTAS.metersMinus80223117);
check("米 802231.173... 大于不写单位的 802.231...", meters > unitless);
console.log(`  → ${meters}\n`);

console.log("6. 自己量自己（放在四次单位记录之后）");
const selfEast = rhumbDistance(ports.east, ports.east);
const selfNorth = rhumbDistance(ports.north, ports.north);
strictEqual("东港 east 自己量自己", selfEast, EXPECTED.self);
strictEqual("北港 north 自己量自己", selfNorth, EXPECTED.self);
check("自己量自己得到的 0 没有被改成别的数", selfEast === 0 && selfNorth === 0);
console.log(`  → east→east=${selfEast}；north→north=${selfNorth}\n`);

console.log("7. 西港 west [170.2, 12.4] → 远港 far [-175.6, 18.8]");
const westToFar = rhumbDistance(ports.west, ports.far);
strictEqual("西港到远港距离", westToFar, EXPECTED.westToFar);
strictEqual("西港到远港比 1678.24 多", westToFar - 1678.24, EXPECTED_DELTAS.westToFarMinus167824);
strictEqual("西港到远港比 1678.25 少", 1678.25 - westToFar, EXPECTED_DELTAS.minusWestToFar167825);
strictEqual("西港到远港比 1678.246 多", westToFar - 1678.246, EXPECTED_DELTAS.westToFarMinus1678246);
check("西港到远港比东港到北港更长", westToFar > unitless);
console.log(`  → ${westToFar}\n`);

console.log("8. 远港 far 回到西港 west（放在最后）");
const farToWest = rhumbDistance(ports.far, ports.west);
strictEqual("远港回到西港距离", farToWest, EXPECTED.farToWest);
strictEqual(
  "反向结果减去正向结果的微小差",
  farToWest - westToFar,
  EXPECTED_DELTAS.farToWestMinusWestToFar
);
check("远港回到西港只比西港到远港多指定浮点尾差", farToWest > westToFar);
console.log(`  → ${farToWest}\n`);

console.log("9. 点位、名字与方位不变量");
const after = snapshot(ports);
deepEqual("全部测量前后四个点的名字和坐标快照一致", after, before);
deepEqual("终态四个点仍在题面指定的横、竖位置", after, EXPECTED_PORTS);
check("east 的名字仍是 east", ports.east.properties.name === "east");
check("north 的名字仍是 north", ports.north.properties.name === "north");
check("west 的名字仍是 west", ports.west.properties.name === "west");
check("far 的名字仍是 far", ports.far.properties.name === "far");
check("东港横 118.4 比北港横 121.7 更靠左", EAST[0] < NORTH[0]);
check("东港竖 24.6 比北港竖 31.2 更小、更靠上", EAST[1] < NORTH[1]);
check("西港横 170.2 与远港横 -175.6 分处相反两端", WEST[0] > 0 && FAR[0] < 0);
check("西港竖 12.4 比远港竖 18.8 更小、更靠上", WEST[1] < FAR[1]);

if (failures === 0) {
  console.log(`\n全部 ${checks} 项记录核对通过。`);
} else {
  console.error(`\n${failures} 项核对失败（共 ${checks} 项）。`);
  process.exit(1);
}
