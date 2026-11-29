declare module "aerova:assets" {
  const assets: Readonly<
    Record<string, readonly [mimeType: string, gzip: string]>
  >;
  export default assets;
}

declare module "aerova:headers" {
  const headers: Readonly<Record<string, string>>;
  export default headers;
}
