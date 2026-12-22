# Changelog

## 1.0.0 (2026-12-22)

- Initial public release.
- Hides the physical DualShock 4 (`054c:09cc`) from the browser Gamepad API when DS4Windows exposes a virtual DualShock 4 (`054c:05c4`).
- Suppresses `gamepadconnected` events for the hidden physical controller.
- Falls back to the original Gamepad API list when no virtual controller is present.
