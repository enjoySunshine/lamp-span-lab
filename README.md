# lamp-span-lab

Measure the rhumb span between named lamp ports.

## Run tests

```sh
npm test
```

The record tests in `test/lamp-span-records.test.js` lock the ordered
East/North, West/Far measurements, every full-precision remainder, and the
requirement that port names and coordinates remain unchanged.

## Replay the ordered record

```sh
npm run verify:records
```

The human-readable record is [`LAMP-SPAN-RECORD.md`](./LAMP-SPAN-RECORD.md).
