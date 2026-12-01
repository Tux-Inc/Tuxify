/*
File Name: google.controller.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: GoogleController for GoogleController logic and routes definition
Copyright (c) 2023 Tux Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the 'Software'), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED 'AS IS', WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/

import { GoogleService } from "./google.service";
import { GOOGLE_ACTIONS } from "./actions/actions.controller";
import { GOOGLE_REACTIONS } from "./reactions/reactions.controller";
import { ActionReactionService } from "@tuxify/common";
import {
    Controller,
    Inject,
    Logger,
    OnApplicationBootstrap,
} from "@nestjs/common";
import { ClientProxy, EventPattern } from "@nestjs/microservices";

/* The GoogleController class is a TypeScript controller that handles actions and
reactions for the Google service. */
@Controller()
export class GoogleController implements OnApplicationBootstrap {
    public readonly logger: Logger = new Logger(GoogleController.name);

    /**
     * The constructor function periodically emits a heartbeat message containing
     * information about the Google service to a NATS client.
     * @param {GoogleService} googleService - The `googleService` parameter is an
     * instance of the `GoogleService` class. It is being injected into the
     * constructor and is marked as `private readonly`, which means it is a
     * private property and cannot be modified outside of the constructor.
     * @param {ClientProxy} natsClient - The `natsClient` parameter is of type
     * `ClientProxy` and is injected using the `@Inject` decorator. It is used to
     * emit a heartbeat event to a NATS server every 5 seconds. The emitted event
     * contains information about the Google service, such as its name, image,
     */
    constructor(
        private readonly googleService: GoogleService,
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
    ) {}

    /** Full catalog of the provider; static, so published once instead of every 5 seconds. */
    private readonly catalog: ActionReactionService = {
        name: "google",
        image: "https://upload.wikimedia.org/wikipedia/commons/5/53/Google_%22G%22_Logo.svg",
        title: "Google",
        description:
            "Google service including Gmail, Sheets, Docs and many more...",
        actions: GOOGLE_ACTIONS,
        reactions: GOOGLE_REACTIONS,
    };

    onApplicationBootstrap(): void {
        this.publishCatalog();
    }

    /** The providers service asks for the catalogs when it starts. */
    @EventPattern("providers.catalog.request")
    publishCatalog(): void {
        this.natsClient.emit<ActionReactionService>(
            "heartbeat.providers.google",
            this.catalog,
        );
    }
}
