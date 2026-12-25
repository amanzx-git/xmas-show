# CognoSpace Christmas Show

![Finished ESP32 build showing Christmas lettering on the left OLED and a tree with presents on the right](docs/final-result.png)

Press **Play** and a sleigh travels across two tiny OLED screens. The six-second opening leads into portraits, team greetings and timed lyrics. An ESP32 draws the frames while your browser plays the music through its speakers.

![Desktop controller with falling snow, two trees and a sound delay slider](docs/desktop.png)

## Build the display

Use a dual-core ESP32 Dev Module with Bluetooth LE and GPIO 16/17 available, two 0.96-inch **SSD1306 128×64 I²C** displays, jumper wires and a USB data cable. Place the displays side by side. Disconnect power before wiring and follow the labels on each module.

![Each OLED uses a separate ESP32 I2C bus. Pin assignments are listed below.](docs/wiring.svg)

| OLED pin | Left display | Right display |
| --- | --- | --- |
| SDA | GPIO 21 | GPIO 17 |
| SCL | GPIO 22 | GPIO 16 |
| VCC | 3V3 | 3V3 |
| GND | GND | GND |

Both displays use address `0x3C`. They can share that address because the sketch uses separate buses, `Wire` and `Wire1`.

## Upload the firmware

1. In Arduino IDE, install **esp32 by Espressif Systems** in Boards Manager. Install **Adafruit SSD1306** and **Adafruit GFX Library** with their dependencies in Library Manager.
2. Open [christmas_show.ino](esp32/christmas_show/christmas_show.ino). Select **ESP32 Dev Module** and your USB port.
3. Under **Tools → Partition Scheme**, choose **Huge APP (3MB No OTA)**. Upload the sketch.
4. Look for **Ready** on the left and **Press PLAY** on the right. Tap **BOOT** after startup to preview the visuals without sound. The show returns to the waiting screens when it finishes. **EN** resets the board.

## Run the controller

<img align="right" src="docs/mobile.png" width="210" alt="Portrait view of the browser controls before connecting">

Use Node.js 22 LTS and npm. From a terminal, run

```sh
git clone https://github.com/amanzx-git/xmas-show.git
cd xmas-show
npm ci
npm run dev
```

Open the local URL Vite prints, usually [localhost:5173](http://localhost:5173), in Chrome or Edge on a computer with Bluetooth enabled. You can preview the snowy interface without hardware.

1. Click **CONNECT** and select **XMAS-SHOW** in the Bluetooth picker.
2. When the status reads **CONNECTED**, click **PLAY**. Sound comes from the browser device.
3. Press **STOP** to end both parts. Press **PLAY** again to restart from the beginning.

For an Android phone, run `npm run build` and serve the contents of `dist/` at the root of an HTTPS site. Open it in Chrome. A plain HTTP LAN address won't provide the secure context Web Bluetooth needs.

<br clear="all">

## How playback stays in sync

[The controller](src/main.js) decodes [show.mp3](public/show.mp3) locally. It writes a single ASCII `1` to the ESP32 over Bluetooth LE, then schedules the sound with Web Audio, skipping the three-second count-in. The ESP32 uses a shared start time for both displays and aims for one frame every 33 ms. A `0` stops the animation.

If you **hear the music first**, try **+100 ms** to delay the sound. If you **see the action first**, try **−100 ms** to advance the audio. Press Play again after each adjustment. The slider moves in 25 ms steps and remembers the setting in this browser.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| One screen stays blank | Open Serial Monitor at 115200 baud and reset. Check the affected bus, SDA/SCL order and address against the sketch. |
| CONNECT fails | Use localhost or HTTPS, allow Bluetooth, close other connections to the board and check that `/show.mp3` loads. The browser decodes it before opening the picker. |
| Audio stops after disconnecting | Reconnect and press Play to restart both timelines. The ESP32 can keep drawing while disconnected. |
| Sync drifts as the song plays | Check the recording and cue timings. The delay slider corrects a fixed offset only. |

## Make your own show

Edit `WORD_1`, `WORD_2`, `COMPANY`, `BOSSES` and `TEAM` in the sketch and upload it again. Replace [the logo](public/logo.jpg) to change the controller branding. For a different song, adjust `SKIP` in JavaScript, the timed cues and `SONG_MS` in the sketch. The included timeline runs for 155.35 seconds.

## License

The source code is available under the [MIT License](LICENSE). The recording, CognoSpace branding and portrait artwork are excluded from that license. Use your own media or obtain permission before redistributing those assets.
