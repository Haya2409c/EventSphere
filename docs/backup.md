# Database backup and restore

EventSphere uses MongoDB Atlas. The backup is made with `mongodump` and restored with `mongorestore`.
Both come in the free **MongoDB Database Tools**.

## 1. Install MongoDB Database Tools (once)

**Ubuntu / WSL** (the Ubuntu 24.04 build also works on newer Ubuntu)
```bash
cd ~
curl -LO https://fastdl.mongodb.org/tools/db/mongodb-database-tools-ubuntu2404-x86_64-100.20.1.deb
sudo apt install ./mongodb-database-tools-ubuntu2404-x86_64-100.20.1.deb
```
Newer versions are on https://www.mongodb.com/try/download/database-tools.

No sudo? Unpack the same file into your home folder instead:
```bash
mkdir -p ~/.local/mongotools ~/.local/bin
dpkg-deb -x mongodb-database-tools-ubuntu2404-x86_64-100.20.1.deb ~/.local/mongotools
ln -sf ~/.local/mongotools/usr/bin/mongo{dump,restore} ~/.local/bin/
```

**Windows** — download the `.msi` from the same page and install it.

Check it works:
```bash
mongodump --version
```

## 2. Make a backup

Run this from the `backend/` folder. It reads the connection string from `.env`, so the password is never typed on screen or saved in your shell history.

```bash
cd backend
export $(grep '^MONGO_URI=' .env | xargs)
mongodump --uri="$MONGO_URI" --gzip --archive=../eventsphere-backup.gz
```

You get one file, `eventsphere-backup.gz`, with every collection (users, expos, booths, sessions, feedback, messages).

⚠️ The backup contains user emails and password hashes. Don't commit it to GitHub. Put it only in the submission ZIP.

## 3. Restore a backup

Into an empty database (or a new Atlas cluster):

```bash
mongorestore --uri="<new MONGO_URI>" --gzip --archive=eventsphere-backup.gz
```

Add `--drop` to replace collections that already exist.

## No Database Tools? Use the seed instead

`npm run seed` (in `backend/`) rebuilds the demo data (12 users, 3 expos, 15 booths, 9 sessions, 6 feedback, 8 messages) in any empty database. See the root `README.md`.
