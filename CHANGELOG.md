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

## [1.1.0] - 2026-12-05

### Added

- First version of the Canary integration, created from the Gladys JavaScript template.
- Canary cloud account (email, password) and refresh interval in the configuration, with a "Test the Canary account" button.
- One camera device per Canary device (latest motion thumbnail as image, motion, temperature, humidity, air quality and battery sensors) and one device per location holding its monitoring mode.
- Scene triggers `motion_detected`, `mode_changed` and `device_offline`; scene actions `set_mode` and `refresh_now`; dashboard widget `canary_status`.
- Cover image, and descriptions in English, French, German and Spanish.

### Changed

- The SDK `@gladysassistant/integration-sdk` was already at its latest version (0.16.1).

### Removed

- The demonstration devices, the Open-Meteo example and their tests of the template.

[Unreleased]: https://github.com/gboulvin/gladys-canary/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-canary/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-canary/releases/tag/v1.1.0
