# Windows installer

Run `npm run installer:prepare` from the website directory to copy `../dist/SoundiSetup-7.0.exe` here. You can also pass a file with `npm run installer:prepare -- <path>`.

The 114.3 MiB installer is ignored by Git. Attach it to the public `v7.0` GitHub release in `x07b/Soundi` under the exact name `SoundiSetup-7.0.exe`. Vercel's `/download` route redirects to that release asset. Set `SOUNDI_DOWNLOAD_URL` to use a different HTTPS download URL. [GitHub Releases](https://github.com/x07b/Soundi/releases)
