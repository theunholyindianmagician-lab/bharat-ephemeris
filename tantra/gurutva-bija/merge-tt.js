const fs = require('fs');
const parts = [0, 1, 2, 3, 4, 5].map((i) => require(__dirname + `/sandarbha-tt-${i}.json`));
const rows = []; for (const p of parts) p.jdTT.forEach((jd, j) => rows.push([jd, p.lon[j], p.lat[j]]));
rows.sort((a, b) => a[0] - b[0]);
fs.writeFileSync(__dirname + '/sandarbha-tt.json', JSON.stringify({ keys: parts[0].keys, jdTT: rows.map((r) => r[0]), lon: rows.map((r) => r[1]), lat: rows.map((r) => r[2]) }));
console.log(rows.length, rows[0][0], rows[rows.length - 1][0]);
