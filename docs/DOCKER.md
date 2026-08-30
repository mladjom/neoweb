# Docker Basics — Command Reference

Notes from learning Docker on neo1, building toward the neoweb project.

## Setup

```bash
docker --version
docker compose version
docker run hello-world          # test that the engine works end to end
```

If you get "permission denied" on the docker socket, your user isn't in the
`docker` group yet, or the current shell hasn't picked up the change:

```bash
sudo usermod -aG docker $USER
newgrp docker                   # or just open a new terminal/SSH session
groups                          # confirm "docker" is listed
```

## Images vs containers

- **Image** = a built, immutable template (like a compiled `.hex` file).
- **Container** = a running instance of an image (like that `.hex` flashed
  and running on a chip). One image can spawn many independent containers.

```bash
docker images                   # list images stored locally
docker rmi <image>               # delete an image
```

## Running and stopping containers

```bash
docker run -p 3000:3000 neoweb:dev
# -p host:container   maps a host port to a port inside the container

docker run -d -p 3000:3000 --name neoweb-dev neoweb:dev
# -d      run detached (background)
# --name  give it a name instead of a random one

docker ps                        # running containers
docker ps -a                     # all containers, including stopped ones
docker logs neoweb-dev           # see a detached container's console output
docker logs -f neoweb-dev        # follow/stream logs live

docker stop neoweb-dev           # graceful shutdown (SIGTERM, waits, then kills)
docker kill neoweb-dev           # immediate, no grace period

docker rm neoweb-dev             # delete a stopped container
```

Ctrl+C stops a container only if you're in the same terminal where
`docker run` is attached (foreground mode).

## Dockerfile (neoweb example)

```dockerfile
FROM node:22-alpine        # base image

WORKDIR /app                # working directory inside the container

COPY package*.json ./       # copy dependency manifests first (layer caching)
RUN npm install              # install deps at BUILD time

COPY . .                     # copy the rest of the source

EXPOSE 3000                  # documents the port the app listens on

CMD ["node", "index.js"]     # what runs at CONTAINER START (runtime)
```

Build order matters: copying `package*.json` and running `npm install`
*before* copying the rest of the source means Docker can reuse the cached
`npm install` layer on rebuilds, as long as dependencies haven't changed.

```bash
docker build -t neoweb:dev .
# -t name:tag   tags the image so you can reference it by name
# .             build context = current directory
```

## Docker Compose

Compose describes one or more `docker run` setups declaratively in a file,
instead of typing flags every time.

`compose.yaml`:

```yaml
services:
  web:
    build: .
    ports:
      - "3000:3000"
    container_name: neoweb-dev
```

```bash
docker compose up                # build (if needed) + run, foreground
docker compose up -d             # detached
docker compose ps                # status, scoped to this project
docker compose logs -f           # follow logs
docker compose down              # stop AND remove the container(s)
```

## Next up

- Bind mount + file watcher for live-reload during development
  (avoid rebuilding the image on every code change)
- Add a Postgres service to `compose.yaml`
- Add Nginx as a reverse proxy in front of the app


## PostreSQL console

docker compose exec postgres psql -U neoweb -d neoweb