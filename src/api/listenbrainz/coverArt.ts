// Cover Art Archive URLs for collages and list rows.
// ListenBrainz's own /1/art endpoints return SVG, which NitroUI's Image can't decode at
// runtime, so collages are laid out natively from these JPEG thumbnails instead.

export type CoverArtSize = 250 | 500 | 1200

interface HasCoverArt {
  caa_id?: number
  caa_release_mbid?: string
}

/** Returns a thumbnail URL, or `undefined` when ListenBrainz has no cover for the item. */
export function coverArtUrl(item: HasCoverArt, size: CoverArtSize = 250): string | undefined {
  if (item.caa_id === undefined || item.caa_release_mbid === undefined) return undefined
  return `https://coverartarchive.org/release/${item.caa_release_mbid}/${item.caa_id}-${size}.jpg`
}
