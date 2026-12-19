// -----------------------------------------------------------------------------
// Dashboard widget: the incidents around home. The content is declarative
// (see the SDK README): the core renders it with its own theme.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { ALERT_LEVELS } from './config.js';
import { incidentsDevice, lastRead, readFeed, FEATURE } from './devices/incidents.js';

const logger = createLogger({ name: 'widgets' });

export const INCIDENTS_WIDGET = 'incidents';
const ACTIONS = { REFRESH: 'refresh' };

const MAX_ITEMS = 8;

// Badge text (16 characters at most) and color of each alert level.
const LEVELS = {
  not_applicable: {
    color: WIDGET_COLORS.NEUTRAL,
    badge: { en: 'N/A', fr: 'N/A', de: 'k. A.', es: 'N/D' },
  },
  advice: {
    color: WIDGET_COLORS.INFO,
    badge: { en: 'Advice', fr: 'Avis', de: 'Hinweis', es: 'Aviso' },
  },
  watch_and_act: {
    color: WIDGET_COLORS.WARNING,
    badge: { en: 'Watch and Act', fr: 'Vigilance', de: 'Achtung', es: 'Atención' },
  },
  emergency_warning: {
    color: WIDGET_COLORS.DANGER,
    badge: { en: 'Emergency', fr: 'Urgence', de: 'Notfall', es: 'Emergencia' },
  },
};

const pick = (texts, language) => texts[language] ?? texts.en;

function featureId(gladys, config, key) {
  const device = incidentsDevice.buildDevice(gladys, config);
  return device.features.find((feature) => feature.external_id.endsWith(key)).external_id;
}

function card(incident, language) {
  const level = LEVELS[incident.alert_level];
  const details = [incident.type, incident.status, incident.size].filter(Boolean).join(' · ');
  const description = [
    incident.location,
    incident.council_area,
    details,
    incident.agency,
    incident.updated,
  ]
    .filter(Boolean)
    .join('\n');
  return {
    title: incident.title.slice(0, 60) || incident.location.slice(0, 60),
    subtitle: `${incident.distance_km} km`,
    badge: { text: pick(level.badge, language), color: level.color },
    ...(description ? { description } : {}),
    ...(incident.link.startsWith('https://')
      ? {
          links: [
            {
              url: incident.link,
              label: { en: 'NSW RFS', fr: 'NSW RFS', de: 'NSW RFS', es: 'NSW RFS' },
            },
          ],
        }
      : {}),
  };
}

export const WIDGETS = {
  [INCIDENTS_WIDGET]: {
    async get(gladys, { config, language = 'en', fetchFn }) {
      logger.debug(`onWidgetGet <- ${INCIDENTS_WIDGET}`);
      const read = lastRead() ?? (await readFeed(gladys, config, fetchFn));
      const { incidents, summary } = read;
      const components = [
        // Live tiles bound to the device features.
        {
          type: 'value',
          label: { en: 'Incidents', fr: 'Incidents', de: 'Einsätze', es: 'Incidentes' },
          icon: 'flame',
          device_feature: featureId(gladys, config, FEATURE.COUNT),
        },
        {
          type: 'value',
          label: { en: 'Nearest', fr: 'Le plus proche', de: 'Nächster', es: 'Más cercano' },
          icon: 'map-pin',
          device_feature: featureId(gladys, config, FEATURE.NEAREST_KM),
        },
        {
          type: 'status',
          items: [
            {
              label: {
                en: 'Highest alert level',
                fr: "Niveau d'alerte maximal",
                de: 'Höchste Warnstufe',
                es: 'Nivel de alerta máximo',
              },
              icon: 'alert-triangle',
              value: pick(LEVELS[ALERT_LEVELS[summary.highestLevel]].badge, language),
              color: LEVELS[ALERT_LEVELS[summary.highestLevel]].color,
            },
          ],
        },
      ];
      if (incidents.length > 0) {
        components.push({
          type: 'card-list',
          display: 'list',
          items: incidents.slice(0, MAX_ITEMS).map((incident) => card(incident, language)),
        });
      }
      components.push({
        type: 'button',
        label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH, params: {} },
      });
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, config, fetchFn }) {
      logger.info(`onWidgetAction <- ${INCIDENTS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const { summary } = await readFeed(gladys, config, fetchFn);
        return {
          en: `${summary.count} incident(s) around home.`,
          fr: `${summary.count} incident(s) autour de chez vous.`,
          de: `${summary.count} Einsatz/Einsätze in Ihrer Nähe.`,
          es: `${summary.count} incidente(s) cerca de su casa.`,
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
