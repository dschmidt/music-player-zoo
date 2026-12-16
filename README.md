# Music player zoo

Self-hosted music servers and (Open)Subsonic web frontends side by side, for comparison. Every login is `admin` / `admin`.

## Usage

```sh
./zoo up                       # start, install apps, scan
./zoo music ~/Music            # use ~/Music (read-only) as the collection and rescan
./zoo scan                     # rescan
./zoo screenshots              # capture every UI into screenshots/ and GALLERY.md
./zoo gallery                  # rebuild GALLERY.md from the existing screenshots
./zoo down                     # stop, keep data
./zoo reset                    # stop and delete all volumes
```

Overview page: http://localhost:8380/

The port and the music directory live in `.env` (created from `.env.example`). The collection is bind-mounted read-only into every server at `/music`. The containers read it as `www-data` (Nextcloud, ownCloud), so files must be world-readable.

## What's in it

All screenshots, per app and view: [GALLERY.md](GALLERY.md).

| URL | What | Backend | Screenshot |
| --- | --- | --- | --- |
| <http://navidrome.localhost:8380/> | Navidrome 0.65.0 | itself | [<img src="screenshots/navidrome/home.png" width="240">](GALLERY.md#navidrome) |
| <http://nextcloud.localhost:8380/index.php/apps/music/> | Nextcloud 35 with Music (nc-music) | itself, music mounted as local external storage `/Music` | [<img src="screenshots/nextcloud-music/home.png" width="240">](GALLERY.md#nextcloud-music) |
| <http://nextcloud.localhost:8380/index.php/apps/audioplayer/> | Audio Player on the same Nextcloud | itself, same mount | [<img src="screenshots/nextcloud-audioplayer/home.png" width="240">](GALLERY.md#nextcloud-audioplayer) |
| <http://owncloud.localhost:8380/index.php/apps/music/> | ownCloud 10.16 with Music (oc-music), MariaDB | itself, same mount | [<img src="screenshots/owncloud-music/home.png" width="240">](GALLERY.md#owncloud-music) |
| <http://aonsoku.localhost:8380/> | Aonsoku, auto-login | Navidrome | [<img src="screenshots/aonsoku/home.png" width="240">](GALLERY.md#aonsoku) |
| <http://feishin.localhost:8380/> | Feishin, server preset | Navidrome | [<img src="screenshots/feishin/home.png" width="240">](GALLERY.md#feishin) |
| <http://refix.localhost:8380/> | airsonic-refix, server preset | Navidrome | [<img src="screenshots/airsonic-refix/home.png" width="240">](GALLERY.md#airsonic-refix) |
| <http://airdrome.localhost:8380/> | Airdrome, server preset (env.js injected, upstream never loads it) | Navidrome | [<img src="screenshots/airdrome/home.png" width="240">](GALLERY.md#airdrome) |
| <http://ampcast.localhost:8380/> | ampcast, server-side login | Navidrome | [<img src="screenshots/ampcast/home.png" width="240">](GALLERY.md#ampcast) |
| <http://mist.localhost:8380/> | Mist, server field prefilled by an injected script | Navidrome | [<img src="screenshots/mist/home.png" width="240">](GALLERY.md#mist) |
| <http://tinysub.localhost:8380/> | tinysub, built from source with server and login as build args | Navidrome | [<img src="screenshots/tinysub/home.png" width="240">](GALLERY.md#tinysub) |

The port is `HTTP_PORT` from `.env` (default 8380). Browsers resolve `*.localhost` to loopback. Caddy routes them and carries the server hostnames as network aliases, so containers (ampcast's login proxy) reach the same URLs the browser uses.

Subsonic endpoints:

- Navidrome: `http://navidrome.localhost:8380`
- Nextcloud Music: `http://nextcloud.localhost:8380/index.php/apps/music/subsonic`
- ownCloud Music: `http://owncloud.localhost:8380/index.php/apps/music/subsonic`

The nc-music and oc-music Subsonic password `admin` is an app-specific key that `./zoo up` inserts directly into the database.
