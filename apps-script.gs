/**
 * Redshield Games Quest: shared progress storage.
 *
 * Paste this into the "Redshield Games Progress Data" Google Sheet:
 *   Extensions > Apps Script, delete what's there, paste this, Save.
 * Then: Deploy > New deployment > type "Web app"
 *   Execute as: Me    Who has access: Anyone
 * Copy the Web app URL and put it in index.html (const API = "...").
 *
 * The Coach PIN lives in the Settings tab, cell B1. Tasks and stars can only
 * be saved with the right PIN; the PIN is never sent to the web page.
 */

const DATA = 'Data', SUMMARY = 'Summary', SETTINGS = 'Settings';

function doGet() {
  return json_(read_());
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const raw = (e && e.postData && e.postData.contents) || '{}';
    if (raw.length > 60000) return json_({ ok: false, error: 'too-big' });
    const b = JSON.parse(raw);
    const pin = String(sheet_(SETTINGS).getRange('B1').getDisplayValue()).trim();

    if (b.action === 'checkPin') return json_({ ok: String(b.pin) === pin });

    // Kids can change their own look without the PIN.
    if (b.action === 'look') {
      let players = read_().players;
      if (!players && b.base && b.base.ian && b.base.nick) players = b.base; // first save ever
      if (!players || !players[b.player]) return json_({ ok: false, error: 'player' });
      const p = players[b.player];
      if (typeof b.avatar === 'string' && b.avatar.length <= 8) p.avatar = b.avatar;
      if (/^#[0-9a-fA-F]{6}$/.test(b.color || '')) p.color = b.color;
      if (typeof b.game === 'string') p.game = b.game.slice(0, 40);
      return json_(write_(players, b.summary));
    }

    // Everything below needs the Coach PIN.
    if (String(b.pin) !== pin) return json_({ ok: false, error: 'pin' });

    if (b.action === 'save') {
      if (!b.players || !b.players.ian || !b.players.nick) return json_({ ok: false, error: 'data' });
      return json_(write_(b.players, b.summary));
    }
    if (b.action === 'setPin') {
      const np = String(b.newPin || '');
      if (!/^\d{4,8}$/.test(np)) return json_({ ok: false, error: 'format' });
      sheet_(SETTINGS).getRange('B1').setNumberFormat('@').setValue(np);
      return json_({ ok: true });
    }
    return json_({ ok: false, error: 'action' });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function read_() {
  const s = sheet_(DATA);
  const v = s.getRange('A2').getValue();
  const t = s.getRange('B2').getValue();
  return { ok: true, players: v ? JSON.parse(v) : null, updated: t ? new Date(t).toISOString() : null };
}

function write_(players, summary) {
  const s = sheet_(DATA);
  const now = new Date();
  s.getRange('A2:B2').setValues([[JSON.stringify(players), now]]);
  if (Array.isArray(summary) && summary.length) {
    const rows = summary.slice(0, 10).map(r => r.slice(0, 8).map(clean_));
    while (rows.some(r => r.length < 8)) rows.forEach(r => { while (r.length < 8) r.push(''); });
    const t = sheet_(SUMMARY);
    t.getRange(2, 1, rows.length, 8).setValues(rows);
    t.getRange('J1').setValue('Last update: ' + now);
  }
  return { ok: true, updated: now.toISOString() };
}

// Keep typed text as text (never as a formula).
function clean_(v) {
  if (typeof v === 'number') return v;
  const s = String(v == null ? '' : v).slice(0, 60);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function sheet_(name) {
  const ss = SpreadsheetApp.getActive();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
