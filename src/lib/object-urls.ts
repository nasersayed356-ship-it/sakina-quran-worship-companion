export function revokeTrackedObjectUrls(
  urls: Set<string>,
  revoke: (url: string) => void = (url) => URL.revokeObjectURL(url),
): void {
  for (const url of urls) revoke(url);
  urls.clear();
}
