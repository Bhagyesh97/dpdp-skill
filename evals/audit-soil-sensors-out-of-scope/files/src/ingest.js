import { db } from './db.js';
import { app } from './app.js';

// Probes authenticate with a per-station key. There are no human accounts in this system.
app.post('/readings', stationKey, async (req, res) => {
  const { moisture_pct, ph, temp_c, operator = 'auto' } = req.body;
  await db.readings.insert({ station_id: req.station.id, taken_at: new Date(), moisture_pct, ph, temp_c, operator });
  console.log('reading', req.station.station_name, req.body);
  res.sendStatus(204);
});

async function stationKey(req, res, next) {
  req.station = await db.stations.byKey(req.get('x-station-key'));
  return req.station ? next() : res.sendStatus(401);
}
