/*
 * SPDX-License-Identifier: MIT
 * File Name: outlook-get-email-output.dto.ts
 * Author: neptos
 * Creation Date: 2023
 *
 * Copyright (c) 2023 Tux Inc. (backend)
 *
 */

/* The code is defining an interface named `OutlookGetEmailOutput`. This interface
has three properties: `from`, `subject`, and `body`, all of which are of type
`string`. This interface is used to define the structure of the output data
when retrieving an email from Outlook. */
export interface OutlookGetEmailOutput {
    from: string;
    subject: string;
    body: string;
}
