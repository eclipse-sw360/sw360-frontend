// Copyright (C) SW360 Frontend Authors (see <https://github.com/eclipse-sw360/sw360-frontend/blob/main/NOTICE>)

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import Link from 'next/link'
import type { ReactNode } from 'react'
import { getSafeExternalUrl } from '@/utils/externalUrl.utils'

interface SafeExternalLinkProps {
    href: string | null | undefined
    allowMailto?: boolean
    className?: string
    target?: string
    rel?: string
    children?: ReactNode
}

/**
 * Renders a clickable Next.js Link only when `href` uses an allowed external
 * scheme (`http:`, `https:`, or `mailto:` if enabled). Unsafe or malformed values
 * render as plain text instead of an executable `href`.
 */
const SafeExternalLink = ({
    href,
    allowMailto = false,
    className,
    target,
    rel,
    children,
}: SafeExternalLinkProps): ReactNode => {
    const safeHref = getSafeExternalUrl(href, {
        allowMailto,
    })
    const label = children ?? href

    if (!safeHref) {
        return <span>{label}</span>
    }

    const effectiveRel = target === '_blank' ? (rel ?? 'noopener noreferrer') : rel

    return (
        <Link
            className={className}
            href={safeHref}
            target={target}
            rel={effectiveRel}
        >
            {label}
        </Link>
    )
}

export default SafeExternalLink
