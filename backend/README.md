# Backend setup

This guide runs the API on your machine. Run every `pnpm` command from the repository root. pnpm runs the script inside `backend/`, and the server reads `backend/.env`.

## Install

You need:

- Node.js 20.12 or newer. The server reads `.env` with `process.loadEnvFile`, which exists from Node.js 20.12.
- pnpm 12. This repo pins `pnpm@12.23.0`.
- A Docker container for MongoDB, if you do not use MongoDB Atlas. The command that starts it is in the MongoDB section below.

From the repository root:

```bash
pnpm install
```

## Create the env file

Copy the example file:

```powershell
Copy-Item backend\.env.example backend\.env
```

On macOS or Linux:

```bash
cp backend/.env.example backend/.env
```

Keep real values in `backend/.env` only. That file stays out of git. `backend/.env.example` is the committed sample.

The server exits on startup if any value below is missing or blank.

| Variable         | Example                                                                      | What to put                                                                                                  |
| ---------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `PORT`           | `4000`                                                                       | Port the API listens on. Use a whole number from 1 to 65535. `4000` is the local default.                    |
| `MONGODB_URI`    | `mongodb://admin:password123@localhost:27017/event-tickets?authSource=admin` | Database address. Use the Docker URI below, or your Atlas URL. The name in this file is `MONGODB_URI`.       |
| `JWT_SECRET`     | a long random string                                                         | Secret that signs login tokens. Replace the sample `replace-me`. Example: `k7Qm2pL9xR4vN8sT1wY6cH3dF0aB5eU`. |
| `JWT_EXPIRES_IN` | `1d`                                                                         | How long a token stays valid. `1d` is one day. `12h` and `7d` also work.                                     |
| `CLIENT_ORIGIN`  | `http://localhost:5173`                                                      | Exact frontend origin for CORS. No slash at the end. This is the Vite default.                               |
| `ADMIN_EMAIL`    | `admin@example.com`                                                          | Email of the admin created by seed. Log in with this email.                                                  |
| `ADMIN_PASSWORD` | `change-me-now`                                                              | Password for that admin. Use at least 8 characters. Seed stores a bcrypt hash, not the plain password.       |

A local Docker setup looks like this:

```env
PORT=4000
MONGODB_URI=mongodb://admin:password123@localhost:27017/event-tickets?authSource=admin
JWT_SECRET=k7Qm2pL9xR4vN8sT1wY6cH3dF0aB5eU
JWT_EXPIRES_IN=1d
CLIENT_ORIGIN=http://localhost:5173
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change-me-now
```

Change `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` before you share the machine or deploy.

## MongoDB in Docker

Use this when `MONGODB_URI` should not be an Atlas URL. The first run downloads the image.

```bash
docker run -d --name mongo -p 27017:27017 -e MONGO_INITDB_ROOT_USERNAME=admin -e MONGO_INITDB_ROOT_PASSWORD=password123 -v mongo_data:/data/db mongo:7.0
```

- `-d` runs the container in the background.
- `--name mongo` is the name used by later start and stop commands.
- `-p 27017:27017` publishes MongoDB on port 27017 of your machine.
- `-e MONGO_INITDB_ROOT_USERNAME=admin` and `-e MONGO_INITDB_ROOT_PASSWORD=password123` create the user in the URI.
- `-v mongo_data:/data/db` keeps the data when the container stops.
- `mongo:7.0` is the MongoDB 7 image.

Then set:

```env
MONGODB_URI=mongodb://admin:password123@localhost:27017/event-tickets?authSource=admin
```

`admin` and `password123` match the container user. `event-tickets` is the database name. `authSource=admin` tells MongoDB to check that user in the `admin` database. MongoDB creates `event-tickets` on the first write.

```bash
docker ps
docker logs mongo
docker stop mongo
docker start mongo
```

After a restart, run `docker start mongo`. Run `docker run` only the first time. A second `docker run` with the same name fails because the container already exists.

If port 27017 is already in use, publish another host port, for example `-p 27018:27017`, and use that port in the URI: `mongodb://admin:password123@localhost:27018/event-tickets?authSource=admin`.

## MongoDB Atlas

Put the cluster connection string in `MONGODB_URI`. Keep the database name at the end of the path:

```env
MONGODB_URI=mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/event-tickets
```

Replace `USER`, `PASSWORD`, and `CLUSTER` with the Atlas values. URL-encode `@`, `:`, and `/` in the password. Allow your IP in Atlas Network Access.

## Seed the admin

Start MongoDB first, save `backend/.env`, then:

```bash
pnpm --filter backend seed
```

Seed reads `ADMIN_EMAIL` and `ADMIN_PASSWORD` and creates one user with role `admin` and name `Admin`. Running it again does not create a second admin, because the email is unique.

## Run the server

Development, with restart on save:

```bash
pnpm --filter backend dev
```

With `PORT=4000`, the API listens at `http://localhost:4000`. Opening `GET /api/events` in a browser returns `401`, because that route needs a login token. That response means the server is up.

Compiled run:

```bash
pnpm --filter backend build
pnpm --filter backend start
```

`build` writes JavaScript to `backend/dist/`. `start` runs that build. `dist/` is not committed.

## Tests

Tests do not read `.env` and do not use the Docker database. They start their own MongoDB with `mongodb-memory-server`.

```bash
pnpm --filter backend test
```

## If startup fails

- `MONGODB_URI is required` or `JWT_SECRET is required`: `backend/.env` is missing, a value is blank, or the command was not run from the repository root. The file name is `.env`, inside `backend/`.
- `ECONNREFUSED` on port 27017: the container is stopped, or the URI port is wrong. `docker ps` should list `mongo`.
- `PORT` error: use a whole number such as `4000`.
- Admin login fails: seed used the `ADMIN_EMAIL` and `ADMIN_PASSWORD` that are in `.env` now. Changing the password and running seed again does not update the old admin. Use a new email, or delete the old admin, then run seed again.
