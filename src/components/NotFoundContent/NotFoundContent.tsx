// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { JSX, MouseEvent } from 'react'
import { BsArrowLeft } from 'react-icons/bs'
import sw360logo from '@/assets/images/sw360-logo.svg'
import { shouldUseHistoryBack } from './notFound.utils'

interface NotFoundContentProps {
    title?: string
    description?: string
    goBackLabel?: string
    returnHomeLabel?: string
}

function NotFoundContent({
    title = '404 - Page Not Found',
    description = 'The page you are looking for does not exist or has been moved.',
    goBackLabel = 'Go Back',
    returnHomeLabel = 'Return Home',
}: NotFoundContentProps): JSX.Element {
    const router = useRouter()

    const handleGoBack = (event: MouseEvent<HTMLAnchorElement>) => {
        if (
            typeof window !== 'undefined' &&
            shouldUseHistoryBack(event, window.history.length, document.referrer, window.location.origin)
        ) {
            event.preventDefault()
            router.back()
        }
    }

    return (
        <main className='d-flex flex-grow-1 align-items-center justify-content-center w-100'>
            <div className='text-center p-4 col col-md-6'>
                <Image
                    src={sw360logo}
                    height={80}
                    width={247}
                    alt='SW360 Logo'
                    className='my-4'
                />
                <h1 className='mb-0 fw-bold'>{title}</h1>
                <p className='lead my-3'>{description}</p>
                <div className='d-flex justify-content-center flex-wrap gap-3'>
                    <Link
                        href='/'
                        prefetch={false}
                        onClick={handleGoBack}
                        className='btn btn-primary px-4 py-2 d-inline-flex align-items-center gap-2'
                    >
                        <BsArrowLeft size={20} />
                        {goBackLabel}
                    </Link>
                    <Link
                        href='/'
                        className='btn btn-secondary px-4 py-2'
                    >
                        {returnHomeLabel}
                    </Link>
                </div>
            </div>
        </main>
    )
}

export default NotFoundContent
