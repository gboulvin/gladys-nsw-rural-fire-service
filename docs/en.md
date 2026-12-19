# NSW Rural Fire Service

New South Wales Rural Fire Service incidents around your home

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **NSW Rural Fire Service** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

The integration reads the public NSW RFS major incidents feed (cloud, no account, no API key). It is meant for homes in **Australia**.

- **Latitude / Longitude**: your home.
- **Radius (km)**: only incidents within this distance are kept (50 by default).
- **Minimum alert level**: ignore incidents below _Advice_, _Watch and Act_ or _Emergency Warning_.
- **Refresh interval**: how often the feed is read (300 s by default, one minute minimum).

Use **Test the NSW RFS feed** to check the connection, then add the device from the Discovery tab.

## Usage

The **NSW RFS incidents** device has three sensors: number of incidents nearby, highest alert level (0 none, 1 advice, 2 watch and act, 3 emergency) and distance of the nearest incident (km, kept at its last value while nothing is nearby).

The first read after a start or a configuration change only records the incidents already known: it fires no trigger.

## Scenes and dashboards

**Triggers**

- _New incident nearby_: an incident appeared within the radius. Filter by alert level; variables: name, alert level, distance, location, type, status, size.
- _Alert level raised_: the alert level of an incident nearby went up; same variables plus the previous level.

**Action**

- _Refresh the incidents_: reads the feed now and returns the number of incidents, the highest alert level and the nearest distance (-1 if none).

**Widget** _Fire incidents_: count, nearest distance, highest alert level, the list of the nearest incidents and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-nsw-rural-fire-service/issues).

This integration is not affiliated with the NSW Rural Fire Service. For your safety, always follow the official channels (Fires Near Me, 000).
