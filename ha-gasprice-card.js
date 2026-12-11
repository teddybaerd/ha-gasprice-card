/*
 * ha-gasprice-card - Spritpreise im Tankstellenstil für Home Assistant
 * Datenquelle: die Entitäten der Integration "Tankerkönig"
 * MIT-Lizenz
 */
const GP_VERSION = '0.1.0';

const GELB = '#ffd200';
const GRUEN = '#4caf50';
const ROT = '#d34a32';
const GRAU = '#6b6b6b';

const KRAFTSTOFF = { e10: 'Super E10', e5: 'Super E5', diesel: 'Diesel' };

// Standard-Zeitraum für den Durchschnitt
const STD_ZEIT = 72;
const STD_EINHEIT = 'hours';

// Wie oft der Durchschnitt neu aus der Langzeitstatistik geholt wird
const NEU_LADEN_MS = 10 * 60 * 1000;

/* ---------- Sprachen: Deutsch bei deutscher Oberfläche, sonst Englisch ---------- */
const TEXTE = {
  de: {
    titel: 'Benzinpreise',
    geoeffnet: 'Geöffnet',
    geschlossen: 'Geschlossen',
    guenstigste: 'günstigste',
    unbekannt: 'Status unbekannt',
    pilleMehrere: (n, preis) => `${n} Tankstellen ab ${preis}`,
    keinPreis: 'kein Preis',
    fehlt: 'Sensor nicht gefunden',
    leer: 'Noch keine Tankstelle ausgewählt. Füge im Karteneditor einen Ort und Tankstellen hinzu.',
    stunden: (n) => `${n} h`,
    tage: (n) => `${n} ${n === 1 ? 'Tag' : 'Tage'}`,
    wenigDaten: (n) => `(erst ${n} T. Daten)`,
    keineDaten: '– noch keine Daten',
    meinOrt: 'Mein Ort',
    label: {
      title: 'Titel',
      subtitle: 'Untertitel (leer = Kraftstoffart)',
      average_period: 'Zeitraum für den Durchschnitt',
      average_unit: 'Einheit',
      name: 'Name des Ortes',
      entity: 'Tankstelle (Preissensor)',
      average: 'Durchschnittspreis anzeigen',
    },
    einheitStunden: 'Stunden',
    einheitTage: 'Tage',
    ort: 'Ort',
    ortHoch: 'Ort nach oben',
    ortRunter: 'Ort nach unten',
    ortLoeschen: 'Ort löschen',
    ortNeu: 'Ort hinzufügen',
    stationNeu: 'Tankstelle hinzufügen',
    stationWeg: 'Tankstelle entfernen',
    beschreibung: 'Spritpreise im Tankstellenstil (Tankerkönig), nach Orten gruppiert, mit visuellem Editor',
  },
  en: {
    titel: 'Fuel prices',
    geoeffnet: 'Open',
    geschlossen: 'Closed',
    guenstigste: 'cheapest',
    unbekannt: 'Status unknown',
    pilleMehrere: (n, preis) => `${n} stations from ${preis}`,
    keinPreis: 'no price',
    fehlt: 'Sensor not found',
    leer: 'No station selected yet. Add a location and stations in the card editor.',
    stunden: (n) => `${n} h`,
    tage: (n) => `${n} ${n === 1 ? 'day' : 'days'}`,
    wenigDaten: (n) => `(only ${n} d of data)`,
    keineDaten: '– no data yet',
    meinOrt: 'My town',
    label: {
      title: 'Title',
      subtitle: 'Subtitle (empty = fuel type)',
      average_period: 'Period for the average',
      average_unit: 'Unit',
      name: 'Location name',
      entity: 'Station (price sensor)',
      average: 'Show average price',
    },
    einheitStunden: 'Hours',
    einheitTage: 'Days',
    ort: 'Location',
    ortHoch: 'Move location up',
    ortRunter: 'Move location down',
    ortLoeschen: 'Delete location',
    ortNeu: 'Add location',
    stationNeu: 'Add station',
    stationWeg: 'Remove station',
    beschreibung: 'Fuel prices in gas station style (Tankerkoenig), grouped by location, with a visual editor',
  },
};
const sprache = (hass) => (String(hass?.locale?.language || hass?.language || 'en').toLowerCase().startsWith('de') ? 'de' : 'en');

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ---------- Sieben-Segment-Anzeige (SVG, keine externe Schriftart) ---------- */
const SEG = {
  a: '5,2 19,2 22,5 19,8 5,8 2,5',        g: '5,19 19,19 22,22 19,25 5,25 2,22',
  d: '5,36 19,36 22,39 19,42 5,42 2,39',  f: '1,6 4,9 4,18 1,21 -2,18 -2,9',
  b: '23,6 26,9 26,18 23,21 20,18 20,9',  e: '1,23 4,26 4,35 1,38 -2,35 -2,26',
  c: '23,23 26,26 26,35 23,38 20,35 20,26',
};
const MUSTER = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g' };

const ziffer = (z, farbe, h) => `
  <svg viewBox="-3 0 30 44" style="height:${h}px;width:${(h * 30) / 44}px;display:block;transform:skewX(-4deg)">
    ${Object.entries(SEG).map(([k, p]) => `<polygon points="${p}" fill="${MUSTER[z].includes(k) ? farbe : 'rgba(255,255,255,.07)'}"/>`).join('')}
  </svg>`;

// Anzeige wie an der Preistafel: 1,72 groß, dritte Nachkommastelle hochgestellt
const tafel = (preis, farbe, ansage) => {
  const t = preis > 0 ? preis.toFixed(3) : '-.---';
  return `
    <div class="tafel" role="img" aria-label="${esc(ansage)}" style="display:flex;align-items:flex-start;justify-content:center;gap:1px;background:#050505;border:2px solid #333;border-radius:8px;padding:7px 8px;flex:none">
      ${ziffer(t[0], farbe, 42)}
      <div style="align-self:flex-end;width:6px;height:6px;margin:0 1px 1px;background:${farbe}"></div>
      ${ziffer(t[2], farbe, 42)}${ziffer(t[3], farbe, 42)}
      <div style="margin-left:3px">${ziffer(t[4], farbe, 22)}</div>
    </div>`;
};

const euro = (n, lang, stellen = 3) => (lang === 'de' ? `${n.toFixed(stellen).replace('.', ',')} €` : `€${n.toFixed(stellen)}`);
// Verglichen wird auf volle Cent (die großen Ziffern)
const cent = (p) => Math.floor(p * 100 + 0.0001);

/* ---------- Konfiguration auswerten ---------- */
const stationenVon = (ort) => (ort.stations || []).map((s) => (typeof s === 'string' ? { entity: s } : s || {}));

const zeitraum = (config, station, T = TEXTE.en) => {
  const wert = Number(station.average_period ?? config.average_period ?? STD_ZEIT) || STD_ZEIT;
  const einheit = (station.average_unit ?? config.average_unit ?? STD_EINHEIT) === 'days' ? 'days' : 'hours';
  const stunden = Math.max(1, einheit === 'days' ? wert * 24 : wert);
  const text = einheit === 'days' ? T.tage(wert) : T.stunden(wert);
  return { stunden, text };
};

// Öffnungsstatus: gleiches Gerät wie der Preissensor (unabhängig vom Entitätsnamen)
const statusEntitaet = (hass, id) => {
  const geraet = hass.entities?.[id]?.device_id;
  if (!geraet) return undefined;
  const kandidaten = Object.values(hass.entities).filter((e) => e.device_id === geraet && e.entity_id.startsWith('binary_sensor.'));
  const treffer =
    kandidaten.find((e) => e.platform === 'tankerkoenig' && e.translation_key === 'status') ||
    kandidaten.find((e) => hass.states[e.entity_id]?.attributes.device_class === 'opening');
  return treffer?.entity_id;
};

/* ---------- Karte ---------- */
class HaGaspriceCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._schnitte = {};
    this.shadowRoot.addEventListener('click', (ev) => this._antippen(ev));
    this.shadowRoot.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        this._antippen(ev);
      }
    });
  }

  static getConfigElement() {
    return document.createElement('ha-gasprice-card-editor');
  }

  static getStubConfig(hass) {
    return { locations: [{ name: TEXTE[sprache(hass)].meinOrt, stations: [] }] };
  }

  setConfig(config) {
    if (config.locations !== undefined && !Array.isArray(config.locations)) {
      throw new Error('"locations" muss eine Liste sein');
    }
    this._config = config;
    this._signatur = null;
    this._ladeSchnitte();
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._ladeSchnitte();
    this._render();
  }

  getCardSize() {
    const orte = this._config?.locations || [];
    return 2 + orte.reduce((n, o) => n + 1 + stationenVon(o).length * 2, 0);
  }

  getGridOptions() {
    return { columns: 'full', rows: 'auto' };
  }

  _antippen(ev) {
    const kachel = ev.composedPath().find((el) => el.dataset && el.dataset.entity);
    if (!kachel) return;
    this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId: kachel.dataset.entity } }));
  }

  // Welche Durchschnitte werden gebraucht?
  _wuensche() {
    return (this._config?.locations || [])
      .flatMap(stationenVon)
      .filter((s) => s.entity && s.average)
      .map((s) => ({ entity: s.entity, ...zeitraum(this._config, s) }));
  }

  async _ladeSchnitte() {
    if (!this._hass?.callWS || !this._config) return;
    const wuensche = this._wuensche();
    if (!wuensche.length) return;
    const schluessel = JSON.stringify(wuensche);
    if (schluessel === this._schluessel && Date.now() - this._geladen < NEU_LADEN_MS) return;
    this._schluessel = schluessel;
    this._geladen = Date.now();

    // Eine Abfrage je Zeitraum
    const gruppen = new Map();
    wuensche.forEach((w) => gruppen.set(w.stunden, [...(gruppen.get(w.stunden) || []), w.entity]));

    const neu = { ...this._schnitte };
    await Promise.all(
      [...gruppen].map(async ([stunden, ids]) => {
        try {
          const antwort = await this._hass.callWS({
            type: 'recorder/statistics_during_period',
            start_time: new Date(Date.now() - stunden * 3600000).toISOString(),
            statistic_ids: [...new Set(ids)],
            period: 'hour',
            types: ['mean'],
          });
          ids.forEach((id) => {
            const werte = (antwort[id] || []).filter((z) => typeof z.mean === 'number' && z.mean > 0);
            if (!werte.length) {
              neu[`${id}|${stunden}`] = null; // abgefragt, aber noch keine Werte
              return;
            }
            neu[`${id}|${stunden}`] = {
              mittel: werte.reduce((sum, z) => sum + z.mean, 0) / werte.length,
              // seit wann innerhalb des Zeitraums überhaupt Daten vorliegen
              abdeckung: (Date.now() - new Date(werte[0].start).getTime()) / 3600000,
            };
          });
        } catch (err) {
          console.warn('ha-gasprice-card: Statistik konnte nicht geladen werden', err);
        }
      }),
    );
    // Zwischenzeitlich geänderte Konfiguration: Ergebnis verwerfen
    if (schluessel !== this._schluessel) return;
    this._schnitte = neu;
    this._signatur = null;
    this._render();
  }

  _station(roh, ortsname) {
    const s = this._hass.states[roh.entity];
    const a = s ? s.attributes : {};
    const statusId = statusEntitaet(this._hass, roh.entity);
    const status = statusId ? this._hass.states[statusId]?.state : undefined;
    const preis = s && parseFloat(s.state) > 0 ? parseFloat(s.state) : 0;
    return {
      roh,
      id: roh.entity,
      fehlt: !s,
      a,
      preis,
      kraftstoff: a.fuel_type || '',
      // null = kein bzw. unbekannter Status
      offen: status === 'on' ? true : status === 'off' ? false : null,
      ohneStatus: !statusId,
      ort: ortsname,
    };
  }

  _render() {
    if (!this._config || !this._hass) return;
    const orte = (this._config.locations || []).map((o) => {
      const stationen = stationenVon(o).filter((s) => s.entity).map((s) => this._station(s, o.name || ''));
      // Geöffnete zuerst, dann nach Preis
      const rang = (s) => (s.offen === false ? 1 : 0);
      stationen.sort((x, y) => rang(x) - rang(y) || (x.preis || 99) - (y.preis || 99));
      return { name: o.name || '', stationen };
    });
    const alle = orte.flatMap((o) => o.stationen);

    const lang = sprache(this._hass);
    const T = TEXTE[lang];
    const signatur = JSON.stringify([lang, this._config, orte, this._schnitte]);
    if (signatur === this._signatur) return;
    this._signatur = signatur;

    // Günstigste je Kraftstoffart (nur geöffnete bzw. solche ohne Statussensor)
    const zaehlt = (s) => s.preis > 0 && (s.offen === true || s.ohneStatus);
    const min = {};
    alle.filter(zaehlt).forEach((s) => {
      min[s.kraftstoff] = Math.min(min[s.kraftstoff] ?? Infinity, s.preis);
    });
    const istBest = (s) => zaehlt(s) && cent(s.preis) === cent(min[s.kraftstoff]);

    const arten = [...new Set(alle.map((s) => s.kraftstoff).filter(Boolean))];
    const gemischt = arten.length > 1;
    const untertitel = this._config.subtitle || arten.map((k) => KRAFTSTOFF[k] || k).join(' · ');

    // Pille nur, wenn genau eine Kraftstoffart angezeigt wird
    let pille = '';
    const beste = gemischt ? [] : alle.filter(istBest);
    if (beste.length) {
      const preis = Math.min(...beste.map((s) => s.preis));
      pille = beste.length === 1
        ? `${beste[0].a.brand || ''} ${beste[0].a.city || beste[0].ort} · ${euro(preis, lang)}`
        : T.pilleMehrere(beste.length, euro(preis, lang));
    }

    const kachel = (s) => {
      if (s.fehlt) {
        return `
          <div style="border-radius:10px;padding:8px 10px;background:var(--secondary-background-color);border-left:4px solid ${ROT};font-size:12px;color:var(--secondary-text-color);overflow-wrap:anywhere">
            ${T.fehlt}: ${esc(s.id)}
          </div>`;
      }
      const guenstig = istBest(s);
      const zu = s.offen === false;
      const rand = zu ? GRAU : guenstig ? GRUEN : GELB;
      const adresse = `${String(s.a.street || '').trim()} ${s.a.house_number || ''}`.trim();
      // Ort nur nennen, wenn er von der Überschrift abweicht
      const ortsteil = s.a.city && s.a.city !== s.ort ? `, ${s.a.city}` : '';
      const art = gemischt && s.kraftstoff ? ` · ${KRAFTSTOFF[s.kraftstoff] || s.kraftstoff}` : '';
      let zeile = '';
      if (s.offen === true) zeile = `<span style="color:${GRUEN}">● ${T.geoeffnet}${guenstig ? ` · ${T.guenstigste}` : ''}</span>`;
      else if (zu) zeile = `<span style="color:${ROT}">● ${T.geschlossen}</span>`;
      else if (!s.ohneStatus) zeile = `<span style="color:var(--secondary-text-color)">● ${T.unbekannt}</span>`;
      else if (guenstig) zeile = `<span style="color:${GRUEN}">● ${T.guenstigste}</span>`;
      return `
        <div data-entity="${esc(s.id)}" role="button" tabindex="0"
             style="display:flex;align-items:center;gap:10px;border-radius:10px;padding:8px 10px;background:var(--secondary-background-color);border-left:4px solid ${rand};cursor:pointer">
          <div style="flex:1;min-width:0">
            <div style="font-size:15px;font-weight:700;color:var(--primary-text-color)">${esc(s.a.brand || s.a.friendly_name || s.id)}</div>
            <div style="font-size:12px;color:var(--secondary-text-color);overflow-wrap:anywhere">${esc(adresse + ortsteil + art)}</div>
            <div style="font-size:11px;font-weight:600;margin-top:3px">${zeile}</div>
          </div>
          ${tafel(s.preis, zu ? GRAU : guenstig ? '#5dff7a' : GELB, s.preis > 0 ? euro(s.preis, lang) : T.keinPreis)}
        </div>`;
    };

    const durchschnitt = (s) => {
      if (!s.roh.average || s.fehlt) return '';
      const z = zeitraum(this._config, s.roh, T);
      const d = this._schnitte[`${s.id}|${z.stunden}`];
      if (d === undefined) return ''; // noch nicht geladen
      // Hinweis, wenn noch deutlich weniger Daten vorliegen als gewünscht
      const hinweis = d && z.stunden - d.abdeckung > 24 ? ` ${T.wenigDaten(Math.max(1, Math.round(d.abdeckung / 24)))}` : '';
      const art = gemischt && s.kraftstoff ? ` ${KRAFTSTOFF[s.kraftstoff] || s.kraftstoff}` : '';
      return `<span>${esc(`${s.a.brand || ''}${art} ${z.text} ⌀`)} ${d ? euro(d.mittel, lang, 2) + hinweis : T.keineDaten}</span>`;
    };

    const abschnitt = (o) => `
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-top:6px">
        <span style="font-size:15px;font-weight:700;color:var(--primary-text-color)">${esc(o.name)}</span>
        <span style="display:flex;flex-direction:column;align-items:flex-end;text-align:right;font-size:12px;color:var(--secondary-text-color)">${o.stationen.map(durchschnitt).join('')}</span>
      </div>
      ${o.stationen.map(kachel).join('')}`;

    const inhalt = alle.length
      ? orte.map(abschnitt).join('')
      : `<div style="padding:10px 2px;font-size:14px;color:var(--secondary-text-color)">${T.leer}</div>`;

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        ha-card { overflow: hidden; line-height: 1.35; text-align: left; }
        [data-entity]:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 1px; }
      </style>
      <ha-card>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:12px 14px;background:#101828;color:#fff">
          <div style="width:52px;height:52px;border-radius:50%;border:2px solid ${GELB};color:${GELB};display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.06);flex:none">
            <ha-icon icon="mdi:gas-station" style="--mdc-icon-size:28px"></ha-icon>
          </div>
          <div style="flex:1;min-width:150px">
            <div style="font-size:18px;font-weight:600">${esc(this._config.title || T.titel)}</div>
            <div style="font-size:12px;color:#b8c2d1;margin-top:3px">${esc(untertitel)}</div>
          </div>
          ${pille ? `<span style="padding:3px 10px;border-radius:12px;font-size:12px;font-weight:600;background:${GRUEN};color:#fff">${esc(pille)}</span>` : ''}
        </div>
        <div style="height:3px;background:repeating-linear-gradient(90deg, ${GELB} 0 22px, transparent 22px 36px)"></div>
        <div style="display:flex;flex-direction:column;gap:8px;padding:8px 12px 12px">${inhalt}</div>
      </ha-card>`;
  }
}

/* ---------- Visueller Editor ---------- */
const zeitFelder = (T) => ({
  type: 'grid',
  name: '',
  schema: [
    { name: 'average_period', required: true, selector: { number: { min: 1, max: 8760, mode: 'box' } } },
    {
      name: 'average_unit',
      required: true,
      selector: { select: { mode: 'dropdown', options: [{ value: 'hours', label: T.einheitStunden }, { value: 'days', label: T.einheitTage }] } },
    },
  ],
});

class HaGaspriceCardEditor extends HTMLElement {
  get _T() {
    return TEXTE[sprache(this._hass)];
  }

  setConfig(config) {
    this._config = config;
    this._update();
  }

  set hass(hass) {
    this._hass = hass;
    this._update();
  }

  _orte() {
    return (this._config.locations || []).map((o) => ({ ...o, stations: stationenVon(o).map((s) => ({ ...s })) }));
  }

  _melden(config) {
    this._config = config;
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config }, bubbles: true, composed: true }));
    this._update();
  }

  // Änderungen an der Orts-/Stationsliste
  _aendern(fn) {
    const locations = this._orte();
    fn(locations);
    this._melden({ ...this._config, locations });
  }

  _form(schema, onChange) {
    const form = document.createElement('ha-form');
    form.computeLabel = (s) => this._T.label[s.name] || s.name;
    form.schema = schema;
    form.addEventListener('value-changed', (ev) => {
      ev.stopPropagation();
      onChange({ ...ev.detail.value });
    });
    return form;
  }

  _knopf(icon, text, onClick, deaktiviert = false) {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = text;
    b.setAttribute('aria-label', text);
    b.disabled = deaktiviert;
    const i = document.createElement('ha-icon');
    i.setAttribute('icon', icon);
    b.appendChild(i);
    b.addEventListener('click', onClick);
    return b;
  }

  _plusKnopf(text, onClick) {
    const b = this._knopf('mdi:plus', text, onClick);
    b.className = 'plus';
    b.append(text);
    return b;
  }

  // Oberfläche nur neu aufbauen, wenn sich die Struktur ändert (sonst verliert das Eingabefeld den Fokus)
  _aufbauen(orte) {
    const T = this._T;
    this.innerHTML = `<style>
      ha-gasprice-card-editor { display: block; }
      .gp-ort { border: 1px solid var(--divider-color, #ccc); border-radius: 12px; padding: 10px 12px 12px; margin-top: 12px; }
      .gp-kopf { display: flex; align-items: center; gap: 4px; margin-bottom: 8px; }
      .gp-kopf span { flex: 1; font-weight: 600; }
      .gp-station { display: flex; align-items: flex-start; gap: 6px; border-top: 1px solid var(--divider-color, #ccc); padding-top: 10px; margin-top: 10px; }
      .gp-station ha-form { flex: 1; min-width: 0; }
      ha-gasprice-card-editor button { display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-width: 36px; height: 36px; border: 0; border-radius: 18px; background: transparent; color: var(--primary-text-color); cursor: pointer; font: inherit; }
      ha-gasprice-card-editor button:hover { background: var(--secondary-background-color); }
      ha-gasprice-card-editor button:disabled { opacity: .3; cursor: default; }
      ha-gasprice-card-editor button.plus { color: var(--primary-color); font-weight: 600; padding: 0 14px 0 8px; margin-top: 10px; }
      ha-gasprice-card-editor .gp-leer { display: block; margin-top: 8px; font-size: 12px; color: var(--secondary-text-color); }
    </style>`;

    this._kartenForm = this._form(
      [{ name: 'title', selector: { text: {} } }, { name: 'subtitle', selector: { text: {} } }, zeitFelder(T)],
      (v) => {
        const neu = { ...this._config, ...v };
        ['title', 'subtitle', 'average_period'].forEach((k) => {
          if (!neu[k]) delete neu[k];
        });
        if (neu.average_period === STD_ZEIT) delete neu.average_period;
        if (neu.average_unit === STD_EINHEIT) delete neu.average_unit;
        if (neu.title === T.titel) delete neu.title;
        this._melden(neu);
      },
    );
    this.appendChild(this._kartenForm);

    this._ortForms = [];
    orte.forEach((ort, i) => {
      const box = document.createElement('div');
      box.className = 'gp-ort';

      const kopf = document.createElement('div');
      kopf.className = 'gp-kopf';
      const nr = document.createElement('span');
      nr.textContent = `${T.ort} ${i + 1}`;
      const tausche = (j) => this._aendern((l) => ([l[i], l[j]] = [l[j], l[i]]));
      kopf.append(
        nr,
        this._knopf('mdi:arrow-up', T.ortHoch, () => tausche(i - 1), i === 0),
        this._knopf('mdi:arrow-down', T.ortRunter, () => tausche(i + 1), i === orte.length - 1),
        this._knopf('mdi:delete', T.ortLoeschen, () => this._aendern((l) => l.splice(i, 1))),
      );
      box.appendChild(kopf);

      const nameForm = this._form([{ name: 'name', selector: { text: {} } }], (v) =>
        this._aendern((l) => {
          l[i].name = v.name || '';
        }),
      );
      box.appendChild(nameForm);

      const stationForms = ort.stations.map((_, k) => {
        const zeile = document.createElement('div');
        zeile.className = 'gp-station';
        const form = this._form([], (v) =>
          this._aendern((l) => {
            const s = { entity: v.entity || '' };
            if (v.average) {
              s.average = true;
              // Nur speichern, was vom Standard der Karte abweicht
              const stdZeit = this._config.average_period ?? STD_ZEIT;
              const stdEinheit = this._config.average_unit ?? STD_EINHEIT;
              const zeit = v.average_period || stdZeit;
              const einheit = v.average_unit || stdEinheit;
              if (zeit !== stdZeit || einheit !== stdEinheit) {
                s.average_period = zeit;
                s.average_unit = einheit;
              }
            }
            l[i].stations[k] = s;
          }),
        );
        zeile.append(form, this._knopf('mdi:close', T.stationWeg, () => this._aendern((l) => l[i].stations.splice(k, 1))));
        box.appendChild(zeile);
        return form;
      });

      box.appendChild(this._plusKnopf(T.stationNeu, () => this._aendern((l) => l[i].stations.push({ entity: '' }))));
      this.appendChild(box);
      this._ortForms.push({ nameForm, stationForms });
    });

    this.appendChild(this._plusKnopf(T.ortNeu, () => this._aendern((l) => l.push({ name: '', stations: [{ entity: '' }] }))));
  }

  _update() {
    if (!this._hass || !this._config) return;
    const orte = this._orte();
    const struktur = JSON.stringify([sprache(this._hass), orte.map((o) => o.stations.length)]);
    if (struktur !== this._struktur) {
      this._struktur = struktur;
      this._aufbauen(orte);
    }
    const stdZeit = this._config.average_period ?? STD_ZEIT;
    const stdEinheit = this._config.average_unit ?? STD_EINHEIT;
    const setze = (form, data) => {
      form.hass = this._hass;
      form.data = data;
    };
    setze(this._kartenForm, {
      title: this._config.title ?? this._T.titel,
      subtitle: this._config.subtitle ?? '',
      average_period: stdZeit,
      average_unit: stdEinheit,
    });
    orte.forEach((ort, i) => {
      const { nameForm, stationForms } = this._ortForms[i];
      setze(nameForm, { name: ort.name || '' });
      ort.stations.forEach((s, k) => {
        const form = stationForms[k];
        // Schema nur bei Änderung neu setzen
        const mitSchnitt = !!s.average;
        if (form._mitSchnitt !== mitSchnitt) {
          form._mitSchnitt = mitSchnitt;
          form.schema = [
            { name: 'entity', selector: { entity: { filter: [{ integration: 'tankerkoenig', domain: 'sensor' }] } } },
            { name: 'average', selector: { boolean: {} } },
            ...(mitSchnitt ? [zeitFelder(this._T)] : []),
          ];
        }
        setze(form, {
          entity: s.entity || '',
          average: mitSchnitt,
          average_period: s.average_period ?? stdZeit,
          average_unit: s.average_unit ?? stdEinheit,
        });
      });
    });
  }
}

if (!customElements.get('ha-gasprice-card')) customElements.define('ha-gasprice-card', HaGaspriceCard);
if (!customElements.get('ha-gasprice-card-editor')) customElements.define('ha-gasprice-card-editor', HaGaspriceCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({
  type: 'ha-gasprice-card',
  name: 'Gasprice Card',
  description: TEXTE[sprache({ language: navigator.language })].beschreibung,
  preview: false,
  documentationURL: 'https://github.com/teddybaerd/ha-gasprice-card',
});
console.info(`%c HA-GASPRICE-CARD %c v${GP_VERSION} `, 'background:#101828;color:#ffd200', 'background:#ffd200;color:#101828');
