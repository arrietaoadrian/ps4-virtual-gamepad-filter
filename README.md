# PS4 Virtual Gamepad Filter (DS4Windows)

An Edge extension that hides the physical DualShock 4 from the browser Gamepad API while DS4Windows is exposing a virtual DualShock 4, so browser apps see **one** PS4 controller instead of two.

Built for browser-based GeForce NOW and controller testers such as [hardwaretester.com/gamepad](https://hardwaretester.com/gamepad).

## The problem

On Windows, a common setup for a DualShock 4 (including many clones reporting `054c:09cc`) is:

1. Windows' native Bluetooth HID driver exposes the physical controller.
2. DS4Windows reads it and creates a virtual DualShock 4 (`054c:05c4`) through ViGEmBus.

That works in many games, but **Chromium-based browsers (Edge/Chrome) enumerate gamepads through Windows Raw Input**. Raw Input still sees the physical controller, so `navigator.getGamepads()` returns both:

- physical `Wireless Controller ... Product: 09cc`
- virtual `Wireless Controller ... Product: 05c4`

Tools that can hide HID devices from normal apps, such as HidHide, **cannot hide devices from Raw Input**. The result is duplicate controllers and duplicate button presses in browser apps like GeForce NOW web.

At the same time, with this particular Bluetooth DS4/clone path, Chromium's output report does not make the physical controller rumble, while the DS4Windows virtual DualShock 4 does.

## What this extension does

At `document_start` in every frame, it wraps the page's Gamepad API:

- `navigator.getGamepads()`
- `gamepadconnected` / `gamepaddisconnected` listener registration

When a virtual DualShock 4 (`Product: 05c4`) is present, entries for the physical controller (`Product: 09cc`) are replaced with `null` before the page can see them.

If no virtual controller is present, the original list is returned unchanged, so the physical controller still works normally when DS4Windows is not running.

## Requirements

- Windows 10 or 11
- Microsoft Edge (Manifest V3 `world: "MAIN"` content scripts; Edge/Chromium 111+)
- DS4Windows 3.5 and ViGEmBus
- DS4Windows output slot configured as **DualShock 4** (not Xbox 360)
- A physical DualShock 4 visible as `054c:09cc` (Bluetooth clone tested)

## Install

1. Download or clone this repository.
2. In Edge, open `edge://extensions`.
3. Enable **Developer mode**.
4. Click **Load unpacked** and select this folder.
5. Start DS4Windows and make sure its output slot is set to **DualShock 4**.
6. Connect the physical controller and press a button.
7. Refresh GeForce NOW web / hardwaretester.

If the page was already open, close all Edge windows and reopen Edge so the browser re-enumerates controllers.

## Verify

Open <https://hardwaretester.com/gamepad>, press a button on the controller, and confirm:

- only one controller is shown;
- its ID contains `Product: 05c4`;
- the vibration button works.

## Limitations

- Only affects pages running in Edge. Native games and other applications still see both devices unless separately hidden.
- The physical controller is hidden only while a virtual `05c4` DualShock 4 exists.
- Not a driver replacement and does not fix Chromium's native Bluetooth vibration behavior.
- Managed/work Edge profiles may block Developer mode or unpacked extensions.
- Tested with: Windows 11 Pro (build 26300), Edge 159, DS4Windows 3.5, ViGEmBus 1.22, DualShock 4 clone (`054c:09cc` Bluetooth).

## How it works

`filter.js` runs in the page's main world before page scripts:

- wraps `Navigator.prototype.getGamepads` and filters out physical `09cc` entries when a virtual `05c4` is present;
- wraps `EventTarget.prototype.addEventListener` / `removeEventListener` to suppress `gamepadconnected` for the hidden physical controller.

No network access, no permissions, no data collection.

## Disclaimer

Not affiliated with Sony, Supergiant Games, NVIDIA, Microsoft, or the DS4Windows/ViGEmBus projects. Use at your own risk; this is a browser-side workaround for a specific Windows/Chromium/DS4Windows interaction.

## License

MIT
