# scanloyal_customer

HeyLane customer application backed by the local NestJS API.

## Run against the local backend

From the repository root (`E:\HeyLane_System`), start the backend:

```powershell
npm run dev
```

Connect and authorize the Android phone for USB debugging, then run in another terminal:

```powershell
npm run dev:mobile
```

The mobile launcher checks API/database readiness and keeps USB port 4000 forwarded
while Flutter runs, including after the phone reconnects. The main development
launcher also maintains forwarding for devices connected after it starts.
Flutter options can be passed with `npm run dev:mobile -- -d <device-id>`.

For a direct `flutter run`, first run `adb reverse tcp:4000 tcp:4000` after each USB
reconnection. The default development URL is `http://127.0.0.1:4000/api/v1`;
on the phone this reaches the computer only when USB forwarding is active.
For Wi-Fi development, use
`flutter run --dart-define=API_BASE_URL=http://<computer-lan-ip>:4000/api/v1`
with both devices on the same network and the firewall allowing port 4000.

If the app was already showing cached data, tap **Retry** on the offline banner
after restoring the connection.
