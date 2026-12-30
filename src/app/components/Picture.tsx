import Image, { type ImageProps } from "next/image";

const KNOWN = (process.env.PICTURE_HOSTS ?? "").split(" ");

/**
 * Next only resizes pictures from the hosts in next.config.mjs. When staff move the pictures to a new
 * bucket, those are shown as they are until MEDIA_HOST names it, instead of not at all.
 */
export default function Picture(props: ImageProps) {
  const far = typeof props.src === "string" && /^https?:\/\//.test(props.src) && !KNOWN.includes(new URL(props.src).host);

  return <Image {...props} unoptimized={props.unoptimized || far} />;
}
