import Link from 'next/link'
import Image from 'next/image'

export type LogoAsset = { url?: string | null; alt?: string | null; filename?: string | null; width?: number | null; height?: number | null }

export function Logo({ light = false, className = '', logo, logoLight }: {
  light?: boolean
  className?: string
  logo?: LogoAsset | null
  logoLight?: LogoAsset | null
}) {
  const asset = light ? logoLight : logo
  const sourceName = `${asset?.filename ?? ''} ${asset?.url ?? ''}`.toLowerCase()
  const squareWordmark = Boolean(asset?.width && asset.height && asset.width === asset.height && /gtsmt(?:-white)?\.png/.test(sourceName))

  return (
    <Link href="/" aria-label="GTSMT home" className={`inline-flex items-center gap-2.5 ${className}`}>
      {asset?.url ? (
        squareWordmark ? (
          <span aria-hidden className="relative block h-10 w-44 shrink-0 overflow-hidden">
            <Image
              src="/gtsmt-logo-white-source.png"
              alt=""
              width={238}
              height={238}
              unoptimized
              style={{ position: 'absolute', maxWidth: 'none', left: -31, top: -102, filter: light ? undefined : 'brightness(0) saturate(100%)' }}
            />
          </span>
        ) : (
          <Image
            src={asset.url}
            alt={asset.alt || 'GTSMT'}
            width={asset.width || 240}
            height={asset.height || 64}
            unoptimized
            className="h-10 w-auto max-w-[11rem] object-contain object-left"
          />
        )
      ) : (
        <span aria-hidden className="relative block h-10 w-44 shrink-0 overflow-hidden">
          <Image
            src="/gtsmt-logo-white-source.png"
            alt=""
            width={238}
            height={238}
            unoptimized
            style={{ position: 'absolute', maxWidth: 'none', left: -31, top: -102, filter: light ? undefined : 'brightness(0) saturate(100%)' }}
          />
        </span>
      )}
    </Link>
  )
}
