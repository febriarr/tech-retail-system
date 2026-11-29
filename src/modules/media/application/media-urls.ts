/** Port: path objek di database -> URL publik. Satu-satunya tempat domain CDN dikenal. */
export abstract class MediaUrls {
    abstract url(key: string): string;
}
