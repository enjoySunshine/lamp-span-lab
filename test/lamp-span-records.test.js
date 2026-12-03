"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { point } = require("@turf/helpers");
const { rhumbDistance } = require("../index.js");

// 题面使用“横”为第一坐标、“竖”为第二坐标；方位按题面：竖值越小越靠上。
const EAST_COORDINATES = [118.4, 24.6];
const NORTH_COORDINATES = [121.7, 31.2];
const WEST_COORDINATES = [170.2, 12.4];
const FAR_COORDINATES = [-175.6, 18.8];

const UNITLESS = 802.2311735206374;
const KILOMETERS = 802.2311735206374;
const MILES = 498.48334074047403;
const DEGREES = 7.214628307617427;
const METERS = 802231.1735206374;
const SELF = 0;
const WEST_TO_FAR = 1678.246484065916;
const FAR_TO_WEST = 1678.246484065917;

const RECORD_KEYS = [
  "unitless",
  "kilometers",
  "miles",
  "degrees",
  "meters",
  "self",
  "west-to-far",
  "far-to-west"
];

const EXPECTED_PORTS = {
  east: { name: "east", coordinates: EAST_COORDINATES },
  north: { name: "north", coordinates: NORTH_COORDINATES },
  west: { name: "west", coordinates: WEST_COORDINATES },
  far: { name: "far", coordinates: FAR_COORDINATES }
};

function createPorts() {
  return {
    east: point([...EAST_COORDINATES], { name: "east" }),
    north: point([...NORTH_COORDINATES], { name: "north" }),
    west: point([...WEST_COORDINATES], { name: "west" }),
    far: point([...FAR_COORDINATES], { name: "far" })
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

// 按题面指定顺序执行；前四次单位记录始终使用同一对 east/north 对象。
function measureRecord(ports) {
  return [
    { key: "unitless", value: rhumbDistance(ports.east, ports.north) },
    {
      key: "kilometers",
      value: rhumbDistance(ports.east, ports.north, { units: "kilometers" })
    },
    {
      key: "miles",
      value: rhumbDistance(ports.east, ports.north, { units: "miles" })
    },
    {
      key: "degrees",
      value: rhumbDistance(ports.east, ports.north, { units: "degrees" })
    },
    {
      key: "meters",
      value: rhumbDistance(ports.east, ports.north, { units: "meters" })
    },
    { key: "self", value: rhumbDistance(ports.east, ports.east) },
    { key: "west-to-far", value: rhumbDistance(ports.west, ports.far) },
    { key: "far-to-west", value: rhumbDistance(ports.far, ports.west) }
  ];
}

const ports = createPorts();
const originalSnapshot = snapshot(ports);
const recordEntries = measureRecord(ports);
const record = Object.fromEntries(recordEntries.map((entry) => [entry.key, entry.value]));

test("记录顺序为先无单位，再公里、英里、角度、米，自身，最后两段跨港反向记录", () => {
  assert.deepStrictEqual(
    recordEntries.map((entry) => entry.key),
    RECORD_KEYS
  );
  assert.equal(recordEntries[0].key, "unitless");
  assert.equal(recordEntries[1].key, "kilometers");
  assert.equal(recordEntries[2].key, "miles");
  assert.equal(recordEntries[3].key, "degrees");
  assert.equal(recordEntries[4].key, "meters");
  assert.equal(recordEntries[5].key, "self");
  assert.equal(recordEntries[6].key, "west-to-far");
  assert.equal(recordEntries[7].key, "far-to-west");
});

test("不写单位与公里是同一个 802.2311735206374，并保留所有指定零头", () => {
  assert.strictEqual(record.unitless, UNITLESS);
  assert.strictEqual(record.kilometers, KILOMETERS);
  assert.strictEqual(record.unitless, record.kilometers);
  assert.strictEqual(record.unitless - record.kilometers, 0);

  assert.strictEqual(record.unitless - 802.23, 0.0011735206373941764);
  assert.strictEqual(record.unitless - 802.2, 0.03117352063736689);
  assert.strictEqual(record.unitless - 802.231, 0.0001735206374178233);
});

test("英里记录锁定 498.48334074047403 及其与三个基准数的差值", () => {
  assert.strictEqual(record.miles, MILES);
  assert.strictEqual(record.miles - 498.48, 0.003340740474016002);
  assert.strictEqual(498.5 - record.miles, 0.01665925952596581);
  assert.strictEqual(record.miles - 498.483, 0.000340740474030099);
  assert.ok(record.miles < record.unitless);
});

test("角度记录锁定 7.214628307617427 及其与 7.21、7.2、7.214 的差值", () => {
  assert.strictEqual(record.degrees, DEGREES);
  assert.strictEqual(record.degrees - 7.21, 0.004628307617426941);
  assert.strictEqual(record.degrees - 7.2, 0.014628307617426728);
  assert.strictEqual(record.degrees - 7.214, 0.0006283076174264934);
  assert.ok(record.degrees < record.miles);
});

test("米记录锁定 802231.1735206374 及其与 802231、802231.17 的差值", () => {
  assert.strictEqual(record.meters, METERS);
  assert.strictEqual(record.meters - 802231, 0.17352063744328916);
  assert.strictEqual(record.meters - 802231.17, 0.003520637401379645);
  assert.ok(record.meters > record.unitless);
});

test("自己量自己放在四次记录之后，东港和北港自身都得到 0", () => {
  assert.strictEqual(record.self, SELF);
  assert.strictEqual(rhumbDistance(ports.east, ports.east), 0);
  assert.strictEqual(rhumbDistance(ports.north, ports.north), 0);
});

test("西港到远港锁定 1678.246484065916 及全部指定差值", () => {
  assert.strictEqual(record["west-to-far"], WEST_TO_FAR);
  assert.strictEqual(record["west-to-far"] - 1678.24, 0.006484065916083637);
  assert.strictEqual(1678.25 - record["west-to-far"], 0.0035159340839072684);
  assert.strictEqual(record["west-to-far"] - 1678.246, 0.0004840659159981442);
  assert.ok(record["west-to-far"] > record.unitless);
});

test("远港回到西港得到 1678.246484065917，只多出指定浮点尾差", () => {
  assert.strictEqual(record["far-to-west"], FAR_TO_WEST);
  assert.strictEqual(
    record["far-to-west"] - record["west-to-far"],
    9.094947017729282e-13
  );
  assert.strictEqual(FAR_TO_WEST - WEST_TO_FAR, 9.094947017729282e-13);
  assert.ok(record["far-to-west"] > record["west-to-far"]);
});

test("全部测量结束后，四个名字和横、竖坐标都保持在原来的点上", () => {
  assert.deepStrictEqual(snapshot(ports), originalSnapshot);
  assert.deepStrictEqual(snapshot(ports), EXPECTED_PORTS);

  assert.equal(ports.east.properties.name, "east");
  assert.equal(ports.north.properties.name, "north");
  assert.equal(ports.west.properties.name, "west");
  assert.equal(ports.far.properties.name, "far");

  assert.strictEqual(ports.east.geometry.coordinates[0], 118.4);
  assert.strictEqual(ports.east.geometry.coordinates[1], 24.6);
  assert.strictEqual(ports.north.geometry.coordinates[0], 121.7);
  assert.strictEqual(ports.north.geometry.coordinates[1], 31.2);
  assert.strictEqual(ports.west.geometry.coordinates[0], 170.2);
  assert.strictEqual(ports.west.geometry.coordinates[1], 12.4);
  assert.strictEqual(ports.far.geometry.coordinates[0], -175.6);
  assert.strictEqual(ports.far.geometry.coordinates[1], 18.8);
});

test("题面的左右、上下和数值长短关系全部成立", () => {
  assert.ok(EAST_COORDINATES[0] < NORTH_COORDINATES[0]);
  assert.ok(EAST_COORDINATES[1] < NORTH_COORDINATES[1]);
  assert.ok(WEST_COORDINATES[0] > 0 && FAR_COORDINATES[0] < 0);
  assert.ok(WEST_COORDINATES[1] < FAR_COORDINATES[1]);

  assert.ok(MILES < UNITLESS);
  assert.ok(DEGREES < MILES);
  assert.ok(METERS > UNITLESS);
  assert.ok(WEST_TO_FAR > UNITLESS);
  assert.ok(FAR_TO_WEST > WEST_TO_FAR);
});
