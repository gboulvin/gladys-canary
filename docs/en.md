# Canary

Canary cameras: motion, monitoring modes, air and temperature sensors. The integration talks to the Canary cloud (no local access): it needs an internet connection and your Canary account.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Canary** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in the email and password of your Canary account (they are only sent to Canary). The **Test the Canary account** button checks them. The refresh interval (60 s by default, 30 s minimum) is how often Canary is read, and the pace at which motion is detected.

## Usage

Open the **Discovery** tab: each Canary location shows up as a device holding its **monitoring mode** (text), and each Canary device (View, Flex, All-in-One) as a camera holding its **image** (the latest motion thumbnail), a **motion** sensor and, depending on the model, **temperature**, **humidity**, **air quality** and **battery** sensors. No live video stream: Gladys receives snapshots.

## Scenes and dashboards

- Triggers: **Motion detected** (filter by camera), **Monitoring mode changed** (filter by location and mode), **Device offline**.
- Actions: **Set the monitoring mode** (Home, Away or Night, on a location device) and **Refresh Canary**.
- Widget **Canary**: mode and connection of each location, a live temperature tile, and Home / Away / Night buttons.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-canary/issues).
