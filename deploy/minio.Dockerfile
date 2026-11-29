# Image resmi minio/minio sudah dihapus dari Docker Hub dan Quay, jadi MinIO dibangun dari source resmi.
# RELEASE.2025-10-15T17-29-55Z adalah rilis terakhir (memuat perbaikan CVE-2025-62506).
# Upstream sudah diarsipkan: tidak ada pembaruan keamanan, jadi jangan buka port MinIO ke jaringan.
FROM golang:1.24-alpine AS build
ARG MINIO_TAG=RELEASE.2025-10-15T17-29-55Z
ARG MINIO_TIME=2025-10-15T17:29:55Z
ENV CGO_ENABLED=0 MINIO_RELEASE=RELEASE
RUN apk add --no-cache git
RUN git clone -q --depth 1 -b "$MINIO_TAG" https://github.com/minio/minio /minio
WORKDIR /minio
RUN go build -trimpath -tags kqueue -o /out/minio \
      -ldflags "$(go run buildscripts/gen-ldflags.go "$MINIO_TIME")"

FROM alpine:3.22
RUN apk add --no-cache ca-certificates \
 && adduser -D -u 10001 minio \
 && mkdir /data && chown minio /data
COPY --from=build /out/minio /usr/bin/minio
USER minio
EXPOSE 9000 9001
ENTRYPOINT ["minio"]
CMD ["server", "/data", "--console-address", ":9001"]
