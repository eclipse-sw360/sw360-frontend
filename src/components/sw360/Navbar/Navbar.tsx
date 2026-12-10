// Copyright (C) Siemens AG, 2023. Part of the SW360 Frontend Project.
// Copyright (c) Helio Chissini de Castro, 2023. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import Link from 'next/link'
import { useParams, useRouter, useSelectedLayoutSegment } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { LocaleSwitcher, Logo, ProfileDropdown } from 'next-sw360'
import { type FormEvent, type JSX, useState } from 'react'
import { Navbar as BSNavbar, Container, Form, Nav, NavDropdown } from 'react-bootstrap'
import {
    navigationCustomizationId,
    UiCustomizationTarget,
    UiCustomizationToggle,
} from '@/components/sw360/UiCustomization/UiCustomization'
import { useConfigKeyValue, useUiCustomization } from '@/contexts'
import { ConfigKeys, NavList } from '@/object-types'

function Navbar(): JSX.Element {
    const router = useRouter()
    const param = useParams()
    const locale = (param.locale as string) || 'en'

    const { data: session, status } = useSession()
    const [show, setShow] = useState(false)
    const [globalSearchText, setGlobalSearchText] = useState('')
    const selectedLayoutSegment = useSelectedLayoutSegment()
    const pathname = selectedLayoutSegment !== null ? `/${selectedLayoutSegment}` : '/'
    const isPackageFeatureEnabled = useConfigKeyValue(ConfigKeys.IS_PACKAGE_PORTLET_ENABLED) === 'true'
    const { isHidden, isCustomizing } = useUiCustomization()

    let navlist = NavList()
    // Filter out Packages item if feature is disabled
    if (!isPackageFeatureEnabled) {
        navlist = navlist.filter((item) => item.id !== 'packages')
    }

    const getLocalizedPath = (path: string) => {
        if (path === '#' || path === '/') return path
        return `/${locale}${path}`
    }

    const handleGlobalSearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        const trimmedSearchText = globalSearchText.trim()

        if (trimmedSearchText === '') {
            router.push(`/${locale}/search`)
            return
        }

        const params = new URLSearchParams({
            searchText: trimmedSearchText,
        })
        router.push(`/${locale}/search?${params.toString()}`)
    }
    // NavItems receives an array of links with possible entries:
    // href: the link (mandatory)
    // name: the name of the link (mandatory)
    // id: the id of the link (mandatory)
    // visibility: the userGroup that is allowed to see the link (optional)
    // childs: an array of links that are shown as dropdown menu (optional)

    const NavItems = () => (
        <>
            {navlist.map((item) => {
                if ('visibility' in item) {
                    const userGroupData = session?.user.userGroup
                    if (
                        userGroupData === undefined ||
                        !Array.isArray(item.visibility) ||
                        !item.visibility.includes(userGroupData)
                    ) {
                        return
                    }
                }

                const localizedHref = getLocalizedPath(item.href)
                if ('childs' in item) {
                    return (
                        <UiCustomizationTarget
                            key={item.id}
                            id={navigationCustomizationId(item.id)}
                            defaultLabel={item.name}
                        >
                            {(label) => (
                                <NavDropdown
                                    title={label}
                                    id={item.id}
                                    show={show}
                                    onMouseEnter={() => setShow(true)}
                                    onMouseLeave={() => setShow(false)}
                                    className={`${pathname == item.href ? 'active' : ''}`}
                                    active={pathname == item.href}
                                    onClick={(e) => {
                                        // hack to route to /admin when clicked on dropdown title
                                        if ((e.target as HTMLElement).attributes[0].name === 'id') {
                                            e.preventDefault()
                                            router.push(localizedHref)
                                        }
                                    }}
                                >
                                    {item.childs?.map((child) => (
                                        <NavDropdown.Item
                                            href={getLocalizedPath(child.href)}
                                            key={child.id}
                                        >
                                            {child.name}
                                        </NavDropdown.Item>
                                    ))}
                                </NavDropdown>
                            )}
                        </UiCustomizationTarget>
                    )
                } else {
                    return (
                        <UiCustomizationTarget
                            key={item.id}
                            id={navigationCustomizationId(item.id)}
                            defaultLabel={item.name}
                        >
                            {(label) => (
                                <Nav.Link
                                    className={`${pathname == item.href ? 'active' : ''}`}
                                    href={localizedHref}
                                >
                                    {label}
                                </Nav.Link>
                            )}
                        </UiCustomizationTarget>
                    )
                }
            })}
        </>
    )

    return (
        <>
            <BSNavbar
                expand='lg'
                className='bg-body-tertiary'
            >
                <Container fluid>
                    <BSNavbar.Brand
                        as={Link}
                        href={status === 'authenticated' ? `/${locale ?? 'en'}/home` : `/${locale ?? 'en'}`}
                    >
                        <Logo
                            src={process.env.NEXT_PUBLIC_CUSTOM_LOGO ?? undefined}
                            alt='SW360 Logo'
                        />
                    </BSNavbar.Brand>
                    {pathname != '/' && <BSNavbar.Toggle aria-controls='navbarScroll' />}
                    <BSNavbar.Collapse id='navbarScroll'>
                        {pathname != '/' && (
                            <Nav
                                className='me-auto my-2 my-lg-0'
                                navbarScroll
                            >
                                <NavItems />
                            </Nav>
                        )}
                        {pathname != '/' && (
                            <Form
                                className='d-flex gap-3'
                                onSubmit={handleGlobalSearch}
                            >
                                {(!isHidden(navigationCustomizationId('search')) || isCustomizing) && (
                                    <Form.Control
                                        type='text'
                                        placeholder='Search'
                                        className='me-2'
                                        value={globalSearchText}
                                        onChange={(event) => setGlobalSearchText(event.target.value)}
                                    />
                                )}
                                <UiCustomizationToggle iconOnly={true} />
                                <ProfileDropdown />
                                <LocaleSwitcher />
                            </Form>
                        )}
                    </BSNavbar.Collapse>
                </Container>
            </BSNavbar>
        </>
    )
}

export default Navbar
