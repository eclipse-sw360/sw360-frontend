// Copyright (C) TOSHIBA CORPORATION, 2024. Part of the SW360 Frontend Project.
// Copyright (C) Toshiba Software Development (Vietnam) Co., Ltd., 2024. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

export interface MessageLink {
    href: string
    label: string
}

export interface MessageOptions {
    id?: string
    autoClose?: boolean
    keepAfterRouteChange?: false
    link?: MessageLink
}

export interface Message {
    id?: string
    itemId?: number
    type?: string
    lead?: string
    text?: string
    link?: MessageLink
    autoClose?: boolean
    keepAfterRouteChange?: boolean
}
