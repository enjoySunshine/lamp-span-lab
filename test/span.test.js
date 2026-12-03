const test = require("node:test");
const assert = require("node:assert/strict");
const { rhumbDistance } = require("../index.js");
const { point } = require("@turf/helpers");

test("two ports give a finite span and keep their names", () => {
  const east = point([10, 20], { name: "east" });
  const north = point([12, 24], { name: "north" });
  const span = rhumbDistance(east, north);
  const miles = rhumbDistance(east, north, { units: "miles" });
  assert.ok(span > 0);
  assert.ok(miles > 0);
  assert.notEqual(span, miles);
  assert.equal(rhumbDistance(east, north, { units: "kilometers" }), span);
  assert.equal(east.properties.name, "east");
  assert.equal(north.geometry.coordinates[0], 12);
});

test("a port measured against itself is zero", () => {
  const port = point([30, 40], { name: "port" });
  assert.equal(rhumbDistance(port, port), 0);
  assert.equal(port.properties.name, "port");
});
