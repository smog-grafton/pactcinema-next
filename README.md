# PactCinema site

To put it on a server, follow INSTALL.md in the backend project, `pactcinema-back`. It covers both.

The public site and the publisher studio, in Next.js and TypeScript. It started from the Streamit Next.js template. Films, rights, payments and accounts live in the Laravel project `pactcinema-back`.

## Start it on your machine

You need Node 20 or newer and the backend running.

```sh
npm install
cp .env.example .env.local    # PACT_PROXY_KEY must match the backend's .env
npm run dev                   # http://localhost:3000
```

The backend's README lists the demo accounts. Set `ALLOW_COUNTRY_SWITCH=true` to get a country picker in the footer and see what people elsewhere see.

| Command | What it does |
| --- | --- |
| `npm run dev` | Work on it |
| `npm run typecheck` | Check the types |
| `npm run lint` | Check the code style |
| `npm run build`, then `npm start` | Build it and run it as in production |
| `npm run share` | Copy the player and the uploader to the admin in `pactcinema-back` |

## Where things are

| Folder in `src/app` | What is in it |
| --- | --- |
| `(frontend-pages)` | Public pages with the header and footer |
| `(blank-pages)` | Watching, signing in, resetting a password |
| `(studio-pages)/studio` | The studio for festivals and filmmakers |
| `api` | The only doors to the backend: sign-in, and a pass-through for everything else |
| `components` | Everything the pages are made of |
| `lib` | Reading from the backend, formats |
| `lib/player` | Our video player. It has no framework in it, so the admin uses the same file |
| `lib/upload.ts` | The uploader: parts, retries, pause, and going on after a lost connection |
| `assets/scss` | Styles, in the template's structure |

## How it talks to the backend

Browsers never call the backend. They call this site, which keeps the sign-in token in a cookie that scripts cannot read, and passes the request on.

- In a page on the server: `data<T>("films/…")` from `lib/api`.
- In the browser: `call("…")` from `lib/client`, or `useSend()` in a form.

Pages are never cached. What someone may watch depends on where they are, and a film that is withdrawn has to disappear at once.

The place where someone stopped a film is stored in their own browser and is not sent anywhere.

## Before it goes live

- `NEXT_PUBLIC_SITE_URL` is the real address, and `ALLOW_COUNTRY_SWITCH` is off.
- `COUNTRY_HEADER` names the header your CDN sets with the visitor's country, for example `cf-ipcountry`. Without it every visitor has the backend's default country, so films open in some countries only will not be offered correctly.
- `MEDIA_HOST` is the public address of the picture bucket, if you use one. Without it those pictures are shown at full size.
- `CLIENT_IP_HEADER` names the header with the visitor's address. Limits on repeated sign-in attempts depend on it.
- Visitors must not be able to reach this server around the CDN, or they could set those headers themselves.
