# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-19

### Added

- First version of the NSW Rural Fire Service integration, created from the Gladys JavaScript template.
- Incidents of the public NSW RFS major incidents feed around your home: incident count, highest alert level and nearest distance sensors, with a radius and a minimum alert level in the configuration.
- Scene triggers `new_incident` and `alert_level_raised`, scene action `refresh_incidents`, and the `incidents` dashboard widget.
- "Test the NSW RFS feed" button in the configuration; descriptions and texts in English, French, German and Spanish; Australia only (`countries`), cloud transport.

### Changed

- `@gladysassistant/integration-sdk` checked against its latest version (0.16.1, already in use).

### Removed

- The demo devices, the Open-Meteo example and their scene entries, widget and tests from the template.

[Unreleased]: https://github.com/gboulvin/gladys-nsw-rural-fire-service/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-nsw-rural-fire-service/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-nsw-rural-fire-service/releases/tag/v1.1.0
