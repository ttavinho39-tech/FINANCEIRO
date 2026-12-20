FROM golang:1.24-alpine AS build
WORKDIR /src

# Resolve and verify the complete module graph inside the image build.
COPY go.mod ./
RUN go mod download
COPY . ./
RUN go mod tidy && CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/guri-parser .

FROM gcr.io/distroless/static-debian12:nonroot
WORKDIR /
COPY --from=build /out/guri-parser /guri-parser
ENV PORT=8000
EXPOSE 8000
ENTRYPOINT ["/guri-parser"]
