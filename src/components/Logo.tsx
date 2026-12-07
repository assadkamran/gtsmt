import Link from 'next/link'
import Image from 'next/image'

export type LogoAsset = { url?: string | null; alt?: string | null; width?: number | null; height?: number | null }

export function Logo({ light = false, className = '', logo, logoLight }: {
  light?: boolean
  className?: string
  logo?: LogoAsset | null
  logoLight?: LogoAsset | null
}) {
  const asset = light ? logoLight : logo

  return (
    <Link href="/" aria-label="GTSMT home" className={`inline-flex items-center gap-2.5 ${className}`}>
      {asset?.url ? (
        <Image
          src={asset.url}
          alt={asset.alt || 'GTSMT'}
          width={asset.width || 240}
          height={asset.height || 64}
          unoptimized
          className="h-10 w-auto max-w-[11rem] object-contain object-left"
        />
      ) : (
        <span aria-hidden className="relative block h-10 w-44 shrink-0 overflow-hidden">
          <Image
            src={light ? '/gtsmt-logo-white-source.png' : '/gtsmt-logo-source.png'}
            alt=""
            width={light ? 238 : 205}
            height={light ? 238 : 205}
            unoptimized
            style={{ position: 'absolute', maxWidth: 'none', left: light ? -31 : -14, top: light ? -102 : -88 }}
          />
        </span>
      )}
    </Link>
  )
}
